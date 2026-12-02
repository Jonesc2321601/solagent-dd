// A stdio MCP server, so another agent (Claude, Codex, anything that speaks MCP)
// can call these five tools directly instead of parsing our stdout.
// Protocol: JSON-RPC 2.0, one object per line, no batching.

import { readConfig } from "./env.js";
import { TOOL_SPECS } from "./tools.js";

const VERSION = "0.1.0";

function reply(id, result) {
  return { jsonrpc: "2.0", id, result };
}

function fail(id, code, message) {
  return { jsonrpc: "2.0", id, error: { code, message } };
}

async function handle(message, cfg) {
  const { id, method, params } = message;

  if (method === "initialize") {
    return reply(id, {
      protocolVersion: "2024-11-05",
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: "solagent-dd", version: VERSION },
    });
  }

  if (method === "notifications/initialized" || method === "initialized") return null;

  if (method === "ping") return reply(id, {});

  if (method === "tools/list") {
    return reply(id, {
      tools: TOOL_SPECS.map((spec) => ({
        name: spec.name,
        description: spec.description,
        inputSchema: spec.inputSchema,
      })),
    });
  }

  if (method === "tools/call") {
    const name = params && params.name;
    const args = (params && params.arguments) || {};
    const spec = TOOL_SPECS.find((item) => item.name === name);
    if (!spec) return fail(id, -32602, `unknown tool: ${name}`);
    try {
      const result = await spec.run(cfg, args);
      const text = JSON.stringify(result, null, 2);
      return reply(id, { content: [{ type: "text", text }], isError: Boolean(result.missing) });
    } catch (err) {
      return reply(id, { content: [{ type: "text", text: `error: ${err.message}` }], isError: true });
    }
  }

  return fail(id, -32601, `method not found: ${method}`);
}

// Reads newline-delimited JSON from stdin and writes one JSON object per line.
export function serveMcp(streams = {}) {
  const input = streams.input || process.stdin;
  const output = streams.output || process.stdout;
  const cfg = readConfig(process.env);
  let buffer = "";

  input.setEncoding("utf8");
  input.on("data", (chunk) => {
    buffer += chunk;
    let index = buffer.indexOf("\n");
    while (index >= 0) {
      const line = buffer.slice(0, index).trim();
      buffer = buffer.slice(index + 1);
      index = buffer.indexOf("\n");
      if (!line) continue;
      let message;
      try {
        message = JSON.parse(line);
      } catch {
        output.write(`${JSON.stringify(fail(null, -32700, "parse error"))}\n`);
        continue;
      }
      handle(message, cfg)
        .then((response) => {
          if (response) output.write(`${JSON.stringify(response)}\n`);
        })
        .catch((err) => {
          output.write(`${JSON.stringify(fail(message.id ?? null, -32603, err.message))}\n`);
        });
    }
  });

  return new Promise((resolve) => {
    input.on("end", resolve);
  });
}