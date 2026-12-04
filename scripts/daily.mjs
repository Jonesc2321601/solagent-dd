#!/usr/bin/env node
// Run the ten-mint scorecard once and keep the run in a dated folder, so the same
// tokens can be compared across days instead of only once. Usage:
//   node scripts/daily.mjs            (writes demo/scorecard/history/<YYYY-MM-DD>/)
// The comparison is between verdicts, not prices: a token whose band moved is the
// only thing this prints, because that is the part a reader can act on.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const HISTORY = resolve(ROOT, "demo/scorecard/history");
const INDEX_JSON = resolve(HISTORY, "index.json");
const INDEX_MD = resolve(HISTORY, "index.md");

function runScorecard(outDir) {
  const result = spawnSync(
    process.execPath,
    [resolve(ROOT, "scripts/scorecard.mjs"), "--out", outDir],
    { cwd: ROOT, encoding: "utf8" },
  );
  if (result.status !== 0) {
    throw new Error(`scorecard exited ${result.status}: ${(result.stderr || "").slice(0, 400)}`);
  }
  return result.stdout;
}

function loadIndex() {
  if (!existsSync(INDEX_JSON)) return [];
  try {
    const parsed = JSON.parse(readFileSync(INDEX_JSON, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function summarise(run) {
  return {
    date: run.date,
    ranAt: run.ranAt,
    rows: run.rows.map((row) => ({
      label: row.label,
      verdict: row.error ? "failed" : row.verdict,
      points: Number.isFinite(row.points) ? row.points : null,
      measured: Number.isFinite(row.measured) ? row.measured : null,
    })),
  };
}

function renderIndex(entries) {
  const labels = [...new Set(entries.flatMap((entry) => entry.rows.map((row) => row.label)))];
  const head = `| run | ${labels.join(" | ")} |`;
  const rule = `|---|${labels.map(() => "---").join("|")}|`;
  const lines = entries.map((entry) => {
    const byLabel = new Map(entry.rows.map((row) => [row.label, row]));
    const cells = labels.map((label) => {
      const row = byLabel.get(label);
      if (!row) return "—";
      if (row.verdict === "failed") return "failed";
      const points = row.points === null ? "" : ` ${row.points >= 0 ? "+" : ""}${row.points}`;
      return `${row.verdict}${points}`;
    });
    return `| ${entry.date} | ${cells.join(" | ")} |`;
  });
  return [
    "# Scorecard history",
    "",
    "The same ten mints, one run per day, written by `node scripts/daily.mjs`. Each cell is a verdict",
    "and the points behind it; a dash means that token was not in that run. A band that moves between",
    "two rows was caused by something that changed on chain, because nothing in the tool is tuned per day.",
    "",
    head,
    rule,
    ...lines,
    "",
    "Per-run detail lives beside this file, in `<date>/scorecard.md` and `<date>/scorecard.json`.",
    "",
  ].join("\n");
}

function diff(previous, current) {
  if (!previous) return ["first run recorded, nothing to compare against."];
  const before = new Map(previous.rows.map((row) => [row.label, row]));
  const notes = [];
  for (const row of current.rows) {
    const old = before.get(row.label);
    if (!old) {
      notes.push(`${row.label}: new in this run (${row.verdict} ${row.points})`);
      continue;
    }
    if (old.verdict !== row.verdict || old.points !== row.points) {
      notes.push(`${row.label}: ${old.verdict} ${old.points} -> ${row.verdict} ${row.points}`);
    }
  }
  return notes.length ? notes : ["no token changed band since the previous run."];
}

function main() {
  const date = new Date().toISOString().slice(0, 10);
  const outDir = resolve(HISTORY, date);
  mkdirSync(outDir, { recursive: true });

  process.stderr.write(`running the scorecard into ${outDir}\n`);
  runScorecard(outDir);

  const raw = JSON.parse(readFileSync(resolve(outDir, "scorecard.json"), "utf8"));
  const entry = summarise({ date, ranAt: raw.ranAt, rows: raw.mints });

  const entries = loadIndex().filter((item) => item.date !== date);
  entries.push(entry);
  entries.sort((a, b) => a.date.localeCompare(b.date));

  writeFileSync(INDEX_JSON, `${JSON.stringify(entries, null, 2)}\n`, "utf8");
  writeFileSync(INDEX_MD, renderIndex(entries), "utf8");

  const previous = entries.length > 1 ? entries[entries.length - 2] : null;
  process.stdout.write(`recorded ${date}: ${entry.rows.length} mints\n`);
  for (const line of diff(previous, entry)) process.stdout.write(`  ${line}\n`);
}

try {
  main();
} catch (err) {
  process.stderr.write(`daily run failed: ${err.message}\n`);
  process.exit(1);
}