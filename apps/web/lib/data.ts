// Registry files, imported by name so they ship in the bundle. A test checks that
// every file in packages/registry/devices and cases is listed here.
import { validateCase, validateDevice } from "@second-wind/registry";
import type { Device, RepairCase } from "@second-wind/registry";
import pioneerPl225 from "@second-wind/registry/devices/pioneer-pl-225.json";
import sonyPsLx45p from "@second-wind/registry/devices/sony-ps-lx45p.json";
import sonyPsLx56 from "@second-wind/registry/devices/sony-ps-lx56.json";
import casePioneerPl225Unit1 from "@second-wind/registry/cases/case-pioneer-pl-225-unit-1.json";

/** File name (without .json) to parsed file. Keep in step with the registry folders. */
export const DEVICE_FILES: Record<string, unknown> = {
  "pioneer-pl-225": pioneerPl225,
  "sony-ps-lx45p": sonyPsLx45p,
  "sony-ps-lx56": sonyPsLx56,
};

export const CASE_FILES: Record<string, unknown> = {
  "case-pioneer-pl-225-unit-1": casePioneerPl225Unit1,
};

export const devices: Device[] = Object.entries(DEVICE_FILES).map(([name, data]) =>
  validateDevice(data, `devices/${name}.json`),
);

export const cases: RepairCase[] = Object.entries(CASE_FILES).map(([name, data]) =>
  validateCase(data, `cases/${name}.json`),
);

/**
 * The manual part number each case repairs. Add a line when a case is added.
 * The page is a placeholder until the photo exists: swap `src` and set `placeholder` to false.
 */
export const CASE_TARGETS: Record<string, string> = {
  "pioneer-pl-225-unit-1": "PEB1060",
};

export type PhotoFile = { src: string; width: number; height: number };

/** `narrow` is a second file served below 40rem. It has the same alt text. */
export type PhotoSource = {
  src: string;
  alt: string;
  placeholder: boolean;
  width?: number;
  height?: number;
  narrow?: PhotoFile;
};

/** Plate photo and hero photo for each case. Placeholders until real photos are added to public/. */
export const CASE_PHOTOS: Record<string, { plate: PhotoSource; hero: PhotoSource }> = {
  "pioneer-pl-225-unit-1": {
    plate: {
      src: "/photos/pl-225-rating-plate.jpg",
      alt: "The rating plate on the back of the turntable. It shows PL-225, 220 to 240 V, 50 and 60 Hz, 2 W and a BEAB Approved mark. It prints no type code.",
      placeholder: false,
      width: 1280,
      height: 340,
      narrow: { src: "/photos/pl-225-rating-plate-narrow.jpg", width: 900, height: 528 },
    },
    hero: {
      src: "/photos/pl-225-turning.jpg",
      alt: "The PL-225 after the repair, with a record on the platter and the tonearm down. The record's label is covered with a plain circle.",
      placeholder: false,
      width: 864,
      height: 880,
    },
  },
};

/** The year the maker stopped supporting each device. Unset until a sourced year is added. */
export const UNSUPPORTED_SINCE: Record<string, number | undefined> = {};

export function findDevice(make: string, model: string): Device | undefined {
  return devices.find((d) => d.make === make && d.model === model);
}

export function findCase(id: string): RepairCase | undefined {
  return cases.find((c) => c.case === id);
}
