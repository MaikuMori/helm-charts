# Gotenberg

[![Artifact Hub](https://img.shields.io/endpoint?url=https://artifacthub.io/badge/repository/gotenberg)](https://artifacthub.io/packages/helm/maikumori/gotenberg)
![Version: 2.5.0](https://img.shields.io/badge/Version-2.5.0-informational?style=flat-square) ![Type: application](https://img.shields.io/badge/Type-application-informational?style=flat-square) ![AppVersion: 9.19.1](https://img.shields.io/badge/AppVersion-9.19.1-informational?style=flat-square)

This is a HELM chart for Gotenberg.

Gotenberg provides a developer-friendly API to interact with powerful tools like Chromium and LibreOffice for converting numerous document formats (HTML, Markdown, Word, Excel, etc.) into PDF files, and more!

Upstream links:

- [Homepage](https://gotenberg.dev/)
- [Documentation](https://gotenberg.dev/docs/about)
- [GitHub](https://github.com/gotenberg/gotenberg)

## OCI Repositories

The recommended way to install these charts is via OCI and the `helm search hub maikumori` command should list the available charts.

## Non-OCI Repository

If you don't want to use the OCI repositories you can add the `maikumori` repository as follows.

```console
helm repo add maikumori https://maikumori.github.io/helm-charts/
helm repo update
```

## Installing the Chart

To install the chart with the release name `my-release`:

```console
helm install my-release --namespace gotenberg oci://ghcr.io/maikumori/helm-charts/gotenberg
```

If you added the non-OCI repository above, you can also use the `maikumori/gotenberg` shorthand in place of the OCI URL in any of the commands below.

## Verifying the Chart

Each release is signed twice: with GPG as a Helm [provenance file](https://helm.sh/docs/topics/provenance/), and with keyless [cosign](https://github.com/sigstore/cosign) from this repository's release workflow.

To verify the GPG signature, fetch the signing key (fingerprint `F29F20C1CBD1FDE9566828E0641F7D67BC03019B`) into a keyring file and pass it to Helm:

```console
curl -sSfL https://raw.githubusercontent.com/MaikuMori/helm-charts/master/pubkey.asc | gpg --dearmor > maikumori.gpg
helm pull oci://ghcr.io/maikumori/helm-charts/gotenberg --version <version> --verify --keyring maikumori.gpg
```

`helm install` and `helm upgrade` accept the same `--verify --keyring maikumori.gpg` flags.

The cosign signatures need [cosign](https://github.com/sigstore/cosign) 3.0 or newer and exist for chart 1.28.0 and later. To verify the OCI chart:

```console
cosign verify ghcr.io/maikumori/helm-charts/gotenberg:<version> \
  --certificate-identity https://github.com/MaikuMori/helm-charts/.github/workflows/release.yml@refs/heads/master \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
```

Charts from the [GitHub releases](https://github.com/MaikuMori/helm-charts/releases) come with a `.sigstore.json` bundle:

```console
cosign verify-blob gotenberg-<version>.tgz --bundle gotenberg-<version>.tgz.sigstore.json \
  --certificate-identity https://github.com/MaikuMori/helm-charts/.github/workflows/release.yml@refs/heads/master \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
```

From chart 1.29.0, releases also carry [GitHub artifact attestations](https://docs.github.com/en/actions/security-for-github-actions/using-artifact-attestations) recording the release workflow and source commit. Verify them with the GitHub CLI:

```console
gh attestation verify oci://ghcr.io/maikumori/helm-charts/gotenberg:<version> --repo MaikuMori/helm-charts \
  --signer-workflow MaikuMori/helm-charts/.github/workflows/release.yml
gh attestation verify gotenberg-<version>.tgz --repo MaikuMori/helm-charts \
  --signer-workflow MaikuMori/helm-charts/.github/workflows/release.yml
```

## Uninstalling the Chart

To uninstall/delete the `my-release` deployment:

```console
helm delete my-release
```

The command removes all the Kubernetes components associated with the chart and deletes the release.

## Upgrading Chart

```console
helm upgrade my-release oci://ghcr.io/maikumori/helm-charts/gotenberg --install
```

### Upgrading to 2.0.0

Chart 2.0.0 runs Gotenberg 9, which changes routes, form fields, flags and metrics. Read Gotenberg's [upgrade guide](https://gotenberg.dev/docs/getting-started/upgrade) and the chart's [CHANGELOG](https://github.com/MaikuMori/helm-charts/blob/master/charts/gotenberg/CHANGELOG.md#200) first.

1. Check that the cluster runs Kubernetes 1.30 or later.
2. Update your values file with the CHANGELOG's [Values to update](https://github.com/MaikuMori/helm-charts/blob/master/charts/gotenberg/CHANGELOG.md#values-to-update) table. If it copies the 1.x defaults, delete the four `api.disable*RouteTelemetry: false` entries and `chromium.maxConcurrency: 0`.
3. Remove any `image.tag` or `image.digest` that pins Gotenberg 8.
4. Plan the rollout. Gotenberg 8 and 9 pods share the Service while it runs, and clients of the removed routes fail on the 9 pods. Migrate clients first, set `strategy.type: Recreate`, or install 2.0.0 as a separate release and switch clients over.
5. Upgrade with `--reset-values`, so Helm doesn't reuse 1.x values that the schema rejects:

```console
helm upgrade my-release oci://ghcr.io/maikumori/helm-charts/gotenberg --version 2.0.0 --reset-values -f values.yaml
```

> To stay on Gotenberg 8, keep chart 1.31.0.

### Using a Newer Gotenberg Version

Chart releases are typically published when new features or breaking changes are added to Gotenberg that require chart modifications. However, you can use any Gotenberg 9 version by overriding the `image.tag` value.

To use a specific version of Gotenberg:

```console
helm upgrade --install my-release oci://ghcr.io/maikumori/helm-charts/gotenberg --set image.tag="9.19.1"
```

Or with `--rollback-on-failure` (`--atomic` on Helm 3) for automatic rollback on failure:

```console
helm upgrade --install --rollback-on-failure my-release oci://ghcr.io/maikumori/helm-charts/gotenberg --set image.tag="9.19.1"
```

This allows you to stay current with Gotenberg releases without waiting for a new chart version, as there are typically no breaking changes within a major version. A newer flag the chart maps needs a Gotenberg version that has it.

### Pinning Images by Digest

Tags can be moved to point at a different image. To pull exactly the image you reviewed, set its digest along with the tag:

```console
helm upgrade --install my-release oci://ghcr.io/maikumori/helm-charts/gotenberg \
  --set image.tag="9.19.1" --set image.digest="sha256:<digest>"
```

`docker buildx imagetools inspect gotenberg/gotenberg:9.19.1` prints the digest. The `helm test` image is pinned by digest unless you set `testImage.tag` or `testImage.digest`.

### Using a Smaller Image

The default image has both Chromium and LibreOffice. Since Gotenberg 9.17.0, `/forms/convert` converts documents, HTML and Markdown without either, and the `-slim` image, a quarter of the size, has just that and the PDF routes:

```console
helm upgrade --install my-release oci://ghcr.io/maikumori/helm-charts/gotenberg --set image.tag="9.19.1-slim"
```

The `-chromium` and `-libreoffice` images add one of the engines. Leave the `chromium` and `libreOffice` values of an engine the image lacks unset: Gotenberg refuses its flags at startup. See [Choose a converter](https://gotenberg.dev/docs/convert/choose).

## Resources

The chart sets no resource requests or limits by default. Gotenberg recommends at least 512Mi of memory and 0.2 CPU; Chromium and LibreOffice use more under load, so leave headroom in the memory limit. Chromium, LibreOffice and Gotenberg itself, which does the PDF processing, share it. `chromium.maxMemory` and `libreOffice.maxMemory` fail the conversion that runs over its budget and restart that engine, instead of letting the container get OOM-killed. `GOMEMLIMIT` makes Gotenberg's Go runtime collect garbage before it reaches its share; it's a soft limit, not a cap.

Since Gotenberg 9.17.0, a memory limit on the container also sets the defaults: `chromium.maxConcurrency` is one conversion per 512MiB, up to 6, and `GOMEMLIMIT` is half of the limit. Gotenberg logs what it chose at startup. To keep the three together under the container's limit, set them yourself:

```yaml
resources:
  requests:
    cpu: 200m
    memory: 512Mi
  limits:
    memory: 3Gi
chromium:
  maxMemory: 800MB
libreOffice:
  maxMemory: 900MB
extraEnv:
  - name: GOMEMLIMIT
    value: 1000MiB
```

LibreOffice's memory follows the decoded size of a document's pictures, not the file's size. For documents with large photos, `libreOffice.downscaleImagesTo` shrinks the pictures before conversion and `libreOffice.pagesPerExport` exports long documents in parts. See [Limit resources](https://gotenberg.dev/docs/operate/limits) for these and the limits of the PDF module and `/forms/convert`.

## Hardening Example

Outside OpenShift, the chart's default security contexts already meet the Pod Security `restricted` level; on OpenShift, the SCC decides. Containers and volumes you add, such as `initContainers`, have to meet it too. Gotenberg's own defaults are permissive about outbound requests: it assumes it runs on a trusted network, so Chromium, LibreOffice, `/forms/convert`, `downloadFrom`, webhooks and the PDF timestamp authority can reach internal addresses such as the cloud metadata service.

The values below are an example to start from if callers or their documents aren't trusted, not a complete or guaranteed setup: review them against your cluster and threat model, and adjust the NetworkPolicy to your clients, DNS and network ranges. They deny private addresses and limit the pod's network access. CI installs them to catch regressions, checking that documents still convert, that Chromium and the PDF `timestamp` stage refuse a private address, and that the NetworkPolicy allows DNS and public HTTPS but not another release's Service:

```yaml
# Example hardening for untrusted callers: a starting point to adjust to your
# cluster, not a complete setup.

# Refuse every outbound request to a private, loopback or link-local address.
outbound:
  deny:
    - private

networkPolicy:
  enabled: true
  # Only accept API calls from pods in the release's namespace. Replace the
  # rule with a selector for your clients. 3000 is api.port.
  ingress:
    - from:
        - podSelector: {}
      ports:
        - port: 3000
  # Only allow DNS, and HTTP(S) outside the private ranges below. Adapt the
  # ranges to your cluster and check that your CNI enforces NetworkPolicies;
  # this alone doesn't guarantee the cluster network is unreachable. Some
  # CNIs don't apply NetworkPolicies to the node's own addresses, which can
  # include the Kubernetes API (as on MicroShift). IPv4
  # only: on dual-stack clusters, add ::/0 excepting fc00::/7 and fe80::/10.
  # DNS pods are kube-dns, or openshift-dns listening on 5353 on OpenShift
  # (not tested with OVN-Kubernetes).
  egress:
    - to:
        - namespaceSelector: {}
          podSelector:
            matchLabels:
              k8s-app: kube-dns
      ports:
        - port: 53
          protocol: UDP
        - port: 53
          protocol: TCP
    - to:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: openshift-dns
          podSelector:
            matchLabels:
              dns.operator.openshift.io/daemonset-dns: default
      ports:
        - port: 5353
          protocol: UDP
        - port: 5353
          protocol: TCP
    - to:
        - ipBlock:
            cidr: 0.0.0.0/0
            except:
              - 10.0.0.0/8
              - 172.16.0.0/12
              - 192.168.0.0/16
              - 169.254.0.0/16
              - 100.64.0.0/10
      ports:
        - port: 80
        - port: 443
```

Also require authentication on the API, with `api.basicAuth.enabled` or `api.enableOidcAuth`, and turn off what you don't use with `api.disable`, e.g. `[chromium, webhook]`, or `[pdf, stages]` for all PDF processing. See [Outbound Rules](#outbound-rules) to let some hosts through, and Gotenberg's [Secure your deployment](https://gotenberg.dev/docs/operate/secure).

## OpenShift

OpenShift support is best effort. When the cluster serves the `security.openshift.io/v1` API, the default security context leaves the user, non-root check and seccomp profile to the SCC. CI installs the chart on [MicroShift](https://github.com/microshift-io/microshift) built from OKD, with the Kindnet CNI rather than OVN-Kubernetes, under the `restricted-v2` and `anyuid` SCCs; it isn't tested on OpenShift Container Platform. Detection needs Helm to see the cluster's APIs: when rendering without cluster access, such as `helm template`, pass `--api-versions security.openshift.io/v1`. Issues and pull requests from OpenShift users are welcome.

## Requirements

Kubernetes: `>=1.30.0-0`

## Values

A blank default means the chart leaves the key unset, so Gotenberg or Kubernetes applies its own default. [Value Details](#value-details) has examples.

### API

| Key | Default | Description |
|-----|---------|-------------|
| `api.archiveMaxEntries` |  | Set the maximum number of entries of a zip archive sent in the `archives` form field. Must be positive. Leave unset for the upstream default (10000). |
| `api.archiveMaxRatio` |  | Set how many times its own size a zip archive sent in the `archives` form field may unpack to. Must be positive. Leave unset for the upstream default (100). |
| `api.basicAuth.enabled` | `false` | Enable basic authentication, with credentials from `existingSecret`, or `username` and `password`. Mutually exclusive with `enableOidcAuth`. |
| `api.basicAuth.existingSecret` |  | Name of an existing secret holding the credentials |
| `api.basicAuth.password` |  | Set the password (ignored if existingSecret is set) |
| `api.basicAuth.passwordKey` |  | Key in `existingSecret` for the password (default: password) |
| `api.basicAuth.username` |  | Set the username (ignored if existingSecret is set) |
| `api.basicAuth.usernameKey` |  | Key in `existingSecret` for the username (default: username) |
| `api.bodyLimit` |  | Set the request body limit for multipart/form-data (e.g., "100MB") |
| `api.correlationIdHeader` |  | Set the header name to use for identifying requests (default "Gotenberg-Trace") |
| `api.disable` |  | Features to turn off: `chromium`, `libreoffice`, `convert` (the /forms/convert routes), `pdf` (the /forms/pdf routes), `stages` (the `stages` field of the conversion routes), `webhook` and `download-from`. An engine turned off never starts. Added in Gotenberg 9.17.0. |
| `api.downloadFromMaxConcurrency` |  | Set the maximum number of concurrent fetches per request for the download from feature. Leave unset for the upstream default (10); set to 0 for no limit. |
| `api.downloadFromMaxEntries` |  | Set the maximum number of entries in the `downloadFrom` array. Leave unset or set to 0 for no limit. |
| `api.downloadFromMaxRetry` |  | Set the maximum number of retries for the download from feature. Leave unset for the upstream default (4). |
| `api.downloadFromOutboundDeny` |  | Destinations `downloadFrom` may not reach, on top of `outbound.deny`, with the same values. Added in Gotenberg 9.17.0. |
| `api.downloadFromOutboundDenyExcept` |  | Destinations `downloadFrom` may reach whatever `outbound.deny` and `api.downloadFromOutboundDeny` say, on top of `outbound.denyExcept`. Added in Gotenberg 9.17.0. |
| `api.enableDebugRoute` |  | Enable debug route for debugging purposes |
| `api.enableOidcAuth` |  | Enable OIDC bearer token authentication. Mutually exclusive with `basicAuth.enabled`. |
| `api.enableSystemRoutesTelemetry` |  | Enable telemetry (access logs, traces and metrics) on the health check, root, debug and version routes. Added in Gotenberg 9.17.0. |
| `api.oidcAudience` |  | Set the expected OIDC audience - the token `aud` claim must contain it. |
| `api.oidcIssuer` |  | Set the OIDC issuer URL, e.g. `https://tenant.example.com/` - the token `iss` claim must match. |
| `api.oidcJwksUrl` |  | Set the OIDC JWKS URL. Discovered from the issuer's well-known configuration when empty. |
| `api.port` | `3000` | Set the port on which the API should listen, also the container's and the Service's target port |
| `api.rootPath` |  | Set the root path of the API, e.g. "/gotenberg/" - for service discovery via URL paths (default "/"). `/health` moves under it: update the probe paths too. |
| `api.timeout` |  | Set the time limit for requests (default 30s). It must be positive. |
| `api.tlsSecretName` |  | Enables TLS on the API server: K8S TLS secret name containing the TLS certificate and key (tls.crt, tls.key). Set `scheme: HTTPS` on the probes too. |

### Outbound Requests

| Key | Default | Description |
|-----|---------|-------------|
| `outbound.deny` |  | Destinations Gotenberg may not reach, e.g. `private` when callers or their documents aren't trusted. Nothing is denied by default. See [Outbound Rules](#outbound-rules). Added in Gotenberg 9.17.0. |
| `outbound.denyExcept` |  | Destinations Gotenberg may reach whatever `outbound.deny` says, with the same values. Added in Gotenberg 9.17.0. |
| `outbound.enableEnvironmentProxy` |  | Route Gotenberg's requests through the proxy defined by the standard `HTTP_PROXY`, `HTTPS_PROXY` and `NO_PROXY` variables (set them via `extraEnv`), credentials included. The proxy resolves each host again, so enforce the address rules there too. Added in Gotenberg 9.17.0. |

### Built-in Converter

| Key | Default | Description |
|-----|---------|-------------|
| `convert.maxConcurrency` |  | Maximum number of documents the /forms/convert routes convert at once. Leave unset for the upstream default (one per CPU, at least 2). Added in Gotenberg 9.17.0. |
| `convert.maxMemory` |  | Set the memory one document may take, e.g. "448MiB", up to 64GiB (default 1GiB). Over it, the conversion answers 422. Above 1GiB, the limits on a document's pages, size and nesting grow with it. Added in Gotenberg 9.17.0. |
| `convert.maxQueueSize` |  | Maximum request queue size for the /forms/convert routes, running conversions included. Over it, they answer 429. Leave unset or set to 0 for no limit. Added in Gotenberg 9.17.0. |

### Chromium

| Key | Default | Description |
|-----|---------|-------------|
| `chromium.allowFileAccessFromFiles` |  | Allow file:// URIs to read other file:// URIs |
| `chromium.allowInsecureLocalhost` |  | Ignore TLS/SSL errors on localhost |
| `chromium.autoStart` |  | Automatically launch Chromium upon initialization if set to true; otherwise, Chromium will start at the time of the first conversion |
| `chromium.clearCache` |  | Clear Chromium cache between each conversion. Only applies with `sharedBrowserContext`. |
| `chromium.clearCookies` |  | Clear Chromium cookies between each conversion. Only applies with `sharedBrowserContext`. |
| `chromium.clearStorage` |  | Clear Chromium local storage between each conversion. Only applies with `sharedBrowserContext`. |
| `chromium.debugProtocol` |  | Log every DevTools Protocol message at the debug log level. The messages carry URLs, cookies and header values, credentials included: enable it only to troubleshoot. |
| `chromium.disableJavaScript` |  | Disable JavaScript |
| `chromium.disableWebSecurity` |  | Don't enforce the same-origin policy |
| `chromium.hostResolverRules` |  | Set custom mappings to the host resolver, e.g. `MAP intranet.local 10.0.0.5`. The IP-class checks still apply to the mapped address. |
| `chromium.idleShutdownTimeout` |  | Duration after which idle Chromium browser processes are shut down (e.g., "30s"). Set to 0s or leave empty to disable (default 0s, disabled). |
| `chromium.ignoreCertificateErrors` |  | Ignore the certificate errors |
| `chromium.maxConcurrency` |  | Maximum number of concurrent Chromium conversions, from 1 to 6. Leave unset for the upstream default: one per 512MiB of the container's memory limit, or 6 without a limit. |
| `chromium.maxMemory` |  | Set the memory all Chromium processes together may hold while converting, e.g. "800MB". Over it, Gotenberg restarts Chromium and the conversions in flight answer 503. Chromium, LibreOffice and PDF processing share the container's memory: keep `maxMemory` here and in `libreOffice` together under its limit. Empty disables it. Added in Gotenberg 9.6.0. |
| `chromium.maxQueueSize` |  | Maximum request queue size for Chromium. Set to 0 to disable this feature. Leave unset for the upstream default (0). |
| `chromium.outboundDeny` |  | Destinations Chromium may not reach, on top of `outbound.deny`, with the same values. Added in Gotenberg 9.17.0. |
| `chromium.outboundDenyExcept` |  | Destinations Chromium may reach whatever `outbound.deny` and `chromium.outboundDeny` say, on top of `outbound.denyExcept`. Added in Gotenberg 9.17.0. |
| `chromium.proxyServer` |  | Set the outbound proxy server; this switch only affects HTTP and HTTPS requests. It replaces Gotenberg's pinning proxy: a DNS rebinding can slip past the deny lists and IP checks, and a Web Worker's WebSocket reaches the proxy unchecked, so enforce the outbound policy there too. |
| `chromium.restartAfter` |  | Number of conversions after which Chromium will automatically restart. Set to 0 to disable this feature. Leave unset for the upstream default (100). |
| `chromium.sharedBrowserContext` |  | Share one browser context, with its cookies, cache and storage, across all conversions. Each conversion gets its own isolated context by default; enable this only when all callers trust each other. |
| `chromium.startTimeout` |  | Maximum duration to wait for Chromium to start or restart (default 20s) |

### LibreOffice

| Key | Default | Description |
|-----|---------|-------------|
| `libreOffice.autoStart` |  | Automatically launch LibreOffice upon initialization if set to true; otherwise, LibreOffice will start at the time of the first conversion (default false) |
| `libreOffice.downscaleImagesTo` |  | Set the default of the `downscaleImagesTo` form field: the JPEG and PNG pictures of an OOXML or ODF document shrink to that many pixels on their longest side before LibreOffice reads them, which bounds the memory a conversion needs. Leave unset for the upstream default (0, pictures kept as they are). Added in Gotenberg 9.14.0. |
| `libreOffice.enableMacros` |  | Run the macros of converted documents, including those bound to document events. Macros run code inside the container: enable it only for trusted documents. |
| `libreOffice.idleShutdownTimeout` |  | Duration after which idle LibreOffice processes are shut down (e.g., "30s"). Set to 0s or leave empty to disable (default 0s, disabled). |
| `libreOffice.maxMemory` |  | Set the memory LibreOffice may hold during a conversion, e.g. "900MB". Over it, Gotenberg kills LibreOffice and answers that conversion 422. Keep it and `chromium.maxMemory` together under the container's memory limit. Unset, Gotenberg 9.14.0 and later stop LibreOffice shortly before the container's memory limit instead, on cgroup v2. Added in Gotenberg 9.6.0. |
| `libreOffice.maxQueueSize` |  | Maximum request queue size for LibreOffice. Set to 0 to disable this feature. Leave unset for the upstream default (0). |
| `libreOffice.outboundDeny` |  | Destinations LibreOffice may not reach, on top of `outbound.deny`, with the same values. Added in Gotenberg 9.17.0. |
| `libreOffice.outboundDenyExcept` |  | Destinations LibreOffice may reach whatever `outbound.deny` and `libreOffice.outboundDeny` say, on top of `outbound.denyExcept`. Added in Gotenberg 9.17.0. |
| `libreOffice.pagesPerExport` |  | Set the default of the `pagesPerExport` form field: a document of more pages exports in parts of that many pages, each from a fresh load, merged into one PDF, so LibreOffice holds one part's pictures at a time. A document whose pictures fit `maxMemory`, or else the container's memory, exports in one part. Leave unset for the upstream default (0, one part). Added in Gotenberg 9.15.0. |
| `libreOffice.restartAfter` |  | Number of conversions after which LibreOffice will automatically restart. Set to 0 to disable this feature. Leave unset for the upstream default (10). |
| `libreOffice.startTimeout` |  | Maximum duration to wait for LibreOffice to start or restart (default 20s) |

### PDF Engines

| Key | Default | Description |
|-----|---------|-------------|
| `pdf.maxConcurrency` |  | Maximum number of PDF documents a request processes at once. Leave unset for the upstream default (one per CPU). |
| `pdf.maxEmbeddedFileBytes` |  | Set the maximum size of an embedded file read for validation, e.g. "100MB" (default 50MiB) |
| `pdf.maxImagePixels` |  | Set the maximum number of pixels an image may hold. Leave unset or set to 0 for the upstream default (100000000). |
| `pdf.maxRenderPixels` |  | Set the maximum number of pixels a page the render stage draws may hold, at 16 bytes of memory each. Leave unset or set to 0 for the upstream default (50000000). Added in Gotenberg 9.3.0. |
| `pdf.maxStreamBytes` |  | Set the maximum size a PDF stream may decode to, e.g. "512MB" (default 256MiB) |

### Webhook

| Key | Default | Description |
|-----|---------|-------------|
| `webhook.clientTimeout` |  | Set the time limit for requests to the webhook (default 30s) |
| `webhook.enableSyncMode` |  | Enable synchronous mode for the webhook feature |
| `webhook.maxRetry` |  | Set the maximum number of retries for the webhook feature. Leave unset for the upstream default (4). |
| `webhook.outboundDeny` |  | Destinations webhooks may not reach, on top of `outbound.deny`, with the same values. Added in Gotenberg 9.17.0. |
| `webhook.outboundDenyExcept` |  | Destinations webhooks may reach whatever `outbound.deny` and `webhook.outboundDeny` say, on top of `outbound.denyExcept`. Added in Gotenberg 9.17.0. |

### Logging and Core

| Key | Default | Description |
|-----|---------|-------------|
| `gotenberg.gracefulShutdownDurationSec` |  | Set the graceful shutdown duration in seconds. Leave unset for the upstream default: as long as `api.timeout`, and at least 30. `terminationGracePeriodSeconds` follows it. |
| `logging.fieldsPrefix` |  | Prepend a specified prefix to each field in the logs |
| `logging.level` |  | Set the log level - error, warn, info, or debug (default "info") |
| `logging.stdFormat` |  | Set the log format - auto, json, text, or gcp for the field names of Google Cloud Logging, added in Gotenberg 9.17.0 (default "auto"). Gotenberg logs to stderr. |
| `logging.stdLevelCase` |  | Set the case of the `level` field - lower or upper (default "lower") |
| `shared.maxMemory` |  | Set the memory PDF processing and the /forms/convert routes share across requests, e.g. "768MiB", or "none" for no limit. Work past it waits. Chromium and LibreOffice don't count in it. Leave unset for the upstream default (seven eighths of `GOMEMLIMIT`). Added in Gotenberg 9.17.0. |

### Metrics

| Key | Default | Description |
|-----|---------|-------------|
| `metrics.enabled` | `false` | Serve Prometheus metrics at `/metrics` on `metrics.port`, through Gotenberg's OpenTelemetry Prometheus exporter, with a ClusterIP `<fullname>-metrics` Service. Also on when `serviceMonitor.enabled` is true. The chart then sets the `OTEL_METRICS_EXPORTER` and `OTEL_EXPORTER_PROMETHEUS_*` variables, so `extraEnv` can't. |
| `metrics.port` | `9464` | Port of the Prometheus metrics endpoint, on the container and the metrics Service. Must differ from `api.port`. |
| `metrics.service.annotations` |  | Annotations to add to the metrics Service |
| `metrics.service.labels` |  | Labels to add to the metrics Service |
| `metrics.serviceMonitor.annotations` |  | Additional annotations for the service monitor |
| `metrics.serviceMonitor.enabled` | `false` | Enable ServiceMonitor. Turns the metrics endpoint on. |
| `metrics.serviceMonitor.honorLabels` | `false` | HonorLabels chooses the metric’s labels on collisions with target labels |
| `metrics.serviceMonitor.interval` |  | Interval at which metrics should be scraped |
| `metrics.serviceMonitor.jobLabel` |  | Optional job label for the target service in Prometheus |
| `metrics.serviceMonitor.labels` |  | Additional labels for the service monitor |
| `metrics.serviceMonitor.metricRelabelings` |  | List of metric relabel configs to apply to samples before ingestion |
| `metrics.serviceMonitor.namespace` |  | Namespace for ServiceMonitor, defaults to release namespace |
| `metrics.serviceMonitor.relabelings` |  | List of relabel configs to apply to samples before scraping |
| `metrics.serviceMonitor.scrapeTimeout` |  | Timeout after which the scrape is ended |

### Image

| Key | Default | Description |
|-----|---------|-------------|
| `image.digest` |  | Image digest, e.g. `sha256:...`. When set, the image is pulled by digest. |
| `image.pullPolicy` | `"IfNotPresent"` | Image pull policy |
| `image.repository` | `"docker.io/gotenberg/gotenberg"` | Image repository |
| `image.tag` |  | Overrides the image tag whose default is the chart appVersion. |
| `imagePullSecrets` |  | Secrets for pulling images from a private registry |

### Workload

| Key | Default | Description |
|-----|---------|-------------|
| `enableServiceLinks` | `false` | Inject service discovery environment variables (`<SVCNAME>_SERVICE_HOST`, `<SVCNAME>_PORT`, ...) into the pod. Gotenberg doesn't use them, and they collide with its own configuration: a Service named `api` in the same namespace injects `API_PORT=tcp://<clusterIP>:<port>`, which Gotenberg reads as an override for `--api-port` and refuses to start. |
| `extraEnv` |  | List of extra environment variables for gotenberg container. Every Gotenberg flag also reads an environment variable, which wins over the chart's value, e.g. `API_BIND_IP` for a flag the chart doesn't map. See [OpenTelemetry Export](#opentelemetry-export) and Gotenberg's [configuration reference](https://gotenberg.dev/docs/configuration). |
| `fullnameOverride` |  | Override the full name of the resources |
| `initContainers` |  | List of init containers for the gotenberg pod |
| `lifecycle` | `preStop` sleep of 5s | Define the container lifecycle hooks. See [Graceful Shutdown](#graceful-shutdown). |
| `livenessProbe` | HTTP GET `/health` | Define the liveness probe object for the container. |
| `nameOverride` |  | Override the chart name in resource names |
| `podAnnotations` |  | Annotations to add to the pods |
| `podLabels` |  | List of additional pod labels |
| `progressDeadlineSeconds` | `600` | Seconds a rollout may take before Kubernetes reports it failed. Each node pulls the 1.5GB image on an upgrade. |
| `readinessProbe` | HTTP GET `/health` | Define the readiness probe object for the container. |
| `replicaCount` | `1` | Number of pods. Ignored when `autoscaling.enabled` is true. |
| `resources` |  | Container resource requests and limits |
| `startupProbe` | HTTP GET `/health`, 30 tries 10s apart | Define the startup probe object for the container. |
| `strategy` |  | Deployment update strategy, e.g. `type: Recreate` |
| `terminationGracePeriodSeconds` |  | Seconds Kubernetes waits for the pod to stop. Leave unset for 10 seconds more than Gotenberg's own shutdown. See [Graceful Shutdown](#graceful-shutdown). |
| `volumeMounts` |  | Additional volume mounts for the Gotenberg container. See [Extra Volumes](#extra-volumes). |
| `volumes` |  | Additional volumes for the pod. See [Extra Volumes](#extra-volumes). |

### Scheduling

| Key | Default | Description |
|-----|---------|-------------|
| `affinity` |  | Affinity rules for the pods |
| `nodeSelector` |  | Node labels for pod assignment |
| `tolerations` |  | Tolerations for the pods |
| `topologySpreadConstraints` |  | Topology spread constraints for the pods |

### Scaling and Disruption

| Key | Default | Description |
|-----|---------|-------------|
| `autoscaling.behavior` |  | Scaling behavior of the HorizontalPodAutoscaler |
| `autoscaling.enabled` | `false` | Create a HorizontalPodAutoscaler, which then sets the number of pods |
| `autoscaling.extraMetrics` |  | Additional metrics for the HorizontalPodAutoscaler |
| `autoscaling.maxReplicas` | `100` | Maximum number of pods |
| `autoscaling.minReplicas` | `1` | Minimum number of pods |
| `autoscaling.targetCPUUtilizationPercentage` | `80` | Target average CPU utilization percentage |
| `autoscaling.targetMemoryUtilizationPercentage` |  | Target average memory utilization percentage. Leave unset to not scale on memory. |
| `pdb.enabled` | `false` | Create a PodDisruptionBudget |
| `pdb.maxUnavailable` |  | Pods that may be unavailable, as a number or a percentage such as "25%". Set this or `minAvailable`. |
| `pdb.minAvailable` |  | Pods that must stay available, as a number or a percentage such as "50%". Set this or `maxUnavailable`; with neither, the PDB keeps 1 available. |
| `pdb.unhealthyPodEvictionPolicy` |  | Unhealthy pod eviction policy for the PDB (e.g., AlwaysAllow) |
| `vpa.enabled` | `false` | Create a VerticalPodAutoscaler resource for right-sizing pod resources. Requires the [VPA controller](https://github.com/kubernetes/autoscaler/tree/master/vertical-pod-autoscaler) to be installed in the cluster. |
| `vpa.resourcePolicy` |  | Resource policy for VPA to control which containers and resources are autoscaled. See [VPA Resource Policy](#vpa-resource-policy). |
| `vpa.updateMode` | `"Auto"` | Update mode for VPA: Auto (resize in-place or restart), Recreate (restart to resize), InPlaceOrRecreate (resize in place, restarting only when that fails), Initial (set at creation only), Off (recommendations only) |

### Service, Ingress and Gateway

| Key | Default | Description |
|-----|---------|-------------|
| `gateway.annotations` |  | Annotations to add to the HTTPRoute |
| `gateway.enabled` | `false` | Set to true to create an HTTPRoute resource |
| `gateway.hostnames` |  | Hostnames to match for routing. See [HTTPRoute Parents](#httproute-parents). |
| `gateway.labels` |  | Labels to add to the HTTPRoute |
| `gateway.parentRefs` |  | Parent Gateway references. See [HTTPRoute Parents](#httproute-parents). |
| `ingress.annotations` |  | Set the annotations of the ingress |
| `ingress.className` |  | Set the class name of the ingress |
| `ingress.enabled` | `false` | Set to true to enable ingress record generation. WARNING: Gotenberg shouldn't be exposed to the internet. |
| `ingress.hosts` |  | Set the hostnames of the ingress. See [Ingress Hosts](#ingress-hosts). |
| `ingress.labels` |  | Set the labels of the ingress |
| `ingress.tls` |  | Set the TLS configuration for the ingress. See [Ingress Hosts](#ingress-hosts). |
| `service.annotations` |  | Annotations to add to the service |
| `service.port` | `80` | Service port |
| `service.type` | `"ClusterIP"` | Service type |

### Security

| Key | Default | Description |
|-----|---------|-------------|
| `networkPolicy.egress` | `[{}]` | Egress rules. The default allows all traffic; `[]` denies all. See the [Hardening Example](#hardening-example). |
| `networkPolicy.enabled` | `false` | Create a NetworkPolicy for the Gotenberg pods |
| `networkPolicy.ingress` | `[{}]` | Ingress rules. The default allows all traffic; `[]` denies all. See [NetworkPolicy Rules](#networkpolicy-rules). |
| `podSecurityContext` |  | Define the security context for the pod |
| `securityContext` | Pod Security `restricted` | Define the security context for the container. The default meets the Pod Security `restricted` level: it runs as non-root user 1001, with no privilege escalation, all capabilities dropped and the `RuntimeDefault` seccomp profile unless `podSecurityContext` sets one. On OpenShift, the user, non-root check and seccomp profile are left to the SCC. The root filesystem stays writable for Chromium. Keys set here override the default's, e.g. `runAsUser`, and the rest stays; set a key to loosen it, e.g. `allowPrivilegeEscalation: true`. |
| `serviceAccount.annotations` |  | Annotations to add to the service account |
| `serviceAccount.automount` | `false` | Mount the service account's API token in the pods. Gotenberg doesn't use the Kubernetes API. |
| `serviceAccount.create` | `false` | Specifies whether a service account should be created |
| `serviceAccount.name` |  | The name of the service account to use. If not set and create is true, a name is generated using the fullname template |

### Helm Test

| Key | Default | Description |
|-----|---------|-------------|
| `testImage.digest` |  | Digest for the test image, e.g. `sha256:...`. Unset pulls the chart's pinned digest when `tag` is unset too, and pulls by tag otherwise. |
| `testImage.repository` | `"docker.io/library/busybox"` | Repository for the test image |
| `testImage.tag` |  | Tag for the test image. Leave unset, with `digest`, for the chart's pinned busybox image. |
| `testPodAnnotations` |  | Set annotations for the helm test pods (for example to disable certain kube-score checks) |

### Deprecated

These still work, and Gotenberg warns at startup about each one set. Its next major version removes them.

| Key | Default | Description |
|-----|---------|-------------|
| `api.disableDebugRouteTelemetry` |  | Deprecated: use `api.enableSystemRoutesTelemetry`. Disable telemetry on the debug route. Leave unset for the upstream default (true). |
| `api.disableDownloadFrom` |  | Deprecated: use `api.disable` with `download-from`. Disable the download from feature. |
| `api.disableHealthCheckRouteTelemetry` |  | Deprecated: use `api.enableSystemRoutesTelemetry`. Disable telemetry on the health check route. Leave unset for the upstream default (true). |
| `api.disableRootRouteTelemetry` |  | Deprecated: use `api.enableSystemRoutesTelemetry`. Disable telemetry on the root route. Leave unset for the upstream default (true). |
| `api.disableVersionRouteTelemetry` |  | Deprecated: use `api.enableSystemRoutesTelemetry`. Disable telemetry on the version route. Leave unset for the upstream default (true). |
| `api.downloadFromAllowList` |  | Deprecated: use `outbound.deny` or `api.downloadFromOutboundDeny` with `all`, and `outbound.denyExcept` or `api.downloadFromOutboundDenyExcept`. Regular expressions for the only `downloadFrom` URLs allowed. Terminate the host, e.g. `^https://files\.example\.com/`: a match skips the deprecated IP checks. |
| `api.downloadFromDenyList` |  | Deprecated: use `outbound.deny` or `api.downloadFromOutboundDeny`. Regular expressions for the `downloadFrom` URLs to refuse. |
| `api.downloadFromDenyPrivateIps` |  | Deprecated: use `outbound.deny` or `api.downloadFromOutboundDeny` with `private`. Refuse `downloadFrom` URLs resolving to a non-public IP. |
| `api.downloadFromDenyPublicIps` |  | Deprecated: use `outbound.deny` or `api.downloadFromOutboundDeny` with `public`. Refuse `downloadFrom` URLs resolving to a public IP. |
| `api.downloadFromEnableEnvironmentProxy` |  | Deprecated: use `outbound.enableEnvironmentProxy`. Route `downloadFrom` requests through the proxy of the `HTTP_PROXY`, `HTTPS_PROXY` and `NO_PROXY` variables. |
| `api.startTimeout` |  | Deprecated: remove it, the API waits as long as the engines it starts may take. Set the maximum duration to wait for the API to start. |
| `chromium.allowList` |  | Deprecated: use `outbound.deny` or `chromium.outboundDeny` with `all`, and `outbound.denyExcept` or `chromium.outboundDenyExcept`. Regular expressions for the only Chromium URLs allowed. The files uploaded to the HTML and Markdown routes load from `file:///tmp/`: include `^file:///tmp/` to keep them. Terminate the host, e.g. `^https://assets\.example\.com/`: a match skips the deprecated IP checks. |
| `chromium.denyList` |  | Deprecated: use `outbound.deny` or `chromium.outboundDeny`. Regular expressions for the Chromium URLs to refuse. Setting it replaces Gotenberg's default, `^file:(?!//\/tmp/).*`, which stops pages reading local files outside the uploads: keep that entry when you add your own. `[]` leaves no deny rule at all, and the install notes warn when the list has no `file:` rule. |
| `chromium.denyPrivateIps` |  | Deprecated: use `outbound.deny` or `chromium.outboundDeny` with `private`. Refuse Chromium URLs resolving to a non-public IP. |
| `chromium.denyPublicIps` |  | Deprecated: use `outbound.deny` or `chromium.outboundDeny` with `public`. Refuse Chromium URLs resolving to a public IP. |
| `chromium.disableRoutes` |  | Deprecated: use `api.disable` with `chromium`. Disable the routes. |
| `chromium.enableEnvironmentProxy` |  | Deprecated: use `outbound.enableEnvironmentProxy`. Route Chromium requests through the proxy of the `HTTP_PROXY`, `HTTPS_PROXY` and `NO_PROXY` variables. |
| `gotenberg.buildDebugData` |  | Deprecated: remove it, `api.enableDebugRoute` builds the data. Build the debug data the debug route serves. |
| `gotenberg.hideBanner` |  | Deprecated: remove it, Gotenberg prints the banner only to a terminal. Hide the banner above the startup summary. |
| `libreOffice.allowList` |  | Deprecated: use `outbound.deny` or `libreOffice.outboundDeny` with `all`, and `outbound.denyExcept` or `libreOffice.outboundDenyExcept`. Regular expressions for the only LibreOffice URLs allowed. Terminate the host, e.g. `^https://files\.example\.com/`: a match skips the deprecated IP checks. |
| `libreOffice.denyList` |  | Deprecated: use `outbound.deny` or `libreOffice.outboundDeny`. Regular expressions for the LibreOffice URLs to refuse. |
| `libreOffice.denyPrivateIps` |  | Deprecated: use `outbound.deny` or `libreOffice.outboundDeny` with `private`. Refuse LibreOffice URLs resolving to a non-public IP. |
| `libreOffice.denyPublicIps` |  | Deprecated: use `outbound.deny` or `libreOffice.outboundDeny` with `public`. Refuse LibreOffice URLs resolving to a public IP. |
| `libreOffice.disableRoutes` |  | Deprecated: use `api.disable` with `libreoffice`. Disable the routes. |
| `libreOffice.enableEnvironmentProxy` |  | Deprecated: use `outbound.enableEnvironmentProxy`. Route LibreOffice requests through the proxy of the `HTTP_PROXY`, `HTTPS_PROXY` and `NO_PROXY` variables. |
| `logging.stdEnableGcpFields` |  | Deprecated: use `logging.stdFormat` with `gcp`. Enable GCP log field mapping for Cloud Run. |
| `pdf.allowList` |  | Deprecated: use `outbound.deny` with `all`, and `outbound.denyExcept`. Regular expressions for the only timestamp authority URLs allowed. Terminate the host, e.g. `^https://files\.example\.com/`: a match skips the deprecated IP checks. |
| `pdf.denyList` |  | Deprecated: use `outbound.deny`. Regular expressions for the timestamp authority URLs to refuse. |
| `pdf.denyPrivateIps` |  | Deprecated: use `outbound.deny` with `private`. Refuse timestamp authority URLs resolving to a non-public IP. |
| `pdf.denyPublicIps` |  | Deprecated: use `outbound.deny` with `public`. Refuse timestamp authority URLs resolving to a public IP. |
| `pdf.disableRoutes` |  | Deprecated: use `api.disable` with `pdf`. Disable the /forms/pdf routes. |
| `pdf.disableStages` |  | Deprecated: use `api.disable` with `stages`. Refuse the `stages` field of the conversion routes, so they only convert. |
| `pdf.enableEnvironmentProxy` |  | Deprecated: use `outbound.enableEnvironmentProxy`. Route timestamp authority requests through the proxy of the `HTTP_PROXY`, `HTTPS_PROXY` and `NO_PROXY` variables. |
| `webhook.allowList` |  | Deprecated: use `outbound.deny` or `webhook.outboundDeny` with `all`, and `outbound.denyExcept` or `webhook.outboundDenyExcept`. Regular expressions for the only webhook URLs allowed. Terminate the host, e.g. `^https://files\.example\.com/`: a match skips the deprecated IP checks. |
| `webhook.denyList` |  | Deprecated: use `outbound.deny` or `webhook.outboundDeny`. Regular expressions for the webhook URLs to refuse. |
| `webhook.denyPrivateIps` |  | Deprecated: use `outbound.deny` or `webhook.outboundDeny` with `private`. Refuse webhook URLs resolving to a non-public IP. |
| `webhook.denyPublicIps` |  | Deprecated: use `outbound.deny` or `webhook.outboundDeny` with `public`. Refuse webhook URLs resolving to a public IP. |
| `webhook.disable` |  | Deprecated: use `api.disable` with `webhook`. Disable the webhook feature. |
| `webhook.enableEnvironmentProxy` |  | Deprecated: use `outbound.enableEnvironmentProxy`. Route webhook requests through the proxy of the `HTTP_PROXY`, `HTTPS_PROXY` and `NO_PROXY` variables. |
| `webhook.retryMaxWait` |  | Deprecated: remove it, Gotenberg settles on 30s at most between retries. Set the maximum duration to wait before trying to call the webhook again (default 30s). |
| `webhook.retryMinWait` |  | Deprecated: remove it, Gotenberg settles on 1s before the first retry. Set the minimum duration to wait before trying to call the webhook again (default 1s). |

## Value Details

### Extra Volumes
To hold Gotenberg's working files in memory, for example:

```yaml
volumes:
  - name: tmp-volume
    emptyDir:
      medium: Memory
      sizeLimit: 2Gi
volumeMounts:
  - name: tmp-volume
    mountPath: /tmp
```

A memory-backed volume counts toward the container's memory limit.

### Graceful Shutdown
When Kubernetes stops a pod:

1. The default `lifecycle.preStop` sleeps 5 seconds. Gotenberg keeps accepting connections while Service endpoints propagate, which prevents dropped connections during scale-down and rolling updates. A `preStop` handler of your own, e.g. `exec`, replaces the sleep; `lifecycle.preStop: null` drops it.
2. Gotenberg finishes the running requests, webhooks included, for up to `gotenberg.gracefulShutdownDurationSec`. Unset, it waits as long as `api.timeout`, and at least 30 seconds.
3. Kubernetes kills the pod after `terminationGracePeriodSeconds`, counted from step 1. Unset, the chart gives it 10 seconds more than step 2.

With a longer `preStop`, or the timeout set through `API_TIMEOUT` in `extraEnv`, set `terminationGracePeriodSeconds` yourself.

### HTTPRoute Parents
```yaml
gateway:
  enabled: true
  parentRefs:
    - name: my-gateway
      namespace: default
      sectionName: https
  hostnames:
    - gotenberg.example.com
```

### Ingress Hosts
```yaml
ingress:
  enabled: true
  className: nginx
  hosts:
    - host: gotenberg.example.com
      paths:
        - path: /
          pathType: ImplementationSpecific
  tls:
    - secretName: gotenberg-example-tls
      hosts:
        - gotenberg.example.com
```

### NetworkPolicy Rules
To accept API calls from one client only:

```yaml
networkPolicy:
  enabled: true
  ingress:
    - from:
        - podSelector:
            matchLabels:
              app: my-client
      ports:
        - port: 3000
```

`3000` is `api.port`. The [Hardening Example](#hardening-example) has egress rules.

### OpenTelemetry Export
Gotenberg exports traces, metrics and logs with the standard `OTEL_*` variables:

```yaml
extraEnv:
  - name: OTEL_EXPORTER_OTLP_ENDPOINT
    value: http://otel-collector:4317
  - name: OTEL_TRACES_EXPORTER
    value: otlp
  - name: OTEL_LOGS_EXPORTER
    value: otlp
```

To serve Prometheus metrics, use `metrics.enabled` instead.

### Outbound Rules
Gotenberg reaches every address its network does, unless `outbound.deny` refuses it. The rules cover Chromium, LibreOffice, the /forms/convert routes, webhooks, `downloadFrom` and timestamp authorities, but never the files uploaded with a request. They take:

| Value | Matches |
|-------|---------|
| `private` | hosts that resolve to a non-public address, such as the cluster network or the cloud metadata service |
| `public` | hosts that resolve to a public address |
| `all` | everything |
| `minio.internal` | this host |
| `.corp.example` | every name below `corp.example`, but not `corp.example` itself |
| `10.0.0.5`, `10.0.0.0/8` | hosts that resolve to one of these addresses |

An exception always wins, and needs something denied: the chart refuses `denyExcept` on its own. To refuse private addresses but let webhooks alone reach the cluster:

```yaml
outbound:
  deny:
    - private
webhook:
  outboundDenyExcept:
    - .svc.cluster.local
```

To reach a few hosts and nothing else:

```yaml
outbound:
  deny:
    - all
  denyExcept:
    - assets.example.com
    - .corp.example
```

The /forms/convert/html and /forms/convert/markdown routes follow both Chromium's rules and LibreOffice's. A deprecated `allowList`, `denyList` or IP check adds to these rules: a URL must pass both. See [Restrict outbound requests](https://gotenberg.dev/docs/operate/outbound).

### VPA Resource Policy
`vpa.resourcePolicy` limits what the autoscaler may set for the container, which is named `gotenberg`:

```yaml
vpa:
  enabled: true
  resourcePolicy:
    containerPolicies:
      - containerName: gotenberg
        minAllowed:
          cpu: 100m
          memory: 512Mi
        maxAllowed:
          cpu: 2
          memory: 4Gi
```
