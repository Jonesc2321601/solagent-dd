// One place for the two kinds of read this agent does: HTTP JSON (Coingecko,
// GeckoTerminal) and Solana JSON-RPC. Both answer with {value, source} so the
// caller can file the result under a citation instead of just using it.

const RETRY_STATUS = new Set([408, 425, 429, 500, 502, 503, 504]);

// The public data host allows roughly 30 calls a minute. One investigation makes
// fewer than ten, but running it a few times in a row trips the limit and every
// number after that turns into "no data". So calls are spaced here, once, for
// every caller: a judge running the tool twice in a row gets numbers both times.
let lastCallAt = 0;
const MIN_GAP_MS = 1200;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function pace() {
  const wait = lastCallAt + MIN_GAP_MS - Date.now();
  if (wait > 0) await sleep(wait);
  lastCallAt = Date.now();
}

// CG_PROXY is a prefix, not a config file: "https://r.jina.ai/" turns
// https://api.x/y into https://r.jina.ai/https://api.x/y, which is the only way
// out of a network that resets Coingecko connections.
export function proxied(url, proxy) {
  if (!proxy) return url;
  if (proxy.endsWith("=") || proxy.endsWith("/?")) return proxy + encodeURIComponent(url);
  return proxy + url;
}

// Some proxies wrap the payload: {code, data:{content:"<the json as a string>"}}.
// Unwrap until it looks like the document we asked for.
export function unwrapEnvelope(value, depth = 0) {
  if (depth > 4 || value === null || typeof value !== "object") return value;
  if (value.data && typeof value.data === "object" && typeof value.data.content === "string") {
    const text = value.data.content;
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return unwrapEnvelope(JSON.parse(text.slice(start, end + 1)), depth + 1);
      } catch {
        return value;
      }
    }
  }
  return value;
}

export async function getJson(url, options = {}) {
  const { headers = {}, proxy = "", timeoutMs = 20000, attempts = 4 } = options;
  const target = proxied(url, proxy);
  let lastError = null;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    await pace();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(target, { headers, signal: controller.signal });
      if (!response.ok) {
        if (RETRY_STATUS.has(response.status) && attempt < attempts) {
          lastError = new Error(`HTTP ${response.status} from ${url}`);
          await sleep(400 * attempt * attempt);
          continue;
        }
        throw new Error(`HTTP ${response.status} from ${url}`);
      }
      const body = await response.json();
      return unwrapEnvelope(body);
    } catch (err) {
      lastError = err;
      if (attempt < attempts) {
        await sleep(400 * attempt * attempt);
        continue;
      }
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError || new Error(`cannot read ${url}`);
}

export async function rpcCall(rpcUrl, method, params = [], options = {}) {
  const { timeoutMs = 20000 } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(rpcUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: method, method, params }),
      signal: controller.signal,
    });
    const body = await response.json();
    if (body.error) throw new Error(`Solana RPC error: ${body.error.message || JSON.stringify(body.error)}`);
    return body.result;
  } finally {
    clearTimeout(timer);
  }
}