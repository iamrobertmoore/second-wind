// Turns the repair spec's lines into drawn panels: one drawing teaches one move.
import type { Step, StepParts } from "./spec-steps";
import { splitStep } from "./spec-steps";

export type DrawingKey =
  | "unplug"
  | "variant"
  | "part"
  | "dimensions"
  | "lift"
  | "turn"
  | "rim"
  | "loop"
  | "lower"
  | "release"
  | "plug"
  | "try";
export type MoveKey = DrawingKey | "other";

export type StepLine = { n?: number; body: string; check?: string; done: boolean; skipped?: string };

export type StepGroup = {
  /** The panel number: the order of the groups, from 1. */
  n: number;
  move: MoveKey;
  title: string;
  /** Set for every move the grouping knows. Only an unknown line has no drawing. */
  drawing?: DrawingKey;
  /** A step that asks the owner to check something, not to do something: the plate, the part, the size. */
  pureCheck: boolean;
  /** The new part in the drawing is the belt. */
  belt: boolean;
  done: boolean;
  lines: StepLine[];
};

export type StepGroups = {
  groups: StepGroup[];
  /** The one citation for the manual's run of steps, taken from the first line that has one. */
  run?: NonNullable<StepParts["citation"]>;
};

const TITLES: Record<MoveKey, string> = {
  unplug: "Unplug it at the wall",
  variant: "Check your plate",
  part: "Get the belt",
  dimensions: "Check the size",
  lift: "Lift the platter off",
  turn: "Turn the platter upside down",
  rim: "Put the belt round the inner rim",
  loop: "Pull a loop through the hole",
  lower: "Lower the platter onto the spindle",
  release: "Release the belt onto the pulley",
  plug: "Put it back and plug in",
  try: "Try it: swing the arm in",
  other: "Another step",
};

const MANUAL_MOVES: Record<number, MoveKey> = {
  1: "lift",
  2: "turn",
  3: "rim",
  4: "loop",
  5: "loop",
  6: "lower",
  7: "release",
  8: "plug",
};

/** Which move a step line belongs to. */
export function classify(body: string): MoveKey {
  const manual = /manual step (\d+) of \d+/i.exec(body);
  if (manual?.[1] !== undefined) return MANUAL_MOVES[Number(manual[1])] ?? "other";
  if (/^unplug\b/i.test(body)) return "unplug";
  if (/^check the plate\b/i.test(body)) return "variant";
  if (/^get the part\b/i.test(body)) return "part";
  if (/^dimensions?\b/i.test(body)) return "dimensions";
  if (/^lift the platter\b/i.test(body)) return "lift";
  if (/^(put every|reassembly)/i.test(body)) return "plug";
  if (/^(try it|if anything)/i.test(body)) return "try";
  return "other";
}

const PURE_CHECKS: ReadonlySet<MoveKey> = new Set<MoveKey>(["variant", "part", "dimensions"]);
const BELT_MOVES: ReadonlySet<MoveKey> = new Set<MoveKey>(["part", "rim", "loop", "release"]);

export function groupSteps(steps: Step[]): StepGroups {
  const groups: StepGroup[] = [];
  let run: StepGroups["run"];
  for (const step of steps) {
    const parts = splitStep(step.text);
    if (run === undefined && parts.citation !== undefined) run = parts.citation;
    const move = classify(parts.body);
    const line: StepLine = { body: parts.body, done: step.done };
    if (step.skipped !== undefined) line.skipped = step.skipped;
    // A task that did not apply to this unit counts as finished, so its panel is not left open.
    const finished = step.done || step.skipped !== undefined;
    if (parts.n !== undefined) line.n = parts.n;
    if (parts.check !== undefined) line.check = parts.check;
    const last = groups[groups.length - 1];
    if (last !== undefined && last.move === move && move !== "other") {
      last.lines.push(line);
      last.done = last.done && finished;
      continue;
    }
    const group: StepGroup = {
      n: groups.length + 1,
      move,
      title: TITLES[move],
      pureCheck: PURE_CHECKS.has(move),
      belt: BELT_MOVES.has(move),
      done: finished,
      lines: [line],
    };
    if (move !== "other") group.drawing = move;
    groups.push(group);
  }
  return run === undefined ? { groups } : { groups, run };
}
