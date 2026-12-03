import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import { loadDevices } from "@second-wind/registry/load";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Catalogue } from "../../packages/mcp/src/catalogue.js";
import { loadOrCreateKey, sign } from "../../packages/mcp/src/signing.js";
import { checkFit } from "../../packages/mcp/src/tools/check-fit.js";
// @ts-expect-error the gate script is plain JavaScript
import { evaluate } from "../repair-gate.mjs";

const script = join(dirname(fileURLToPath(import.meta.url)), "..", "repair-gate.mjs");
const committed = join(dirname(fileURLToPath(import.meta.url)), "..", "..", ".kiro", "specs", "repair-pioneer-pl-225-belt", "verdict.json");

let root: string;
let keyFile: string;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "repair-gate-"));
  keyFile = join(root, "keys", "verdict.key");
  loadOrCreateKey(keyFile);
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

const folder = () => join(root, ".kiro", "specs", "repair-pioneer-pl-225-belt");
const tasksPath = () => join(folder(), "tasks.md");

function record(content: string | object | undefined): void {
  mkdirSync(folder(), { recursive: true });
  if (content === undefined) return;
  writeFileSync(join(folder(), "verdict.json"), typeof content === "string" ? content : JSON.stringify(content));
}

/** The record as check_fit would save it: signed with the test key over input, verdict and checks. */
function signed(content: Record<string, unknown>, file = keyFile): Record<string, unknown> {
  const signature = sign(loadOrCreateKey(file), {
    input: content["input"],
    verdict: content["verdict"],
    checks: content["checks"],
  });
  return { ...content, signature };
}

/** The committed record's content, signed with the test key. */
function genuine(): Record<string, unknown> {
  const rest = JSON.parse(readFileSync(committed, "utf8")) as Record<string, unknown>;
  delete rest["signature"];
  return signed(rest);
}

/** What check_fit gives for an input, in the shape the record is saved in (unsigned). */
function fresh(input: unknown): Record<string, unknown> {
  const result = checkFit(new Catalogue(loadDevices().values()), input);
  const data = result.structuredContent as { verdict: object; input: unknown };
  return { ...data.verdict, input: data.input };
}

/** The check_fit result exactly as the tool returns it, signed with the test key: verdict nested. */
function nested(input?: unknown): Record<string, unknown> {
  const flat = genuine() as { input: unknown; verdict: string; checks: unknown; variant: unknown; requiresTechnician: boolean };
  return {
    status: "ok",
    verdict: { verdict: flat.verdict, checks: flat.checks, variant: flat.variant, requiresTechnician: flat.requiresTechnician },
    input: input ?? flat.input,
    signature: flat["signature" as keyof typeof flat],
  };
}

function run(stdin: string, keyPath = keyFile) {
  const result = spawnSync(process.execPath, [script], {
    input: stdin,
    encoding: "utf8",
    cwd: root,
    env: { ...process.env, SECOND_WIND_KEY_FILE: keyPath },
  });
  return { code: result.status, stderr: result.stderr, stdout: result.stdout };
}

function write(path: string, key = "path") {
  return JSON.stringify({ hook_event_name: "PreToolUse", cwd: root, tool_name: "fs_write", tool_input: { [key]: path } });
}

describe("repair gate, as a command", () => {
  it("allows a genuine signed fits record, when the rules run again still say fits", () => {
    record(genuine());
    const out = run(write(tasksPath()));
    expect(out.stderr).toBe("");
    expect(out.code).toBe(0);
  });

  it("allows a genuine check_fit result saved in its nested layout, unchanged", () => {
    record(nested());
    const out = run(write(tasksPath()));
    expect(out.stderr).toBe("");
    expect(out.code).toBe(0);
  });

  it("allows a genuine nested result that kept the structuredContent wrapper", () => {
    record({ structuredContent: nested() });
    expect(run(write(tasksPath())).code).toBe(0);
  });

  it("blocks a nested record whose input was tampered with after signing", () => {
    const original = nested() as { input: { candidate: { models: string[]; part_numbers: string[] } } };
    const input = structuredClone(original.input);
    input.candidate = { ...input.candidate, models: ["PL-225"], part_numbers: ["PEB1060"] };
    record(nested(input));
    const out = run(write(tasksPath()));
    expect(out.code).toBe(2);
    expect(out.stderr).toContain("does not match");
  });

  it("blocks a nested record with no signature", () => {
    const bare = nested();
    delete bare["signature"];
    record(bare);
    const out = run(write(tasksPath()));
    expect(out.code).toBe(2);
    expect(out.stderr).toContain("no signature");
  });

  it("blocks a fits record whose own input does not fit when the rules run again", () => {
    const real = genuine() as { input: { candidate: unknown } };
    // The generic belt C, claiming nothing, with the verdict edited to fits. Signed, so only the re-run can catch it.
    real.input.candidate = { part: "belt", models: [], part_numbers: [] };
    record(signed(real));
    const out = run(write(tasksPath()));
    expect(out.code).toBe(2);
    expect(out.stderr).toContain("say does_not_fit");
  });

  it("blocks a fits record that does not hold its input", () => {
    record(signed({ verdict: "fits", checks: [{ rule: "identity", result: "fits" }, { rule: "voltage", result: "skipped" }] }));
    const out = run(write(tasksPath()));
    expect(out.code).toBe(2);
    expect(out.stderr).toContain("cannot run the rules again");
  });

  it("blocks a fits record with no signature", () => {
    const bare = genuine();
    delete bare["signature"];
    record(bare);
    const out = run(write(tasksPath()));
    expect(out.code).toBe(2);
    expect(out.stderr).toContain("no signature");
    expect(out.stderr).toContain("Run check_fit again and save its result unchanged");
  });

  it("blocks a record whose verdict was edited after signing", () => {
    const real = genuine() as { checks: { rule: string; result: string }[] };
    real.checks[1]!.result = "does_not_fit";
    record({ ...real, verdict: "fits" });
    const out = run(write(tasksPath()));
    expect(out.code).toBe(2);
    expect(out.stderr).toContain("does not match");
  });

  it("blocks a record whose input was edited together with a matching verdict, the case the old gate missed", () => {
    const original = genuine();
    const input = structuredClone(original["input"]) as { candidate: { models: string[]; part_numbers: string[] } };
    input.candidate = { ...input.candidate, models: ["PL-225"], part_numbers: ["PEB1060"] };
    const consistent = fresh(input);
    expect(consistent["verdict"]).toBe("fits");
    // Without the signature check, this record passes: the rules agree with its own input.
    record({ ...consistent, signature: original["signature"] });
    const out = run(write(tasksPath()));
    expect(out.code).toBe(2);
    expect(out.stderr).toContain("does not match");
    expect(out.stderr).toContain("save its result unchanged");
  });

  it("blocks a record signed with a different key", () => {
    const other = join(root, "other", "verdict.key");
    const rest = genuine();
    delete rest["signature"];
    record(signed(rest, other));
    const out = run(write(tasksPath()));
    expect(out.code).toBe(2);
    expect(out.stderr).toContain("key this machine does not have");
  });

  it("blocks when this machine has no key, and does not create one", () => {
    record(genuine());
    const missing = join(root, "nokeys", "verdict.key");
    const out = run(write(tasksPath()), missing);
    expect(out.code).toBe(2);
    expect(out.stderr).toContain("no signing key");
    expect(spawnSync("ls", [join(root, "nokeys")]).status).not.toBe(0);
  });

  it("blocks the write when the recorded verdict is unknown, and says to photograph the plate", () => {
    record({ verdict: "unknown" });
    const out = run(write(tasksPath()));
    expect(out.code).not.toBe(0);
    expect(out.stderr).toContain("Photograph the rating plate");
  });

  it("blocks the write when the recorded verdict is does_not_fit", () => {
    record({ verdict: "does_not_fit" });
    const out = run(write(tasksPath()));
    expect(out.code).not.toBe(0);
    expect(out.stderr).toContain("does not fit");
  });

  it("blocks the write when there is no recorded verdict", () => {
    record(undefined);
    const out = run(write(tasksPath()));
    expect(out.code).not.toBe(0);
    expect(out.stderr).toContain("no recorded verdict");
  });

  it("blocks the write when the recorded verdict is not valid JSON", () => {
    record("{ not json");
    const out = run(write(tasksPath()));
    expect(out.code).not.toBe(0);
    expect(out.stderr).toContain("not valid JSON");
  });

  it("blocks the write when the record has no verdict", () => {
    record({ checks: [] });
    expect(run(write(tasksPath())).code).not.toBe(0);
  });

  it("blocks a fits verdict that sits beside a failing check", () => {
    record(signed({ verdict: "fits", checks: [{ rule: "voltage", result: "unknown" }] }));
    const out = run(write(tasksPath()));
    expect(out.code).not.toBe(0);
    expect(out.stderr).toContain("voltage");
  });

  it("blocks a fits verdict that needs a qualified technician", () => {
    record(signed({ verdict: "fits", requires_technician: true }));
    const out = run(write(tasksPath()));
    expect(out.code).not.toBe(0);
    expect(out.stderr).toContain("qualified technician");
  });

  it("blocks a technician-only verdict in the check_fit spelling too", () => {
    record(signed({ verdict: "fits", requiresTechnician: true }));
    const out = run(write(tasksPath()));
    expect(out.code).not.toBe(0);
    expect(out.stderr).toContain("qualified technician");
  });

  it("finds the path under file_path and filePath too", () => {
    record({ verdict: "unknown" });
    expect(run(write(tasksPath(), "file_path")).code).not.toBe(0);
    expect(run(write(tasksPath(), "filePath")).code).not.toBe(0);
  });

  it("resolves a relative path against the event's directory", () => {
    record({ verdict: "unknown" });
    expect(run(write(".kiro/specs/repair-pioneer-pl-225-belt/tasks.md")).code).not.toBe(0);
  });

  it("allows a write to a file that is not a repair task list", () => {
    record({ verdict: "unknown" });
    expect(run(write(join(folder(), "requirements.md"))).code).toBe(0);
    expect(run(write(join(root, ".kiro", "specs", "web", "tasks.md"))).code).toBe(0);
    expect(run(write(join(root, "README.md"))).code).toBe(0);
  });

  it("blocks when the event cannot be read", () => {
    const out = run("this is not json");
    expect(out.code).not.toBe(0);
    expect(out.stderr).toContain("could not read the hook event");
  });

  it("does not create or change any file", () => {
    record({ verdict: "unknown" });
    run(write(tasksPath()));
    const listing = spawnSync("ls", [folder()], { encoding: "utf8" }).stdout.trim();
    expect(listing).toBe("verdict.json");
  });
});

describe("repair gate, properties", () => {
  it("never allows a write to a repair task list unless the recorded verdict is exactly fits", () => {
    fc.assert(
      fc.property(
        fc.string().filter((value) => value !== "fits"),
        (verdict) => {
          const result = evaluate(
            { cwd: "/r", tool_input: { path: "/r/.kiro/specs/repair-a-b-c/tasks.md" } },
            () => JSON.stringify({ verdict }),
          );
          expect(result.allow).toBe(false);
        },
      ),
    );
  });

  it("allows any write that is not to a repair task list, whatever the verdicts say", () => {
    fc.assert(
      fc.property(
        fc.string().filter((value) => !value.endsWith("tasks.md")),
        (name) => {
          const result = evaluate({ cwd: "/r", tool_input: { path: `/r/${name}` } }, () => {
            throw new Error("must not read");
          });
          expect(result.allow).toBe(true);
        },
      ),
    );
  });
});
