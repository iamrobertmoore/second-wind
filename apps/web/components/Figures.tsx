import { EWASTE, SAVING } from "../lib/figures";

export function Figures() {
  return (
    <section aria-labelledby="figures-title">
      <h2 id="figures-title">Why it matters</h2>
      <div className="figures">
        <div className="card">
          <p className="big">{EWASTE.generatedBillionKg} billion kg</p>
          <p>
            of e-waste was generated worldwide in {EWASTE.year}. Only {EWASTE.collectedPerCent} per cent
            was documented as formally collected and recycled.
          </p>
          <p className="muted">
            Source: <a href={EWASTE.source.url}>{EWASTE.source.name}</a>.
          </p>
        </div>
        <div className="card">
          <p className="big">About £{SAVING.savedGbp} saved</p>
          <p>
            A new entry-level belt-drive turntable is listed at £{SAVING.newPriceGbp} ({SAVING.newItem},{" "}
            {SAVING.newSeller}, read {SAVING.readOn}). This repair costs about £{SAVING.repairGbp}: the
            deck at £{SAVING.deckGbp} plus the belt at £{SAVING.beltGbp}.
          </p>
          <p className="muted">
            Sources: the {SAVING.newSeller} listing, and the purchase prices in the repair case file. Details in{" "}
            <code>docs/sources.md</code>.
          </p>
        </div>
      </div>
    </section>
  );
}
