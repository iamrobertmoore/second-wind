import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

/** `skipped` holds the reason when the case file says this task did not apply to the unit. */
export type Step = { done: boolean; text: string; skipped?: string };

/** Marks the tasks the case file records as not applying (by 1-based task number) as skipped, with the reason. */
export function applySkipped(steps: Step[], skipped: { task: number; reason: string }[] = []): Step[] {
  return steps.map((step, i) => {
    const hit = skipped.find((s) => s.task === i + 1);
    return hit ? { ...step, skipped: hit.reason } : step;
  });
}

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

export type StepParts = {
  /** The step's own number, when the line starts with one. */
  n?: number;
  body: string;
  citation?: { manual: string; page: string; url: string };
  /** The "Check:" sentence, without the word Check. */
  check?: string;
};

/**
 * Splits a repair step such as
 * "5. Manual step 1 of 8: Pull ... Source: <manual>, page 3, <url>. Check: the step is done."
 * into its number, body, citation and check. Text that does not match stays in the body.
 */
export function splitStep(text: string): StepParts {
  let rest = text.trim();
  const out: StepParts = { body: rest };
  const num = /^(\d+)\.\s+([\s\S]*)$/.exec(rest);
  if (num?.[1] !== undefined && num[2] !== undefined) {
    out.n = Number(num[1]);
    rest = num[2];
  }
  const checkAt = rest.lastIndexOf(" Check: ");
  if (checkAt >= 0) {
    out.check = rest.slice(checkAt + " Check: ".length).trim();
    rest = rest.slice(0, checkAt);
  } else if (rest.startsWith("Check: ")) {
    out.check = rest.slice("Check: ".length).trim();
    rest = "";
  }
  const source = /\s*Source: (.+?), page (\w+), (https?:\/\/\S+?)\.?$/.exec(rest);
  if (source?.[1] !== undefined && source[2] !== undefined && source[3] !== undefined) {
    out.citation = { manual: source[1], page: source[2], url: source[3] };
    rest = rest.slice(0, source.index);
  }
  out.body = rest.trim();
  return out;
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
