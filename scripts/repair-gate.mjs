#!/usr/bin/env node
// Repair gate. Runs before a write to .kiro/specs/repair-*/tasks.md.
// Reads the hook event as JSON on standard input.
// Exit 0 allows the write. Exit 2 blocks it and the reason goes to standard error.
// It reads one file (verdict.json beside tasks.md) and changes nothing.

import { readFileSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";

const TARGET = /\/\.kiro\/specs\/repair-[^/]+\/tasks\.md$/;

const UNKNOWN_REASON =
  "The verdict for this part is unknown. The evidence is missing. Photograph the rating plate, then run check_fit again. Do not write the repair tasks until the verdict is fits.";

function block(reason) {
  return { allow: false, reason };
}

function targetPath(event) {
  const input = event && typeof event === "object" ? event.tool_input : undefined;
  if (!input || typeof input !== "object") return undefined;
  for (const key of ["path", "file_path", "filePath"]) {
    if (typeof input[key] === "string" && input[key] !== "") return input[key];
  }
  return undefined;
}

/**
 * Decides whether a write may go ahead.
 * @param {unknown} event the hook event, already parsed
 * @param {(path: string) => string} readText returns file text, or throws if it cannot be read
 * @param {string} [fallbackDir] used to resolve a relative path when the event has no cwd
 * @returns {{ allow: true } | { allow: false, reason: string }}
 */
export function evaluate(event, readText, fallbackDir = ".") {
  if (event === null || typeof event !== "object") {
    return block("The repair gate could not read the hook event, so it blocked the write.");
  }
  const raw = targetPath(event);
  if (raw === undefined) return { allow: true };
  const base = typeof event.cwd === "string" && event.cwd !== "" ? event.cwd : fallbackDir;
  const path = (isAbsolute(raw) ? resolve(raw) : resolve(base, raw)).replaceAll("\\", "/");
  if (!TARGET.test(path)) return { allow: true };

  const verdictPath = join(dirname(path), "verdict.json");
  let text;
  try {
    text = readText(verdictPath);
  } catch {
    return block(
      "There is no recorded verdict for this repair. Run check_fit for the part, save the result as verdict.json in the repair folder, then write the tasks.",
    );
  }
  let record;
  try {
    record = JSON.parse(text);
  } catch {
    return block("verdict.json is not valid JSON. Save the check_fit result again, then write the tasks.");
  }
  if (record === null || typeof record !== "object" || typeof record.verdict !== "string") {
    return block("verdict.json has no verdict. Save the check_fit result again, then write the tasks.");
  }
  if (record.verdict === "unknown") return block(UNKNOWN_REASON);
  if (record.verdict === "does_not_fit") {
    return block(
      "The rules say this part does not fit. Do not write repair tasks for it. Check another part, and cite the rule and manual page that rejected this one.",
    );
  }
  if (record.verdict !== "fits") {
    return block("The recorded verdict is not fits, so the repair tasks are not written. Run check_fit again.");
  }
  if (Array.isArray(record.checks)) {
    const bad = record.checks.find(
      (check) => check && typeof check === "object" && (check.result === "does_not_fit" || check.result === "unknown"),
    );
    if (bad) {
      return block(
        `verdict.json says fits, but its ${String(bad.rule)} check is ${bad.result}. The rules combine checks so that cannot happen. Save the check_fit result again.`,
      );
    }
  }
  // check_fit returns requiresTechnician; older records use requires_technician.
  if (record.requires_technician === true || record.requiresTechnician === true) {
    return block("This repair needs a qualified technician. Second Wind does not write steps for it.");
  }
  return { allow: true };
}

function main() {
  let event;
  try {
    event = JSON.parse(readFileSync(0, "utf8"));
  } catch {
    event = null;
  }
  const result = evaluate(event, (path) => readFileSync(path, "utf8"), process.cwd());
  if (!result.allow) {
    process.stderr.write(`${result.reason}\n`);
    process.exit(2);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) main();
