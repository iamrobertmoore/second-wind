import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

export type Step = { done: boolean; text: string };

/** Reads `- [x] text` and `- [ ] text` lines at the top level of a tasks.md. */
export function parseSteps(markdown: string): Step[] {
  const steps: Step[] = [];
  for (const line of markdown.split("\n")) {
    const m = /^- \[( |x|X)\] (.+)$/.exec(line);
    if (m?.[1] !== undefined && m[2] !== undefined) {
      steps.push({ done: m[1] !== " ", text: m[2].trim() });
    }
  }
  return steps;
}

export function slug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** The repository root, found by walking up from the app until the specs folder appears. */
export function repoRoot(start: string = process.cwd()): string {
  let dir = start;
  for (let i = 0; i < 5; i++) {
    if (existsSync(path.join(dir, ".kiro", "specs"))) return dir;
    dir = path.dirname(dir);
  }
  return start;
}

/** Steps of `repair-<make>-<model>-*`, or undefined when no repair spec exists. Build time only. */
export function findRepairSteps(
  make: string,
  model: string,
  root: string = repoRoot(),
): { spec: string; steps: Step[] } | undefined {
  const specs = path.join(root, ".kiro", "specs");
  if (!existsSync(specs)) return undefined;
  const prefix = `repair-${slug(make)}-${slug(model)}-`;
  const spec = readdirSync(specs).find((n) => n.startsWith(prefix));
  if (spec === undefined) return undefined;
  const tasks = path.join(specs, spec, "tasks.md");
  if (!existsSync(tasks)) return undefined;
  return { spec, steps: parseSteps(readFileSync(tasks, "utf8")) };
}
