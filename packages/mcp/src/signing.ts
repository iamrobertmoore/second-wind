// Signs and verifies check_fit results. Node only: it reads a key file and uses node:crypto.
// The MCP server signs. The repair gate verifies. Both import this module.

import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

export type Signature = { alg: "HMAC-SHA256"; keyId: string; value: string };
export type SignedPayload = { input: unknown; verdict: unknown; checks: unknown };

export type VerifyResult =
  | { ok: true }
  | { ok: false; reason: "missing" | "malformed" | "unknown_key" | "mismatch" };

const ALG = "HMAC-SHA256";

/** JSON with keys sorted at every depth and no whitespace. Properties that are undefined are left out. */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map((item) => (item === undefined ? "null" : canonicalJson(item))).join(",")}]`;
  }
  if (value !== null && typeof value === "object") {
    const object = value as Record<string, unknown>;
    const parts = Object.keys(object)
      .filter((key) => object[key] !== undefined)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonicalJson(object[key])}`);
    return `{${parts.join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

/** Where the key lives: SECOND_WIND_KEY_FILE, else ~/.second-wind/verdict.key. */
export function keyFilePath(env: NodeJS.ProcessEnv = process.env): string {
  const set = env["SECOND_WIND_KEY_FILE"];
  return set !== undefined && set !== "" ? set : join(homedir(), ".second-wind", "verdict.key");
}

/** The first 8 hex characters of the SHA-256 of the key. It names the key without revealing it. */
export function keyId(key: Buffer): string {
  return createHash("sha256").update(key).digest("hex").slice(0, 8);
}

function readKey(path: string): Buffer {
  const key = readFileSync(path);
  if (key.length === 0) throw new Error(`The key file ${path} is empty.`);
  return key;
}

/** Reads the key, and creates it (32 random bytes, mode 0600, directory 0700) when it is missing. */
export function loadOrCreateKey(path: string = keyFilePath()): Buffer {
  if (existsSync(path)) return readKey(path);
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  try {
    writeFileSync(path, randomBytes(32), { flag: "wx", mode: 0o600 });
    chmodSync(path, 0o600);
  } catch (error) {
    // Another process created it first. Use theirs; never overwrite.
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
  }
  return readKey(path);
}

/** Reads the key without creating it. Returns undefined when there is no key file. */
export function loadKey(path: string = keyFilePath()): Buffer | undefined {
  return existsSync(path) ? readKey(path) : undefined;
}

function hmac(key: Buffer, payload: SignedPayload): string {
  const body = canonicalJson({ input: payload.input, verdict: payload.verdict, checks: payload.checks });
  return createHmac("sha256", key).update(body).digest("hex");
}

export function sign(key: Buffer, payload: SignedPayload): Signature {
  return { alg: ALG, keyId: keyId(key), value: hmac(key, payload) };
}

export function verify(key: Buffer, payload: SignedPayload, signature: unknown): VerifyResult {
  if (signature === undefined || signature === null) return { ok: false, reason: "missing" };
  if (typeof signature !== "object") return { ok: false, reason: "malformed" };
  const { alg, keyId: id, value } = signature as Record<string, unknown>;
  if (alg !== ALG || typeof id !== "string" || typeof value !== "string") return { ok: false, reason: "malformed" };
  if (id !== keyId(key)) return { ok: false, reason: "unknown_key" };
  const expected = Buffer.from(hmac(key, payload));
  const given = Buffer.from(value);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return { ok: false, reason: "mismatch" };
  return { ok: true };
}
