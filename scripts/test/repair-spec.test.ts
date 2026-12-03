import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCases } from "@second-wind/registry/load";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { connect } from "../../packages/mcp/test/helpers.js";
// @ts-expect-error the generator is plain JavaScript
import { renderRepairSpec, writeRepairSpec } from "../write-repair-spec.mjs";

const script = join(dirname(fileURLToPath(import.meta.url)), "..", "write-repair-spec.mjs");
const pl225 = loadCases().get("case-pioneer-pl-225-unit-1");
if (!pl225) throw new Error("The PL-225 case file is missing from the registry.");

/** The plate fields of the case file, in the shape the check_fit tool takes. */
function plateFromCase() {
  const printed = pl225!.plate.printed as Record<string, string>;
  const volts = /(\d+)\s*-\s*(\d+)\s*V/.exec(printed["supply"] ?? "");
  const hertz = /(\d+)\s*,\s*(\d+)\s*Hz/.exec(printed["frequency"] ?? "");
  if (!volts || !hertz) throw new Error("The case plate fields could not be read.");
  return {
    supply_volts: { min: Number(volts[1]), max: Number(volts[2]) },
    frequency_hz: { min: Number(hertz[1]), max: Number(hertz[2]) },
    // The case file says BEAB marks the United Kingdom market (variant_inference step 2).
    approval_marks: [{ mark: "BEAB", market: "United Kingdom" }],
  };
}

type Server = Awaited<ReturnType<typeof connect>>;

/** An observable check for each of the manual's eight steps. They are authored, not manual facts. */
const PL225_CHECKS = [
  "the dust cover is off and set aside",
  "the underside faces up and you can see the rim the belt runs on",
  "the belt sits in the groove all the way round",
  "your thumb is through the hole with a loop of belt on it",
  "the loop is on your finger",
  "the platter sits flat on the spindle and the loop is still on your finger",
  "the belt runs flat on the pulley, with no twist, and the platter spins freely by hand",
  "the mat lies flat on the platter",
];
const LIFT_STEP = {
  text: "Lift the platter straight up off the spindle. The manual's next step assumes it is off.",
  check: "the spindle is bare and the platter is in your hands",
};
let server: Server;
let input: Record<string, unknown> & { candidates: { id: string; check: Record<string, unknown> }[] };

async function buildInput(chosen: string) {
  const plate = plateFromCase();
  const candidates = [];
  for (const part of pl225!.candidate_parts as { id: string; claims: { models: string[]; part_numbers: string[] } }[]) {
    const reply = await server.call("check_fit", {
      make: "Pioneer",
      model: "PL-225",
      plate,
      candidate: { part: "belt", models: part.claims.models, part_numbers: part.claims.part_numbers },
    });
    candidates.push({ id: part.id, label: part.id, claims: part.claims, check: reply.data });
  }
  // The fitting steps come from the manual, through the server, not from the test.
  const manual = await server.call("cite_manual", { make: "Pioneer", model: "PL-225", topic: "belt" });
  const found = (manual.data["procedures"] ?? []) as {
    steps: { number: number; text: string }[];
    citation: Record<string, unknown>;
  }[];
  const procedure = found.flatMap((p) =>
    p.steps.flatMap((s) => {
      const manualStep = {
        text: `Manual step ${s.number} of ${p.steps.length}: ${s.text}`,
        citation: p.citation,
        check: PL225_CHECKS[s.number - 1],
      };
      // The manual's next step assumes the platter is off the spindle, so the repair says so once.
      return s.number === 1 ? [manualStep, LIFT_STEP] : [manualStep];
    }),
  );
  return {
    device: pl225!.device,
    part: "belt",
    symptom: pl225!.observed.symptom,
    outcome: pl225!.outcome!,
    planned_check: pl225!.planned_check,
    plate: { photo: pl225!.plate.photo, printed: pl225!.plate.printed },
    chosen,
    candidates,
    procedure,
  };
}

beforeAll(async () => {
  server = await connect();
  input = (await buildInput("belt-A")) as typeof input;
});
afterAll(async () => {
  await server.close();
});

const find = (id: string) => input.candidates.find((c) => c.id === id)!;

describe("repair spec for the Pioneer PL-225 belt, from real registry data", () => {
  it("names the folder repair-pioneer-pl-225-belt", () => {
    expect(renderRepairSpec(input).folder).toBe("repair-pioneer-pl-225-belt");
  });

  it("shows type WB, inferred from the plate in two steps", () => {
    const { files } = renderRepairSpec(input);
    const text = files["requirements.md"] as string;
    expect(text).toContain("type WB, inferred from the plate");
    expect(text).toContain("  1. ");
    expect(text).toContain("  2. ");
    expect(text).not.toContain("  3. ");
    expect(text).toContain("RD");
    expect(text).toContain("WEM");
    expect(text).toContain("ARP1722, page 2");
    expect(text).toContain(pl225!.plate.photo);
    expect(text).toContain("outside the manual");
  });

  it("names the manual's belt PEB1060", () => {
    const { files } = renderRepairSpec(input);
    expect(files["requirements.md"]).toContain("PEB1060");
    expect(files["design.md"]).toContain("PEB1060");
    expect(files["tasks.md"]).toContain("PEB1060");
  });

  it("rejects the generic belt by the identity rule, with the ARP1552 citation", () => {
    const text = renderRepairSpec(input).files["requirements.md"] as string;
    const start = text.indexOf("belt-C");
    expect(start).toBeGreaterThan(-1);
    const section = text.slice(start);
    expect(section).toContain("Rejected");
    expect(section).toContain("`does_not_fit`");
    expect(section).toContain("Rule `identity`: `does_not_fit`");
    expect(section).toContain("ARP1552, page 6");
  });

  it("accepts the belt that claims the PL-225, and says the claim is the seller's", () => {
    const text = renderRepairSpec(input).files["requirements.md"] as string;
    const section = text.slice(text.indexOf("belt-A"), text.indexOf("belt-B"));
    expect(section).toContain("Accepted");
    expect(section).toContain("Rule `identity`: `fits`");
    expect(section).toContain("seller's statement");
  });

  it("puts safety first and makes the unplug step the first task", () => {
    const { files } = renderRepairSpec(input);
    const text = files["requirements.md"] as string;
    expect(text.indexOf("## Safety")).toBeLessThan(text.indexOf("## The variant"));
    expect(text.indexOf("## The variant")).toBeLessThan(text.indexOf("## Candidate parts"));
    expect(text.indexOf("## Candidate parts")).toBeLessThan(text.indexOf("## Outcome"));
    expect(text).toContain("keep it unplugged until the reassembly step says otherwise");
    expect(text).toContain("The original symptom no longer occurs.");
    const first = (files["tasks.md"] as string).split("\n").find((l) => l.startsWith("- [ ] 1."));
    expect(first).toMatch(/^- \[ \] 1\. Unplug the device from the mains\./);
  });

  it("ends the tasks with a check that the device works", () => {
    const lines = (renderRepairSpec(input).files["tasks.md"] as string).split("\n").filter((l) => l.startsWith("- [ ]"));
    expect(lines.some((l) => l.includes("no longer occurs"))).toBe(true);
    expect(lines.every((l, i) => l.startsWith(`- [ ] ${i + 1}. `))).toBe(true);
  });

  it("marks belt dimensions UNKNOWN and prints no measurement, and keeps routing UNKNOWN only without a procedure", () => {
    const tasks = renderRepairSpec(input).files["tasks.md"] as string;
    expect(tasks).toContain("Dimensions: UNKNOWN");
    expect(tasks).not.toContain("Routing beyond");
    expect(tasks).not.toContain("Fitting steps and routing: UNKNOWN");
    expect(tasks).not.toMatch(/\d\s*mm/);
    const bare = renderRepairSpec({ ...input, procedure: [] }).files["tasks.md"] as string;
    expect(bare).toContain("Fitting steps and routing: UNKNOWN");
  });

  it("names the accepted candidate and the claim that matched, and does not ask for PEB1060 on the packaging", () => {
    const tasks = renderRepairSpec(input).files["tasks.md"] as string;
    const get = tasks.split("\n").find((l) => l.includes("Get the part:"))!;
    expect(get).toContain("belt-A");
    expect(get).toContain("claims model PL-225");
    expect(get).toContain("seller's statement");
    expect(get).toContain("do not look for that number on the packaging");
    expect(get).not.toMatch(/packaging shows PEB1060/);
    const byNumber = renderRepairSpec({ ...input, chosen: "belt-B" }).files["tasks.md"] as string;
    expect(byNumber).toContain("belt-B");
    expect(byNumber).toContain("claims part number PEB1060");
    expect(byNumber).toContain("packaging shows PEB1060");
  });

  it("uses the manual's eight steps for attaching the platter belt, citing page 3 once for the run", () => {
    const tasks = renderRepairSpec(input).files["tasks.md"] as string;
    const fitting = tasks.split("\n").filter((l) => l.includes("Manual step "));
    expect(fitting).toHaveLength(8);
    fitting.forEach((l, i) => {
      expect(l).toContain(`Manual step ${i + 1} of 8: `);
    });
    const source = "PL-225 operating instructions, page 3, https://www.manualslib.com/manual/1861664/Pioneer-Pl-225.html?page=3";
    expect(tasks.split(source)).toHaveLength(2);
    expect(fitting[0]).toContain(source);
    const checks = fitting.map((l) => l.slice(l.lastIndexOf(" Check: ")));
    expect(new Set(checks).size).toBe(8);
    expect(tasks).not.toContain("the step is done as the manual says");
    expect(fitting[0]).toContain("Pull dust cover up and off of rear hinges.");
    expect(fitting[3]).toContain("Slip belt over thumb and pull out, inserting thumb in hole.");
    expect(fitting[6]).toContain("flat on the pulley, not twisted");
    expect(fitting[7]).toContain("Place platter mat on platter.");
    expect(tasks).not.toContain("Hook belt over pulley");
  });

  it("ends the repair with the check the case file records, and claims no speed", () => {
    const { files } = renderRepairSpec(input);
    const tasks = files["tasks.md"] as string;
    const last = tasks.split("\n").filter((l) => l.startsWith("- [ ]")).find((l) => l.includes("Try it."))!;
    expect(last).toContain("the platter turns when the tonearm is swung in");
    expect(files["requirements.md"]).toContain("Planned check: the platter turns when the tonearm is swung in");
    for (const text of Object.values(files) as string[]) expect(text).not.toMatch(/rpm|right speed|strobe/i);
    for (const text of Object.values(files) as string[]) expect(text).not.toMatch(/record plays/i);
  });

  it("matches the committed repair spec for the PL-225 belt", () => {
    const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", ".kiro", "specs", "repair-pioneer-pl-225-belt");
    const { files } = renderRepairSpec(input);
    // UPDATE_REPAIR_SPEC=1 rewrites the committed files from the generator (ticks are then added by hand).
    if (process.env["UPDATE_REPAIR_SPEC"] === "1") {
      for (const name of Object.keys(files)) writeFileSync(join(dir, name), files[name] as string);
    }
    for (const name of Object.keys(files)) {
      // The owner ticks tasks as they finish them, so a tick is not a difference from the generated spec.
      let committed = readFileSync(join(dir, name), "utf8").replace(/^- \[x\] /gm, "- [ ] ");
      // check_fit signs the verdict with a per-machine key, so the signature differs between machines. Compare without it.
      let generated = files[name] as string;
      if (name === "verdict.json") {
        const strip = (text: string) => {
          const record = JSON.parse(text) as Record<string, unknown>;
          delete record["signature"];
          return `${JSON.stringify(record, null, 2)}\n`;
        };
        committed = strip(committed);
        generated = strip(generated);
      }
      expect(committed, name).toBe(generated);
    }
  });

  it("records the verdict unchanged", () => {
    const record = JSON.parse(renderRepairSpec(input).files["verdict.json"] as string);
    const original = find("belt-A").check["verdict"] as Record<string, unknown>;
    expect(record.verdict).toBe("fits");
    expect(record.checks).toEqual(original["checks"]);
    expect(record.requires_technician).toBe(false);
  });

  it("copies a signature in the check_fit data into verdict.json unchanged", () => {
    const signature = { alg: "HMAC-SHA256", keyId: "abcd1234", value: "f".repeat(64) };
    const copy = structuredClone(input);
    const chosen = copy.candidates.find((c: { id: string }) => c.id === copy.chosen)!;
    (chosen.check as Record<string, unknown>)["signature"] = signature;
    const record = JSON.parse(renderRepairSpec(copy).files["verdict.json"] as string);
    expect(record.signature).toEqual(signature);
    delete (chosen.check as Record<string, unknown>)["signature"];
    expect(JSON.parse(renderRepairSpec(copy).files["verdict.json"] as string)).not.toHaveProperty("signature");
  });

  it("contains no em dash and no marketplace or seller name", () => {
    const { files } = renderRepairSpec(input);
    for (const text of Object.values(files) as string[]) {
      expect(text).not.toContain("\u2014");
      expect(text).not.toMatch(/ebay|amazon|etsy|gumtree|aliexpress|marketplace|seller listing/i);
    }
  });

  it("changes an em dash in registry text to a comma", () => {
    const copy = structuredClone(input);
    const k = (copy.candidates[0]!.check["verdict"] as { checks: { summary: string }[] }).checks[0]!;
    k.summary = "one \u2014 two";
    const text = renderRepairSpec(copy).files["requirements.md"] as string;
    expect(text).not.toContain("\u2014");
    expect(text).toContain("one, two");
  });
});

describe("the generator and the repair gate", () => {
  let root: string;
  beforeAll(() => {
    root = mkdtempSync(join(tmpdir(), "repair-spec-"));
  });
  afterAll(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it("writes all four files for a fits verdict", () => {
    const result = writeRepairSpec(input, join(root, "fits"));
    expect(result.blocked).toBeUndefined();
    for (const name of ["verdict.json", "requirements.md", "design.md", "tasks.md"]) {
      expect(existsSync(join(result.dir, name))).toBe(true);
    }
  });

  it("writes requirements and design but no tasks.md for a does_not_fit verdict", () => {
    const result = writeRepairSpec({ ...input, chosen: "belt-C" }, join(root, "rejected"));
    expect(result.blocked).toContain("does not fit");
    expect(existsSync(join(result.dir, "requirements.md"))).toBe(true);
    expect(existsSync(join(result.dir, "tasks.md"))).toBe(false);
  });

  it("writes no tasks.md for an unknown verdict, and says how to get the evidence", async () => {
    const unknown = await server.call("check_fit", {
      make: "Pioneer",
      model: "PL-225",
      plate: { supply_volts: { min: 220, max: 240 } },
      candidate: { part: "belt", models: ["PL-225"] },
    });
    expect(unknown.data["verdict"].verdict).toBe("unknown");
    const copy = { ...input, candidates: [{ id: "belt-U", label: "belt-U", claims: { models: ["PL-225"] }, check: unknown.data }], chosen: "belt-U" };
    const result = writeRepairSpec(copy, join(root, "unknown"));
    expect(result.blocked).toContain("Photograph the rating plate");
    expect(existsSync(join(result.dir, "tasks.md"))).toBe(false);
  });

  it("exits 2 on the command line when the gate blocks, and 0 when it allows", () => {
    const file = join(root, "input.json");
    writeFileSync(file, JSON.stringify({ ...input, chosen: "belt-C" }));
    const blocked = spawnSync(process.execPath, [script, file, "--root", join(root, "cli-blocked")], { encoding: "utf8" });
    expect(blocked.status).toBe(2);
    expect(blocked.stderr).toContain("tasks.md was not written");
    writeFileSync(file, JSON.stringify(input));
    const allowed = spawnSync(process.execPath, [script, file, "--root", join(root, "cli-ok")], { encoding: "utf8" });
    expect(allowed.status).toBe(0);
    expect(readFileSync(join(root, "cli-ok", ".kiro", "specs", "repair-pioneer-pl-225-belt", "tasks.md"), "utf8")).toContain("PEB1060");
  });

  it("uses the working directory as root when --root is not given", () => {
    const file = join(root, "input-default.json");
    writeFileSync(file, JSON.stringify(input));
    const cwd = join(root, "cwd");
    mkdirSync(cwd, { recursive: true });
    const run = spawnSync(process.execPath, [script, file], { encoding: "utf8", cwd });
    expect(run.status).toBe(0);
    expect(existsSync(join(cwd, ".kiro", "specs", "repair-pioneer-pl-225-belt", "tasks.md"))).toBe(true);
  });
});
