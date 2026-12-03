#!/usr/bin/env node
// Writes a repair spec from check_fit results.
// Usage: node scripts/write-repair-spec.mjs <input.json> [--root <dir>]
// It decides nothing about fit. It copies the verdict (and the signature, if check_fit gave one), and asks the repair gate
// before it writes tasks.md. Exit 0: written. Exit 2: tasks.md blocked by the gate.
// Exit 1: the input could not be used.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { evaluate } from "./repair-gate.mjs";



/** Registry text can hold an em dash. House style allows none, so it becomes a comma. */
function clean(text) {
  return String(text).replace(/\s*\u2014\s*/g, ", ");
}

/** Text for the end of a sentence: no trailing full stop, so one can be added. */
function bare(text) {
  return clean(text).replace(/[.\s]+$/, "");
}

function slug(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function folderName(device, part) {
  return `repair-${slug(device.make)}-${slug(device.model)}-${slug(part)}`;
}

function cite(c) {
  const fromUrl = /[?&]page=(\d+)/.exec(c.url ?? "")?.[1];
  const number = c.page ?? fromUrl;
  const page = number === undefined || number === null ? "page not given" : `page ${number}`;
  const quote = c.quote ? `, "${c.quote}"` : "";
  return clean(`${c.manual}, ${page}, ${c.url}${quote}`);
}

function need(condition, message) {
  if (!condition) throw new Error(message);
}

function checkInput(input) {
  need(input && typeof input === "object", "The input must be a JSON object.");
  need(input.device?.make && input.device?.model, "The input needs device.make and device.model.");
  need(input.part, "The input needs part, for example belt.");
  need(input.symptom && input.outcome, "The input needs symptom and outcome.");
  need(input.plate?.photo, "The input needs plate.photo, the path of the plate photo.");
  need(Array.isArray(input.candidates) && input.candidates.length > 0, "The input needs at least one candidate.");
  for (const c of input.candidates) {
    need(c.id && c.check?.verdict?.verdict, `Candidate ${c.id ?? "?"} needs an id and the check_fit data as check.`);
  }
  const chosen = input.candidates.find((c) => c.id === input.chosen);
  need(chosen, `The chosen candidate ${input.chosen} is not in candidates.`);
  return chosen;
}

const LABEL = { fits: "Accepted", does_not_fit: "Rejected", unknown: "Not decided (evidence missing)" };

function variantLabel(verdict) {
  const v = verdict.variant;
  const type = v.variant?.typeCode;
  if (v.status === "confirmed") return `type ${type}, printed on the plate`;
  if (v.status === "inferred") return `type ${type}, inferred from the plate`;
  return "unknown";
}

function claimsText(claims) {
  const bits = [];
  if (claims?.models?.length) bits.push(`models: ${claims.models.join(", ")}`);
  if (claims?.part_numbers?.length) bits.push(`part numbers: ${claims.part_numbers.join(", ")}`);
  return bits.length ? bits.join("; ") : "no model and no part number";
}

function requirements(input, chosen) {
  const { device } = input;
  const verdict = chosen.check.verdict;
  const out = [];
  out.push(`# Requirements: repair ${device.make} ${device.model} ${input.part}`, "");
  out.push(`The ${device.make} ${device.model} has this problem: ${input.symptom}. This spec repairs it with a part that passed the fit rules.`, "");
  out.push("## Safety", "");
  out.push("1. Unplug the device from the mains, and keep it unplugged until the reassembly step says otherwise.");
  out.push("2. Do not open a sealed power supply, work on mains wiring, replace a mains cord or plug, or solder on the mains side. If the repair needs any of these: This repair needs a qualified technician.");
  out.push("3. Fit only a part whose verdict is `fits`. A verdict of `unknown` is not a fit.");
  out.push("4. A part the manual marks as safety-critical (the warning triangle) is replaced only with the exact listed part, and only by a qualified technician.");
  out.push("5. Run the device only on a supply its plate lists.", "");
  out.push("## The variant", "");
  out.push(`- Plate photo: \`${input.plate.photo}\`.`);
  for (const [label, text] of Object.entries(input.plate.printed ?? {})) out.push(`- Plate prints, ${label}: ${text}.`);
  out.push(`- Variant: ${variantLabel(verdict)}.`);
  const v = verdict.variant;
  if (v.variant?.citation) out.push(`- Manual variant table: ${cite(v.variant.citation)}.`);
  if (v.status === "inferred") {
    out.push("- The plate prints no type letters, so the variant is worked out by elimination:");
    v.steps.forEach((s, i) => {
      out.push(`  ${i + 1}. ${bare(s.evidence)}. Removed: ${s.removed.join(", ")}. Left: ${s.remaining.join(", ")}. Source: ${cite(s.citation)}.`);
    });
    if (v.steps.some((s) => s.kind === "approval_mark")) {
      out.push("- One step rests on an approval mark. The mark is evidence from the plate, outside the manual.");
    }
  }
  if (input.plate.note) out.push(`- Note: ${clean(input.plate.note)}`);
  out.push("");
  out.push("## Candidate parts", "");
  input.candidates.forEach((c, i) => {
    const cv = c.check.verdict;
    out.push(`### R${i + 1}. ${c.label ?? c.id}: ${LABEL[cv.verdict] ?? cv.verdict}`, "");
    out.push(`- Verdict: \`${cv.verdict}\`${c.id === input.chosen ? " (the part this repair uses)" : ""}.`);
    out.push(`- The listing claims: ${claimsText(c.claims)}. This is the seller's statement, not a measurement.`);
    for (const k of cv.checks) {
      out.push(`- Rule \`${k.rule}\`: \`${k.result}\`. ${clean(k.summary)}`);
      for (const ci of k.citations) out.push(`  - Evidence: ${cite(ci)}.`);
    }
    out.push("");
  });
  out.push("## Outcome", "");
  out.push(`The original symptom no longer occurs. ${input.outcome}`, "");
  if (input.planned_check) out.push(`Planned check: ${bare(input.planned_check)}.`, "");
  return out.join("\n");
}

function mdCell(text) {
  return clean(text).replace(/\|/g, "/").replace(/\n/g, " ");
}

function design(input, chosen) {
  const verdict = chosen.check.verdict;
  const part = chosen.check.part;
  const out = [];
  out.push(`# Design: repair ${input.device.make} ${input.device.model} ${input.part}`, "");
  out.push("## Evidence chain", "");
  out.push("```");
  out.push("plate photo");
  out.push(`  -> printed supply range and approval mark`);
  out.push(`  -> manual variant table -> ${variantLabel(verdict)}`);
  out.push(`  -> manual parts list -> ${part ? `${part.part_number} (${part.description})` : "part"}`);
  out.push("  -> candidate claims -> rule checks -> verdict");
  out.push(`  -> ${verdict.verdict}`);
  out.push("```", "");
  out.push("## Checks", "");
  out.push("| Candidate | Rule | Result | Why | Evidence |");
  out.push("| --- | --- | --- | --- | --- |");
  for (const c of input.candidates) {
    for (const k of c.check.verdict.checks) {
      const ev = k.citations.map((ci) => cite(ci)).join("; ");
      out.push(`| ${mdCell(c.id)} | ${k.rule} | ${k.result} | ${mdCell(k.summary)} | ${mdCell(ev)} |`);
    }
  }
  out.push("");
  out.push("## Verdict record", "");
  out.push("`verdict.json` is the `check_fit` verdict for the chosen part, copied unchanged, with the input it was given. Before `tasks.md` is written, the gate runs the rules again on that input and blocks the write unless they still say fits.", "");
  return out.join("\n");
}

function hasDimensionData(chosen) {
  return chosen.check.verdict.checks.some((k) => k.rule === "dimension" && k.result !== "skipped");
}

/** The claim the identity rule accepted, read from its own summary. The generator decides nothing. */
function matchedClaim(chosen) {
  const identity = chosen.check.verdict.checks.find((k) => k.rule === "identity");
  const found = /^The listing claims (part number|model) ([^\s,]+)/.exec(identity?.summary ?? "");
  if (!found) return undefined;
  return { kind: found[1], value: found[2], summary: bare(identity.summary.split(" A listing's claim")[0]) };
}

function getPartTask(chosen, partName, part) {
  const name = chosen.label ?? chosen.id;
  const claim = matchedClaim(chosen);
  const manualPart = `The manual's part for this position is ${partName}.`;
  if (!claim) {
    return `Get the part: the accepted listing ${name}. ${manualPart} Check: the listing you order is ${name}.`;
  }
  const seller = "This is the seller's statement, not a measurement.";
  if (claim.kind === "part number") {
    return `Get the part: the accepted listing ${name}. The rules accepted it because it claims part number ${claim.value}, which the manual lists. ${seller} Check: the part or its packaging shows ${claim.value}.`;
  }
  const number = part ? ` It does not claim part number ${part.part_number}, so do not look for that number on the packaging.` : "";
  return `Get the part: the accepted listing ${name}. The rules accepted it because it claims model ${claim.value}. ${seller}${number} ${manualPart} Check: the listing you order is ${name} and it names model ${claim.value}.`;
}

function tasks(input, chosen) {
  const part = chosen.check.part;
  const partName = part ? `${part.description} ${part.part_number}` : input.part;
  const verdict = chosen.check.verdict;
  const steps = [];
  steps.push("Unplug the device from the mains. Keep it unplugged until the reassembly step says otherwise. Check: the plug is out of the wall socket.");
  steps.push(`Check the plate on your device. It must match the variant in requirements.md: ${variantLabel(verdict)}. Check: the supply range on the plate is the one listed.`);
  steps.push(getPartTask(chosen, partName, part));
  const dims = hasDimensionData(chosen)
    ? "Dimensions: see the checks table."
    : "Dimensions: UNKNOWN. The manual's parts list gives none. Do not rely on size.";
  steps.push(`${dims} Check: you have not relied on a measurement.`);
  const procedure = input.procedure ?? [];
  if (procedure.length === 0) {
    steps.push(`Fitting steps and routing: UNKNOWN. The manual pages held for this device give no drawing or steps for the ${input.part}. Find the fitting steps in the manual before you go on, and stop if you cannot. Check: you have a manual page that shows the routing.`);
  } else {
    // One citation for the run: it is printed on the first step that has it, not on every step.
    const cited = new Set();
    for (const p of procedure) {
      let line = clean(p.text);
      if (p.citation) {
        const key = `${p.citation.manual}|${p.citation.page}|${p.citation.url}`;
        if (!cited.has(key)) {
          cited.add(key);
          line += ` Source: ${cite(p.citation)}.`;
        }
      }
      const check = p.check ? bare(p.check) : "the step is done as the manual says";
      steps.push(`${line} Check: ${check}.`);
    }
  }
  steps.push("Put every cover and part back as it was. Do not plug in yet. Check: nothing is left over.");
  steps.push("Reassembly step: everything is back and finished. Plug the device back in. This is the first time it is connected to the mains. Check: the plug is in the socket.");
  const planned = bare(input.planned_check ?? input.outcome);
  steps.push(`Try it. Planned check: ${planned}. Check: the original symptom (${clean(input.symptom)}) no longer occurs.`);
  steps.push("If anything is different from the steps above, unplug the device and stop. This repair then needs a qualified technician. Check: you did not carry on.");
  const out = [`# Tasks: repair ${input.device.make} ${input.device.model} ${input.part}`, ""];
  steps.forEach((s, i) => out.push(`- [ ] ${i + 1}. ${s}`));
  out.push("");
  return out.join("\n");
}

/** Pure. Returns the file texts, keyed by file name, and the folder name. */
export function renderRepairSpec(input) {
  const chosen = checkInput(input);
  const record = { ...chosen.check.verdict, requires_technician: chosen.check.verdict.requiresTechnician === true };
  // The check_fit input, so the gate can run the rules again instead of trusting this file.
  if (chosen.check.input !== undefined) record.input = chosen.check.input;
  // The signature check_fit made, copied as it is. This script never makes one.
  if (chosen.check.signature !== undefined) record.signature = chosen.check.signature;
  return {
    folder: folderName(input.device, input.part),
    files: {
      "verdict.json": `${JSON.stringify(record, null, 2)}\n`,
      "requirements.md": requirements(input, chosen),
      "design.md": design(input, chosen),
      "tasks.md": tasks(input, chosen),
    },
  };
}

/**
 * Writes the spec under root. verdict.json first, tasks.md last, and only if the gate allows it.
 * @returns {{ dir: string, written: string[], blocked?: string }}
 */
export function writeRepairSpec(input, root) {
  const { folder, files } = renderRepairSpec(input);
  const dir = join(root, ".kiro", "specs", folder);
  mkdirSync(dir, { recursive: true });
  const written = [];
  for (const name of ["verdict.json", "requirements.md", "design.md"]) {
    writeFileSync(join(dir, name), files[name]);
    written.push(name);
  }
  const event = { hook_event_name: "PreToolUse", cwd: root, tool_name: "fs_write", tool_input: { path: join(dir, "tasks.md") } };
  const decision = evaluate(event, (p) => readFileSync(p, "utf8"), root);
  if (!decision.allow) return { dir, written, blocked: decision.reason };
  writeFileSync(join(dir, "tasks.md"), files["tasks.md"]);
  written.push("tasks.md");
  return { dir, written };
}

function main(argv) {
  const rootAt = argv.indexOf("--root");
  const root = rootAt >= 0 ? resolve(argv[rootAt + 1] ?? ".") : process.cwd();
  const file = argv.find((a, i) => !a.startsWith("--") && (rootAt < 0 || i !== rootAt + 1));
  if (!file) {
    process.stderr.write("Give the input file: node scripts/write-repair-spec.mjs <input.json> [--root <dir>]\n");
    process.exit(1);
  }
  let result;
  try {
    result = writeRepairSpec(JSON.parse(readFileSync(file, "utf8")), root);
  } catch (err) {
    process.stderr.write(`Could not write the repair spec. ${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(1);
  }
  process.stdout.write(`Wrote ${result.written.join(", ")} in ${result.dir}\n`);
  if (result.blocked) {
    process.stderr.write(`tasks.md was not written. ${result.blocked}\n`);
    process.exit(2);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) main(process.argv.slice(2));
