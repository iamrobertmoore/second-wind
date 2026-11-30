import { EWASTE, SAVING } from "../lib/figures";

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
            A new entry-level belt-drive turntable is listed at £{SAVING.newPriceGbp} ({SAVING.newItem},{" "}
            {SAVING.newSeller}, read {SAVING.readOn}). This repair costs about £{SAVING.repairGbp}: the deck at £
            {SAVING.deckGbp} plus the belt at £{SAVING.beltGbp}.
          </p>
          <p className="source">
            Sources: the {SAVING.newSeller} listing, and the purchase prices in the repair case file. Details in{" "}
            <code>docs/sources.md</code>.
          </p>
        </div>
      </div>
    </section>
  );
}
