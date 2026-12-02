// Configuration for the agent: everything comes from the environment so a run
// can be reproduced by writing down six variables instead of code paths.

import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const DEFAULTS = {
  COINGECKO_PLAN: "demo",
  SOLANA_RPC: "https://api.mainnet-beta.solana.com",
  HTTP_TIMEOUT_MS: "20000",
  CG_PROXY: "",
};

// A deliberately small .env reader: KEY=value, # comments, optional quotes.
// Values already in the environment win, so a shell can override a file.
export function loadEnv(cwd = process.cwd()) {
  const file = join(cwd, ".env");
  if (!existsSync(file)) return;
  for (const raw of readFileSync(file, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq < 1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

export function readConfig(env = process.env) {
  const plan = (env.COINGECKO_PLAN || DEFAULTS.COINGECKO_PLAN).toLowerCase();
  return {
    plan: plan === "pro" ? "pro" : "demo",
    key: env.COINGECKO_API_KEY || "",
    rpc: env.SOLANA_RPC || DEFAULTS.SOLANA_RPC,
    holderRpc: env.HOLDER_RPC || "",
    proxy: env.CG_PROXY || DEFAULTS.CG_PROXY,
    timeoutMs: Number(env.HTTP_TIMEOUT_MS || DEFAULTS.HTTP_TIMEOUT_MS),
    // Optional narrator. Without these the memo is printed on its own, which is
    // the honest default: no model, no prose.
    llmBase: env.LLM_BASE_URL || "",
    llmKey: env.LLM_API_KEY || "",
    llmModel: env.LLM_MODEL || "gpt-4o-mini",
  };
}