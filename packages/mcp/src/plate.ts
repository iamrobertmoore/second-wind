import { resolveVariant } from "@second-wind/rules";
import type { PlateEvidence, VariantResolution } from "@second-wind/rules";
import type { Entry } from "./catalogue.js";
import type { PlateInput } from "./schemas.js";

export type Resolved = {
  resolution: VariantResolution;
  /** How the variant was reached: a printed type code, or the plate evidence. */
  source: "type_code" | "plate";
  /** What the plate said, echoed back. Frequency is recorded but never used. */
  plateRead?: Record<string, unknown>;
  /** Types still possible, when the variant is not known. */
  typesLeft: string[];
  notes: string[];
};

const FREQUENCY_NOTE =
  "The manual's variant table gives no frequency for this model, so the printed frequency is recorded and removes no type.";

/** Builds the rules engine's plate evidence from the tool input. No elimination happens here. */
export function toPlateEvidence(plate: PlateInput): PlateEvidence {
  const evidence: PlateEvidence = {};
  if (plate.supply_volts !== undefined) evidence.printedSupplyVolts = plate.supply_volts;
  if (plate.supply_ranges !== undefined && plate.supply_ranges.length > 0) {
    evidence.printedSupplyRanges = plate.supply_ranges;
  }
  if (plate.approval_marks !== undefined && plate.approval_marks.length > 0) {
    evidence.approvalMarks = plate.approval_marks;
  }
  return evidence;
}

/**
 * Resolves the variant with the rules engine. A printed type code wins when
 * both are given. The caller has already checked that one of them is present.
 */
export function resolveFor(entry: Entry, typeCode: string | undefined, plate: PlateInput | undefined): Resolved {
  const notes: string[] = [];
  const all = entry.device.variants.map((v) => v.typeCode);

  if (typeCode !== undefined) {
    if (plate !== undefined) notes.push("The plate evidence was not used, because a type code was given.");
    const resolution = resolveVariant(entry.device, { printedTypeCode: typeCode });
    return { resolution, source: "type_code", typesLeft: resolution.variant ? [resolution.variant.typeCode] : all, notes };
  }

  const given = plate ?? {};
  const resolution = resolveVariant(entry.device, toPlateEvidence(given));
  const plateRead: Record<string, unknown> = { ...given };
  if (given.frequency_hz !== undefined) {
    plateRead["frequency_used"] = false;
    notes.push(FREQUENCY_NOTE);
  }
  const last = resolution.steps[resolution.steps.length - 1];
  const typesLeft = resolution.variant ? [resolution.variant.typeCode] : last ? last.remaining : all;

  if (resolution.status === "unknown") {
    notes.push(
      typesLeft.length > 1
        ? `The plate does not narrow it to one type. Still possible: ${typesLeft.join(", ")}. Photograph the rating plate and give the printed supply range and any approval mark.`
        : typesLeft.length === 0
          ? "The plate evidence rules out every type in the manual's table, so no variant can be named."
          : "The plate gave nothing usable. Photograph the rating plate and give the printed supply range and any approval mark.",
    );
  }
  return { resolution, source: "plate", plateRead, typesLeft, notes };
}
