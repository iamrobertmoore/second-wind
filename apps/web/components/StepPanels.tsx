import type { Step } from "../lib/spec-steps";
import { splitStep } from "../lib/spec-steps";
import { CitationLine } from "./Evidence";
import { BeltGlyph, LookSign, UnplugSign } from "./Marks";

const firstWords = (text: string, n: number): string => {
  const words = text.split(/\s+/).filter((w) => w !== "");
  return words.length > n ? `${words.slice(0, n).join(" ")} ...` : words.join(" ");
};

/** The repair as booklet steps: big numeral, the step, its check, and a call-out with the manual page. */
export function StepPanels({ steps }: { steps: Step[] }) {
  const parts = steps.map((s, i) => ({ ...splitStep(s.text), done: s.done, n: splitStep(s.text).n ?? i + 1 }));
  return (
    <ol className="booklet" data-steps>
      {parts.map((p, i) => {
        const prev = i > 0 ? parts[i - 1] : undefined;
        const newBelt = /\bbelt\b/i.test(p.body);
        const unplug = /\bunplug/i.test(p.body);
        const hasCallout = p.citation !== undefined || newBelt || unplug;
        return (
          <li key={i} className={p.done ? "step step-done" : "step"} data-step={p.n}>
            {prev ? (
              <div className="step-ghost" aria-hidden="true">
                Step {prev.n}: {firstWords(prev.body, 6)}
              </div>
            ) : null}
            <div className="step-card">
              <span className="numeral numeral-md" aria-hidden="true">
                {p.n}
              </span>
              {hasCallout ? (
                <div className="callout">
                  {unplug ? (
                    <p className="callout-part">
                      <UnplugSign /> Unplug from the mains
                    </p>
                  ) : null}
                  {newBelt ? (
                    <p className="callout-part">
                      <BeltGlyph size={28} /> New part: the belt
                    </p>
                  ) : null}
                  {p.citation ? (
                    <p>
                      <CitationLine c={p.citation} />
                    </p>
                  ) : null}
                </div>
              ) : null}
              <p className="step-body">
                <span className="sr-only">
                  Step {p.n}, {p.done ? "done" : "not done"}:{" "}
                </span>
                {p.done ? (
                  <span className="step-state" aria-hidden="true">
                    Done{" "}
                  </span>
                ) : null}
                {p.body}
              </p>
              {p.check ? (
                <p className="step-check">
                  <LookSign size={20} />
                  <span>
                    <strong>Check:</strong> {p.check}
                  </span>
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
