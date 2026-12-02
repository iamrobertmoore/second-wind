import type { Verdict } from "@second-wind/rules";
import { identityCitation, citationLabel } from "../lib/home-case";
import { Badge } from "./Evidence";
import { BeltGlyph, VerdictMark } from "./Marks";

export type CheckedPart = { description: string; partNumber: string } | undefined;

/**
 * The part check's result as the booklet's call-out box: the part icon, the verdict mark with its word,
 * and the manual page. Before any check it is the same box with a dashed outline and the yellow UNKNOWN mark.
 * Only the belt has an authored icon, so another part is named in words.
 */
export function ResultBox({ verdict, part }: { verdict: Verdict | null; part?: CheckedPart }) {
  if (verdict === null) {
    return (
      <div className="rbox rbox-empty" data-result-box="empty">
        <VerdictMark result="unknown" size={56} />
        <p>No check yet. Fill in what you know and press Check the part.</p>
      </div>
    );
  }
  const citation = identityCitation(verdict);
  const isBelt = part !== undefined && /belt/i.test(part.description);
  return (
    <div className="rbox" data-result-box="done">
      {isBelt ? <BeltGlyph size={56} /> : null}
      <div className="rbox-body">
        <p className="rbox-part">{part ? `${part.description} ${part.partNumber}` : "No listed part"}</p>
        <p className="verdict-line">
          Verdict: <Badge result={verdict.verdict} large />
        </p>
        {citation ? (
          <a className="cite" href={citation.url} data-cite>
            {part ? citationLabel(citation, part.partNumber) : `${citation.manual}, page ${citation.page}`}
          </a>
        ) : (
          <p className="muted">No manual page applies, because no part was chosen.</p>
        )}
      </div>
    </div>
  );
}
