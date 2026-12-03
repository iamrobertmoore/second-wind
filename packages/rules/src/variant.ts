import { contains, formatRange, isValidRange } from "./range.js";
import { normaliseKey } from "./normalise.js";
import type {
  Device,
  EliminationStep,
  PlateEvidence,
  Variant,
  VariantResolution,
} from "./types.js";

/**
 * Works out the exact variant from the plate.
 * A printed type code in the table gives `confirmed`. Otherwise every type in
 * the table starts as a candidate and the plate evidence removes the ones it
 * rules out. One survivor gives `inferred`. Anything else gives `unknown`.
 * Elimination only removes, so a ruled-out type can never come back.
 */
export function resolveVariant(device: Device, plate: PlateEvidence): VariantResolution {
  const printed = plate.printedTypeCode?.trim();
  if (printed) {
    const key = normaliseKey(printed);
    const match = device.variants.find((v) => normaliseKey(v.typeCode) === key);
    return match
      ? { status: "confirmed", variant: match, steps: [] }
      : { status: "unknown", steps: [] };
  }

  const printedRanges = (plate.printedSupplyRanges ?? []).filter((r) => isValidRange(r));
  const several = printedRanges.length > 1 ? printedRanges : undefined;
  const supply =
    several === undefined
      ? isValidRange(plate.printedSupplyVolts)
        ? plate.printedSupplyVolts
        : printedRanges[0]
      : undefined;
  const marks = plate.approvalMarks ?? [];
  if (supply === undefined && several === undefined && marks.length === 0) return { status: "unknown", steps: [] };

  let remaining: Variant[] = [...device.variants];
  const steps: EliminationStep[] = [];

  const apply = (
    kind: EliminationStep["kind"],
    evidence: string | ((removed: Variant[]) => string),
    keep: (variant: Variant) => boolean,
  ): void => {
    const removed = remaining.filter((v) => !keep(v));
    const kept = remaining.filter(keep);
    const source = removed[0] ?? kept[0];
    remaining = kept;
    if (source === undefined) return;
    steps.push({
      kind,
      evidence: typeof evidence === "string" ? evidence : evidence(removed),
      removed: removed.map((v) => v.typeCode),
      remaining: kept.map((v) => v.typeCode),
      citation: source.citation,
    });
  };

  if (supply !== undefined) {
    apply(
      "supply_range",
      // Say why a type whose table row includes the printed range is still removed.
      (removed) =>
        removed.some((v) => (v.supplyRanges?.length ?? 0) > 1)
          ? `The plate prints one supply range, ${formatRange(supply, "V")}. A dual-voltage type's plate prints both of its ranges.`
          : `The plate prints ${formatRange(supply, "V")}.`,
      // A type with several separate ranges prints all of them, so one printed range rules it out.
      (v) =>
        isValidRange(v.supplyVolts) &&
        contains(v.supplyVolts, supply) &&
        (v.supplyRanges === undefined || v.supplyRanges.length <= 1),
    );
  }
  if (several !== undefined) {
    apply(
      "supply_range",
      `The plate prints ${several.length} separate ranges, ${several.map((r) => formatRange(r, "V")).join(" and ")}. Only a type with that many ranges prints them all.`,
      // Keep a type only if it has as many ranges as the plate prints, and each printed range sits inside one of them.
      (v) => {
        const own = v.supplyRanges ?? (isValidRange(v.supplyVolts) ? [v.supplyVolts] : []);
        return own.length === several.length && several.every((p) => own.some((r) => contains(r, p)));
      },
    );
  }
  for (const { mark, market } of marks) {
    apply(
      "approval_mark",
      `The plate carries the ${mark} mark, which belongs to ${market}.`,
      (v) => v.markets.some((m) => normaliseKey(m) === normaliseKey(market)),
    );
  }

  const [only, ...rest] = remaining;
  return only !== undefined && rest.length === 0
    ? { status: "inferred", variant: only, steps }
    : { status: "unknown", steps };
}
