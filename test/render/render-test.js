// Exercises every Gotenberg release installed in the current cluster with the
// fixtures in test/render: Chromium, LibreOffice and built-in conversions, a Chromium
// screenshot, a conversion with a stage, and merging, PDF/A remediation and
// reading document info on the PDF routes. PDFs are checked for the fixture's
// text and page count, the screenshot for its format, dimensions and size.
// Releases with a metrics Service must serve Gotenberg's metrics. Releases that
// deny private addresses must refuse to render one with Chromium and to
// timestamp against one.
// Every release must resolve and reach a public address, and reach another
// release's Service and pod only when no NetworkPolicy restricts its egress.
// Needs pdftotext and pdfinfo (poppler-utils).
// Usage: node test/render/render-test.js

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const { text, json, releaseObjects } = require('../lib');

const FIXTURES = __dirname;
const PRIVATE_URL = 'http://169.254.169.254/latest/meta-data/';
// A screenshot of an empty page is about 2.7KB; the fixture renders to about 10KB.
const MIN_SCREENSHOT_BYTES = 5000;

function portForward(namespace, service, port) {
  const child = spawn('kubectl', ['port-forward', '-n', namespace, `svc/${service}`, `0:${port}`]);
  return new Promise((resolve, reject) => {
    let output = '';
    const onData = data => {
      output += data;
      const match = output.match(/Forwarding from 127\.0\.0\.1:(\d+)/);
      if (match) resolve({ localPort: Number(match[1]), stop: () => child.kill() });
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);
    child.on('exit', code => reject(new Error(`kubectl port-forward exited with ${code}: ${output}`)));
  });
}

const fixture = name => ({ name, data: fs.readFileSync(path.join(FIXTURES, name)) });

async function post(baseUrl, route, files, fields = {}) {
  const form = new FormData();
  for (const { name, data } of files) form.append('files', new Blob([data]), name);
  for (const [key, value] of Object.entries(fields)) form.append(key, value);
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(`${baseUrl}${route}`, { method: 'POST', body: form });
      const body = Buffer.from(await response.arrayBuffer());
      if (!response.ok) throw new Error(`HTTP ${response.status}: ${body.toString('utf8', 0, 300)}`);
      body.headers = response.headers;
      return body;
    } catch (e) {
      if (attempt === 5) throw e;
      await new Promise(r => setTimeout(r, 2000 * attempt));
    }
  }
}

function poppler(tool, pdf, args = []) {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'render-')), 'in.pdf');
  fs.writeFileSync(file, pdf);
  return text(tool, [...args, file, ...(tool === 'pdftotext' ? ['-'] : [])]);
}

function expectPdf(pdf, markers, pages) {
  if (pdf.subarray(0, 5).toString() !== '%PDF-') throw new Error('response is not a PDF');
  const text = poppler('pdftotext', pdf);
  const missing = markers.filter(m => !text.includes(m));
  if (missing.length > 0) throw new Error(`PDF is missing ${missing.map(m => `"${m}"`).join(', ')}`);
  if (pages !== undefined) {
    const count = Number(poppler('pdfinfo', pdf).match(/^Pages:\s+(\d+)$/m)?.[1]);
    if (count !== pages) throw new Error(`PDF has ${count} pages, want ${pages}`);
  }
  return `${pdf.length} bytes`;
}

// Prints `unresolved`, `connected`, `refused` (nothing listening) or `blocked`
// (timed out) for a TCP connection from the Gotenberg container.
const probe = (host, port) =>
  (/^[0-9.]+$/.test(host) ? '' : `getent hosts ${host} >/dev/null || { echo unresolved; exit; }; `) +
  `timeout 10 bash -c 'exec 3<>/dev/tcp/${host}/${port}' 2>/dev/null; rc=$?; ` +
  'if [ $rc = 0 ]; then echo connected; elif [ $rc = 124 ]; then echo blocked; else echo refused; fi';

// Egress is restricted when an Egress policy has no rule allowing everything.
const restrictsEgress = policies => policies.some(p =>
  (p.spec.policyTypes ?? []).includes('Egress') && !(p.spec.egress ?? []).some(r => Object.keys(r).length === 0));

// Steps share results through `out`; a step whose input failed fails too.
const STEPS = [
  ['Chromium converts HTML (and runs its JavaScript)', async (api, out) => {
    out.chromium = await api('/forms/chromium/convert/html', [fixture('index.html')]);
    return expectPdf(out.chromium, ['Chromium render test', 'JavaScript render marker'], 1);
  }],
  ['LibreOffice converts a Word document', async (api, out) => {
    out.libreoffice = await api('/forms/libreoffice/convert', [fixture('document.docx')]);
    return expectPdf(out.libreoffice, ['LibreOffice render test'], 1);
  }],
  ['LibreOffice converts a spreadsheet (and evaluates its formula)', async api => {
    const pdf = await api('/forms/libreoffice/convert', [fixture('spreadsheet.xlsx')]);
    return expectPdf(pdf, ['Spreadsheet render test', '42']);
  }],
  ['The built-in converter converts a Word document', async api => {
    const pdf = await api('/forms/convert', [fixture('document.docx')]);
    return expectPdf(pdf, ['LibreOffice render test'], 1);
  }],
  ['Chromium takes a screenshot', async api => {
    const png = await api('/forms/chromium/screenshot/html', [fixture('index.html')]);
    if (!png.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
      throw new Error('response is not a PNG');
    }
    const width = png.readUInt32BE(16);
    const height = png.readUInt32BE(20);
    if (width !== 800 || height !== 600) throw new Error(`screenshot is ${width}x${height}, want 800x600`);
    if (png.length < MIN_SCREENSHOT_BYTES) throw new Error(`screenshot is ${png.length} bytes, looks blank`);
    return `${width}x${height}, ${png.length} bytes`;
  }],
  ['Chromium converts HTML with a stamp-text stage', async api => {
    const stages = JSON.stringify([{ op: 'stamp-text', text: 'STAGE MARKER' }]);
    const pdf = await api('/forms/chromium/convert/html', [fixture('index.html')], { stages });
    return expectPdf(pdf, ['Chromium render test', 'STAGE MARKER'], 1);
  }],
  ['PDF routes merge two PDFs', async (api, out) => {
    out.merged = await api('/forms/pdf/merge', [
      { name: '1.pdf', data: out.chromium }, { name: '2.pdf', data: out.libreoffice },
    ]);
    return expectPdf(out.merged, ['Chromium render test', 'LibreOffice render test'], 2);
  }],
  ['PDF routes read document info', async (api, out) => {
    const info = JSON.parse((await api('/forms/pdf/info', [{ name: 'merged.pdf', data: out.merged }])).toString());
    const pages = info['merged.pdf']?.pages;
    if (pages !== 2) throw new Error(`info pages is ${pages}, want 2`);
    return `${pages} pages`;
  }],
  ['PDF routes remediate to PDF/A-2b', async (api, out) => {
    const pdf = await api('/forms/pdf/remediate', [{ name: 'in.pdf', data: out.libreoffice }], { profile: 'PDF/A-2b' });
    for (const header of ['Gotenberg-Remediation-Residual', 'Gotenberg-Remediation-Rolled-Back']) {
      if (pdf.headers.get(header) !== '0') throw new Error(`${header} is ${pdf.headers.get(header)}, want 0`);
    }
    const xmp = poppler('pdfinfo', pdf, ['-meta']);
    if (!/<pdfaid:part>2<\/pdfaid:part>/.test(xmp)) throw new Error('PDF has no PDF/A-2 identification');
    return expectPdf(pdf, ['LibreOffice render test']);
  }],
];

async function main() {
  const releases = json('helm', ['list', '--all-namespaces', '--output', 'json'])
    .filter(r => /^(gotenberg|subchart-test)-/.test(r.chart))
    .filter(r => {
      if (r.status === 'deployed') return true;
      console.log(`skip ${r.namespace}/${r.name}: ${r.status}`);
      return false;
    });
  if (releases.length === 0) throw new Error('No Gotenberg releases installed');

  const installed = releases.map(({ name, namespace }) => {
    const get = kind => releaseObjects(kind, namespace, name);
    const component = s => s.metadata.labels?.['app.kubernetes.io/component'];
    const services = get('service').filter(s => component(s) !== 'metrics');
    if (services.length !== 1) throw new Error(`Expected one API Service for ${namespace}/${name}, found ${services.length}`);
    const metricsService = get('service').find(s => component(s) === 'metrics');
    const pod = get('pod').find(p => p.status.phase === 'Running' && p.metadata.labels['app.kubernetes.io/component'] !== 'test');
    return {
      name, namespace, service: services[0], metricsService, deployment: get('deployment')[0], podIP: pod?.status.podIP,
      networkPolicies: get('networkpolicy'),
    };
  });
  // Releases without a NetworkPolicy accept connections from anywhere in the cluster.
  const peers = installed.filter(r => r.networkPolicies.length === 0)
    .map(r => ({ release: r, host: `${r.service.metadata.name}.${r.namespace}.svc`, port: r.service.spec.ports[0].port, podIP: r.podIP }));

  let failures = 0;
  for (const { name, namespace, service, metricsService, deployment, networkPolicies } of installed) {
    const args = deployment.spec.template.spec.containers[0].args ?? [];
    const { localPort, stop } = await portForward(namespace, service.metadata.name, service.spec.ports[0].port);
    const baseUrl = `http://127.0.0.1:${localPort}`;
    const api = (route, files, fields) => post(baseUrl, route, files, fields);

    try {
      const out = {};
      for (const [label, step] of STEPS) {
        try {
          console.log(`ok   ${namespace}/${name}: ${label}: ${await step(api, out)}`);
        } catch (e) {
          failures++;
          console.log(`FAIL ${namespace}/${name}: ${label}: ${e.message}`);
        }
      }

      if (metricsService) {
        const label = 'serves Prometheus metrics';
        const metrics = await portForward(namespace, metricsService.metadata.name, metricsService.spec.ports[0].port);
        try {
          const body = await (await fetch(`http://127.0.0.1:${metrics.localPort}/metrics`)).text();
          if (!/^gotenberg_chromium_queue_size\b/m.test(body)) throw new Error('no gotenberg_chromium_queue_size metric');
          console.log(`ok   ${namespace}/${name}: ${label}`);
        } catch (e) {
          failures++;
          console.log(`FAIL ${namespace}/${name}: ${label}: ${e.message}`);
        } finally {
          metrics.stop();
        }
      }

      const deniesPrivate = module => ['--outbound-deny=private', `--${module}-deny-private-ips=true`].some(arg => args.includes(arg));
      if (deniesPrivate('pdf')) {
        const label = `PDF timestamp stage refuses ${PRIVATE_URL}`;
        const form = new FormData();
        form.append('files', new Blob([fs.readFileSync(path.join(FIXTURES, 'index.html'))]), 'index.html');
        form.append('stages', JSON.stringify([{ op: 'timestamp', timestampUrl: PRIVATE_URL }]));
        const response = await fetch(`${baseUrl}/forms/chromium/convert/html`, { method: 'POST', body: form });
        if (response.status === 403) {
          console.log(`ok   ${namespace}/${name}: ${label}`);
        } else {
          failures++;
          console.log(`FAIL ${namespace}/${name}: ${label}: got HTTP ${response.status}, want 403`);
        }
      }

      if (deniesPrivate('chromium')) {
        const label = `Chromium refuses ${PRIVATE_URL}`;
        const form = new FormData();
        form.append('url', PRIVATE_URL);
        const response = await fetch(`${baseUrl}/forms/chromium/convert/url`, { method: 'POST', body: form });
        if (response.status === 403) {
          console.log(`ok   ${namespace}/${name}: ${label}`);
        } else {
          failures++;
          console.log(`FAIL ${namespace}/${name}: ${label}: got HTTP ${response.status}, want 403`);
        }
      }

      // Releases without egress rules are the control: they must reach another
      // release's Service, and get refused on its pod's port 443, where nothing
      // listens. Restricted releases must time out on both: the Service port isn't
      // allowed, and 443 is only allowed to public addresses.
      const restricted = restrictsEgress(networkPolicies);
      const peer = peers.find(p => p.release.name !== name || p.release.namespace !== namespace);
      if (!peer) throw new Error(`No other release without a NetworkPolicy for ${namespace}/${name} to connect to`);
      const egressChecks = [
        ['github.com', 443, 'connected'],
        [peer.host, peer.port, restricted ? 'blocked' : 'connected'],
        [peer.podIP, 443, restricted ? 'blocked' : 'refused'],
      ];
      for (const [host, port, want] of egressChecks) {
        const label = `${host}:${port} is ${want}${restricted ? ' with the NetworkPolicy' : ''}`;
        const { status, stdout, stderr } = spawnSync('kubectl', [
          'exec', '-n', namespace, `deployment/${deployment.metadata.name}`, '--', 'bash', '-c', probe(host, port),
        ], { encoding: 'utf8', timeout: 30000 });
        const got = status === 0 ? stdout.trim() : `kubectl exec failed (${status}): ${(stderr ?? '').trim()}`;
        if (got === want) {
          console.log(`ok   ${namespace}/${name}: ${label}`);
        } else {
          failures++;
          console.log(`FAIL ${namespace}/${name}: ${label}: got ${got}`);
        }
      }
    } finally {
      stop();
    }
  }
  if (failures > 0) process.exit(1);
}

main().catch(e => {
  console.error(e.message);
  process.exit(1);
});
