import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import fc from "fast-check";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { canonicalJson, keyId, loadKey, loadOrCreateKey, sign, verify } from "../src/signing.js";
import type { SignedPayload } from "../src/signing.js";
import { connect } from "./helpers.js";

let dir: string;
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "signing-"));
});
afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

const key = Buffer.from("a".repeat(32));
const payload: SignedPayload = {
  input: { make: "Pioneer", candidate: { part: "belt", models: ["PL-225"] } },
  verdict: "fits",
  checks: [
    { rule: "voltage", result: "skipped", summary: "mechanical part" },
    { rule: "identity", result: "fits", summary: "model claimed" },
  ],
};

describe("canonical JSON", () => {
  it("sorts keys at every depth, leaves out no whitespace and drops undefined properties", () => {
    expect(canonicalJson({ b: 1, a: { d: [2, { z: 1, y: undefined }], c: "x y" } })).toBe(
      '{"a":{"c":"x y","d":[2,{"z":1}]},"b":1}',
    );
  });

  it("is the same whatever order the keys were written in", () => {
    fc.assert(
      fc.property(fc.dictionary(fc.string(), fc.integer()), (object) => {
        const reversed = Object.fromEntries(Object.entries(object).reverse());
        expect(canonicalJson(reversed)).toBe(canonicalJson(object));
      }),
    );
  });
});

describe("signing", () => {
  it("accepts a result that was signed and then verified", () => {
    const signature = sign(key, payload);
    expect(signature.alg).toBe("HMAC-SHA256");
    expect(signature.keyId).toBe(keyId(key));
    expect(verify(key, payload, signature)).toEqual({ ok: true });
  });

  it("accepts the payload after it has been saved to JSON and read back", () => {
    const signature = sign(key, payload);
    const again = JSON.parse(JSON.stringify(payload)) as SignedPayload;
    expect(verify(key, again, signature)).toEqual({ ok: true });
  });

  it("rejects a missing, malformed or foreign signature", () => {
    const signature = sign(key, payload);
    expect(verify(key, payload, undefined)).toEqual({ ok: false, reason: "missing" });
    expect(verify(key, payload, "text")).toEqual({ ok: false, reason: "malformed" });
    expect(verify(key, payload, { ...signature, alg: "none" })).toEqual({ ok: false, reason: "malformed" });
    expect(verify(key, payload, { ...signature, keyId: "00000000" })).toEqual({ ok: false, reason: "unknown_key" });
    expect(verify(key, payload, { ...signature, value: signature.value.slice(1) })).toEqual({ ok: false, reason: "mismatch" });
  });

  it("rejects a signature made with a different key", () => {
    const other = Buffer.from("b".repeat(32));
    expect(verify(key, payload, sign(other, payload)).ok).toBe(false);
  });

  const text = fc.string({ maxLength: 12 });
  const arbitraryPayload = fc.record({
    input: fc.dictionary(text, fc.oneof(text, fc.integer(), fc.boolean()), { maxKeys: 4 }),
    verdict: text,
    checks: fc.array(fc.record({ rule: text, result: text, summary: text }), { minLength: 1, maxLength: 4 }),
  });
  const field = fc.constantFrom("input", "verdict", "check");

  it("fails verification when any field of the signed payload is changed", () => {
    fc.assert(
      fc.property(arbitraryPayload, field, fc.nat(), text, (original, which, n, extra) => {
        const signature = sign(key, original);
        const changed = structuredClone(original);
        if (which === "input") changed.input = { ...changed.input, [`added-${extra}`]: n };
        else if (which === "verdict") changed.verdict = `${original.verdict}-${extra}`;
        else {
          const at = n % changed.checks.length;
          changed.checks[at] = { ...changed.checks[at]!, summary: `${changed.checks[at]!.summary}${extra}!` };
        }
        expect(verify(key, changed, signature).ok).toBe(false);
      }),
    );
  });

  it("fails verification when a check is added or removed", () => {
    fc.assert(
      fc.property(arbitraryPayload, (original) => {
        const signature = sign(key, original);
        const longer = { ...original, checks: [...original.checks, { rule: "x", result: "fits", summary: "" }] };
        const shorter = { ...original, checks: original.checks.slice(1) };
        expect(verify(key, longer, signature).ok).toBe(false);
        expect(verify(key, shorter, signature).ok).toBe(false);
      }),
    );
  });
});

describe("key file", () => {
  it("is created with 32 bytes, mode 0600, in a directory of mode 0700, and then reused", () => {
    const path = join(dir, "new", "verdict.key");
    expect(loadKey(path)).toBeUndefined();
    const made = loadOrCreateKey(path);
    expect(made.length).toBe(32);
    expect(statSync(path).mode & 0o777).toBe(0o600);
    expect(statSync(join(dir, "new")).mode & 0o777).toBe(0o700);
    expect(loadOrCreateKey(path).equals(made)).toBe(true);
    expect(loadKey(path)?.equals(made)).toBe(true);
  });

  it("never overwrites an existing key", () => {
    const path = join(dir, "existing.key");
    writeFileSync(path, "my own key");
    loadOrCreateKey(path);
    expect(readFileSync(path, "utf8")).toBe("my own key");
  });

  it("names the key by 8 hex characters and does not reveal it", () => {
    expect(keyId(key)).toMatch(/^[0-9a-f]{8}$/);
    expect(keyId(key)).not.toContain(key.toString("hex").slice(0, 8));
  });
});

describe("check_fit signs", () => {
  it("adds a signature that verifies, and leaves the rest of the result as it is", async () => {
    const s = await connect();
    const args = { make: "Pioneer", model: "PL-225", type_code: "WB", candidate: { part: "belt", models: ["PL-225"] } };
    const r = await s.call("check_fit", args);
    await s.close();
    expect(r.data["status"]).toBe("checked");
    const { signature, ...rest } = r.data;
    expect(Object.keys(signature).sort()).toEqual(["alg", "keyId", "value"]);
    const stored = loadKey()!;
    expect(
      verify(stored, { input: rest["input"], verdict: rest["verdict"].verdict, checks: rest["verdict"].checks }, signature),
    ).toEqual({ ok: true });
    expect(JSON.parse(r.text)).toEqual(r.data);
    expect(r.text).not.toContain(stored.toString("hex"));
  });

  it("does not sign a tool error or a device that is not in the registry", async () => {
    const s = await connect();
    const missing = await s.call("check_fit", { make: "Nobody", model: "X1", type_code: "WB", candidate: { part: "belt" } });
    const bad = await s.call("check_fit", { make: "Pioneer", model: "PL-225", candidate: {} });
    await s.close();
    expect(missing.data["signature"]).toBeUndefined();
    expect(bad.isError).toBe(true);
  });
});
