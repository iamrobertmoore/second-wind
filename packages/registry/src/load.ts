// Node only: reads the registry folders and validates every file.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Device, RepairCase } from "./types.js";
import { validateCase, validateDevice } from "./validate.js";

/** Package root, found from this file in both src/ and dist/src/. */
function packageRoot(): string {
  const here = fileURLToPath(new URL(".", import.meta.url));
  return here.includes(join("dist", "src")) ? join(here, "..", "..") : join(here, "..");
}

export const devicesDir = join(packageRoot(), "devices");
export const casesDir = join(packageRoot(), "cases");

function loadFolder<T>(dir: string, validate: (data: unknown, source: string) => T): Map<string, T> {
  const out = new Map<string, T>();
  const files = readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort();
  for (const file of files) {
    const source = join(dir, file);
    let data: unknown;
    try {
      data = JSON.parse(readFileSync(source, "utf8"));
    } catch (err) {
      throw new Error(`${source} is not valid JSON: ${(err as Error).message}`, { cause: err });
    }
    out.set(file.replace(/\.json$/, ""), validate(data, source));
  }
  return out;
}

/** Every device file, keyed by file name without .json. Throws on the first invalid file. */
export function loadDevices(dir: string = devicesDir): Map<string, Device> {
  return loadFolder(dir, validateDevice);
}

/** Every case file, keyed by file name without .json. Throws on the first invalid file. */
export function loadCases(dir: string = casesDir): Map<string, RepairCase> {
  return loadFolder(dir, validateCase);
}
