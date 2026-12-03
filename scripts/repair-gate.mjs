#!/usr/bin/env node
// Repair gate. Runs before a write to .kiro/specs/repair-*/tasks.md.
// Reads the hook event as JSON on standard input.
// Exit 0 allows the write. Exit 2 blocks it and the reason goes to standard error.
// It reads verdict.json beside tasks.md and changes nothing. A "fits" record is not trusted:
// the gate first verifies the record's signature (made by check_fit with a key outside the repository),
// then runs the rules again on the check_fit input the record holds, and blocks unless they agree.

import { readFileSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";

const TARGET = /\/\.kiro\/specs\/repair-[^/]+\/tasks\.md$/;

const UNKNOWN_REASON =
  "The verdict for this part is unknown. The evidence is missing. Photograph the rating plate, then run check_fit again. Do not write the repair tasks until the verdict is fits.";

function block(reason) {
  return { allow: false, reason };
}

/**
 * Two layouts are accepted. The flat one has a verdict string at the top. The nested one is the check_fit
 * result as the tool returns it: verdict is an object holding verdict, checks and requiresTechnician, with
 * input and signature beside it. A copy that kept the tool's structuredContent wrapper is accepted too.
 * Both come out flat, with the same fields the signature covers, so one set of checks serves both.
 */
function flatten(record) {
  if (record === null || typeof record !== "object") return record;
  let top = record;
  if (top.verdict === undefined && top.structuredContent !== null && typeof top.structuredContent === "object") {
    top = top.structuredContent;
  }
  const inner = top.verdict;
  if (inner === null || typeof inner !== "object" || Array.isArray(inner)) return top;
  return {
    verdict: inner.verdict,
    checks: inner.checks,
    requiresTechnician: inner.requiresTechnician,
    requires_technician: inner.requires_technician,
    input: top.input,
    signature: top.signature,
  };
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
 * @param {(input: unknown) => { verdict?: { verdict: string, checks: { rule: string, result: string }[] }, error?: string }} [recheck]
 *   runs check_fit again on a recorded input. When given, a "fits" record must hold its input and the rules must agree.
 * @param {(record: object) => { ok: true } | { ok: false, reason: string }} [checkSignature]
 *   verifies the record's signature. When given, it runs before any other check on a "fits" record.
 * @returns {{ allow: true } | { allow: false, reason: string }}
 */
export function evaluate(event, readText, fallbackDir = ".", recheck = undefined, checkSignature = undefined) {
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
  record = flatten(record);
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
  if (checkSignature !== undefined) {
    const signed = checkSignature(record);
    if (!signed.ok) return block(signed.reason);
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
  if (recheck !== undefined) {
    if (record.input === undefined) {
      return block(
        "verdict.json does not record the check_fit input, so the gate cannot run the rules again. Save the check_fit result again, with its input, then write the tasks.",
      );
    }
    const again = recheck(record.input);
    if (again.error !== undefined || again.verdict === undefined) {
      return block(`The gate ran the rules again on the recorded input and got no verdict: ${again.error ?? "no answer"}`);
    }
    if (again.verdict.verdict !== "fits") {
      return block(
        `verdict.json says fits, but the rules, run again on the input it records, say ${again.verdict.verdict}. Do not write the repair tasks. Run check_fit again.`,
      );
    }
    if (again.verdict.requiresTechnician === true) {
      return block("This repair needs a qualified technician. Second Wind does not write steps for it.");
    }
    const before = (record.checks ?? []).map((c) => `${c.rule}:${c.result}`).join(",");
    const after = again.verdict.checks.map((c) => `${c.rule}:${c.result}`).join(",");
    if (before !== after) {
      return block("verdict.json does not match the rules run again on its own input. Save the check_fit result again.");
    }
  }
  return { allow: true };
}

/** check_fit itself, from the built packages, so the gate decides with the same rules as the server. */
async function loadRecheck() {
  const at = (path) => new URL(path, import.meta.url).href;
  try {
    const [{ checkFit }, { Catalogue }, { loadDevices }] = await Promise.all([
      import(at("../packages/mcp/dist/tools/check-fit.js")),
      import(at("../packages/mcp/dist/catalogue.js")),
      import(at("../packages/registry/dist/src/load.js")),
    ]);
    const catalogue = new Catalogue(loadDevices().values());
    return (input) => {
      const result = checkFit(catalogue, input);
      if (result.isError) return { error: result.content?.[0]?.text ?? "check_fit failed" };
      return { verdict: result.structuredContent?.verdict };
    };
  } catch {
    return () => ({ error: "the rules are not built. Run npm run build, then try again." });
  }
}

const RERUN = "Run check_fit again and save its result unchanged, signature included.";
const SIGNATURE_REASONS = {
  missing: `verdict.json has no signature, so the gate cannot tell that check_fit produced it. ${RERUN}`,
  malformed: `The signature in verdict.json is not in the form check_fit writes. ${RERUN}`,
  unknown_key: `verdict.json was signed with a key this machine does not have. The key is kept per machine. ${RERUN}`,
  mismatch: `The signature in verdict.json does not match its input, verdict and checks, so something was changed after check_fit signed it. ${RERUN}`,
};

/** Signature check from the built signing module. It reads the key and never creates it. */
async function loadSignatureCheck() {
  try {
    const signing = await import(new URL("../packages/mcp/dist/signing.js", import.meta.url).href);
    return (record) => {
      let key;
      try {
        key = signing.loadKey();
      } catch {
        return { ok: false, reason: `The signing key file cannot be read. ${RERUN}` };
      }
      if (key === undefined) {
        return { ok: false, reason: `This machine has no signing key yet, so no record here can be checked. ${RERUN}` };
      }
      const result = signing.verify(
        key,
        { input: record.input, verdict: record.verdict, checks: record.checks },
        record.signature,
      );
      return result.ok ? { ok: true } : { ok: false, reason: SIGNATURE_REASONS[result.reason] };
    };
  } catch {
    return () => ({ ok: false, reason: "The signing code is not built. Run npm run build, then try again." });
  }
}

async function main() {
  let event;
  try {
    event = JSON.parse(readFileSync(0, "utf8"));
  } catch {
    event = null;
  }
  const result = evaluate(event, (path) => readFileSync(path, "utf8"), process.cwd(), await loadRecheck(), await loadSignatureCheck());
  if (!result.allow) {
    process.stderr.write(`${result.reason}\n`);
    process.exit(2);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) await main();
