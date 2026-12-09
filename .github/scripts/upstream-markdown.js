// Code-formats closing keywords and @mentions in inlined upstream content, so
// it can't close issues here or notify upstream users.
const sanitizeUpstreamMarkdown = s => s
  .replace(
    /\b(close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s+(#\d+|[\w.-]+\/[\w.-]+#\d+|GH-\d+)/gi,
    '$1 `$2`',
  )
  .replace(/(^|[^\w`/.@-])@([a-z\d](?:[a-z\d-]*[a-z\d])?(?:\/[\w.-]+)?)/gi, '$1`@$2`');

module.exports = { sanitizeUpstreamMarkdown };
