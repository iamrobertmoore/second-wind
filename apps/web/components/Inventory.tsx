import Link from "next/link";
import type { CaseView } from "../lib/case-view";
import { candidateName, citationLabel, identityCitation, inventoryClaim } from "../lib/home-case";
import { Badge } from "./Evidence";
import { BeltGlyph } from "./Marks";

/** The booklet's parts inventory: each candidate with its verdict and the manual page behind it. */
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
        {view.candidates.map((cand) => {
          const citation = identityCitation(cand.verdict);
          return (
            <li key={cand.id} data-candidate={cand.id} data-result={cand.verdict.verdict}>
              <span className="part-glyph">
                <BeltGlyph size={28} />
              </span>
              <span className="part-text">
                <span className="part-name">{candidateName(cand, view.partDescription)}</span>
                <span className="sr-only">: </span>
                <span className="part-claim">{inventoryClaim(cand.claims)}</span>
              </span>
              <span className="part-verdict">
                <Badge result={cand.verdict.verdict} />
                {citation ? (
                  <a className="cite" href={citation.url} data-cite>
                    {citationLabel(citation, view.partNumber)}
                  </a>
                ) : null}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="foot">
        {showLink ? <Link href={`/repairs/${view.id}`}>Every check and page</Link> : `Manual part ${view.partNumber}`}
      </p>
    </section>
  );
}
