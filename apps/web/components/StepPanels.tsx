import type { ReactNode } from "react";
import type { NewPartView } from "../lib/home-case";
import { citationLabel } from "../lib/home-case";
import type { Step } from "../lib/spec-steps";
import { ownerText } from "../lib/owner-text";
import type { OwnerContext } from "../lib/owner-text";
import { groupSteps } from "../lib/step-groups";
import { Badge, CitationLine } from "./Evidence";
import { BeltGlyph, LookSign, UnplugSign } from "./Marks";
import { StepDrawing } from "./StepDrawings";

/**
 * The repair as booklet panels. Each panel teaches one move with one drawing. The manual's page is cited
 * once for the run. The text is shown in the owner's words (see `ownerText`); the spec files keep theirs.
 */
export function StepPanels({
  steps,
  part,
  owner,
  idPrefix = "sd",
  intro,
}: {
  steps: Step[];
  part?: NewPartView;
  owner?: OwnerContext;
  idPrefix?: string;
  /** Replaces the line that cites the manual's run of steps, when the page cites it in its own words. */
  intro?: ReactNode;
}) {
  const { groups, run } = groupSteps(steps);
  const say = (text: string): string => (owner ? ownerText(text, owner) : text);
  return (
    <div data-steps-wrap>
      {intro ? (
        <div className="run-source callout" data-run-source>
          <LookSign size={20} />
          <div>{intro}</div>
        </div>
      ) : run ? (
        <p className="run-source callout" data-run-source>
          <LookSign size={20} />
          <span>
            The manual&apos;s own steps below are from <CitationLine c={run} />
          </span>
        </p>
      ) : null}
      <ol className="booklet" data-steps>
        {groups.map((g) => (
          <li
            key={g.n}
            className={g.done ? "step step-done" : "step"}
            data-step={g.n}
            data-move={g.move}
            data-pure-check={g.pureCheck ? "yes" : "no"}
          >
            <div className="step-card">
              <span className="numeral numeral-md" aria-hidden="true">
                {g.n}
              </span>
              <h3 className="step-title">
                <span className="sr-only">Step {g.n}, {g.done ? "done" : "not done"}: </span>
                {g.title}
              </h3>
              {g.drawing ? (
                <div className="step-fig">
                  <StepDrawing kind={g.drawing} idPrefix={idPrefix} {...(part ? { part } : {})} />
                </div>
              ) : null}
              {g.move === "unplug" || g.move === "dimensions" || (g.belt && g.move !== "part" && part) ? (
                <div className="callout step-callout">
                  {g.move === "unplug" ? (
                    <p className="callout-part">
                      <UnplugSign /> Unplug from the mains
                    </p>
                  ) : null}
                  {g.move === "dimensions" ? (
                    <p className="callout-part" data-dimensions>
                      <Badge result="unknown" /> <span>The manual gives no size</span>
                    </p>
                  ) : null}
                  {g.belt && part ? (
                    <p className="callout-part" data-new-part>
                      <BeltGlyph size={28} />
                      <span>
                        New part: the {part.name}, {part.number}
                      </span>
                      <Badge result={part.result} />
                      <a className="cite" href={part.citation.url}>
                        {citationLabel(part.citation, part.number)}
                      </a>
                    </p>
                  ) : null}
                </div>
              ) : null}
              <ol className="step-lines">
                {g.lines.map((line, i) => (
                  <li key={i}>
                    <p className="step-body">
                      {line.done ? (
                        <span className="step-state" aria-hidden="true">
                          Done{" "}
                        </span>
                      ) : line.skipped ? (
                        <span className="step-state" aria-hidden="true">
                          Not needed{" "}
                        </span>
                      ) : null}
                      {say(line.body)}
                    </p>
                    {line.skipped ? <p className="step-skip">{line.skipped}</p> : null}
                    {line.check ? (
                      <p className="step-check">
                        <LookSign size={20} />
                        <span>
                          <strong>Check:</strong> {say(line.check)}
                        </span>
                      </p>
                    ) : null}
                  </li>
                ))}
              </ol>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
