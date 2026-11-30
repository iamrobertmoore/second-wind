import Link from "next/link";
import type { CaseView } from "../lib/case-view";
import { candidateName, claimLine } from "../lib/home-case";
import { Badge } from "./Evidence";
import { BeltGlyph } from "./Marks";

/** The booklet's parts inventory: each candidate with the verdict the rules gave it. */
export function Inventory({
  view,
  headingId,
  showLink = true,
}: {
  view: CaseView;
  headingId: string;
  showLink?: boolean;
}) {
  return (
    <section className="inventory" aria-labelledby={headingId} data-inventory>
      <h2 id={headingId}>Parts for this repair</h2>
      <ul>
        {view.candidates.map((cand) => (
          <li key={cand.id} data-candidate={cand.id} data-result={cand.verdict.verdict}>
            <span className="part-glyph">
              <BeltGlyph size={32} />
            </span>
            <span>
              <span className="part-name">{candidateName(cand, view.partDescription)}</span>
              <span className="sr-only">: </span>
              <span className="part-claim">{claimLine(cand.claims)}</span>
            </span>
            <Badge result={cand.verdict.verdict} />
          </li>
        ))}
      </ul>
      <p className="foot">
        Manual part {view.partNumber}, {view.device.make} {view.device.model}.{" "}
        {showLink ? <Link href={`/repairs/${view.id}`}>See every check and page</Link> : null}
      </p>
    </section>
  );
}
