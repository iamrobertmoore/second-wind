import { EWASTE, SAVING, SOURCES_HREF, SOURCES_PATH } from "../lib/figures";

export function Figures() {
  return (
    <section className="chapter" aria-labelledby="figures-title">
      <div className="chapter-head">
        <h2 id="figures-title">Why it matters</h2>
      </div>
      <div className="split">
        <div className="callout">
          <p className="figure-num">{EWASTE.generatedBillionKg} billion kg</p>
          <p>
            of e-waste was generated worldwide in {EWASTE.year}. Only {EWASTE.collectedPerCent} per cent was documented
            as formally collected and recycled.
          </p>
          <p className="source">
            Source: <a href={EWASTE.source.url}>{EWASTE.source.name}</a>.
          </p>
        </div>
        <div className="callout">
          <p className="figure-num">About £{SAVING.savedGbp} saved</p>
          <p>
            A new entry-level belt-drive turntable was listed at £{SAVING.newPriceGbp} on {SAVING.readOn}. The
            broken deck and its new belt cost about £{SAVING.repairGbp} together: £{SAVING.deckGbp} and{" "}
            £{SAVING.beltGbp}, before postage.
          </p>
          <p className="source">
            Source: <a href={SOURCES_HREF}>{SOURCES_PATH}</a>.
          </p>
        </div>
      </div>
    </section>
  );
}
