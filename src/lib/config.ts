export type SaunaId = "nordic" | "ember";
export type IceBathId = "fjell" | "fjell-black" | "fjord";
export type FinishId = "natural" | "dark" | "charcoal";
export type LightingId = "day" | "sunset" | "evening";
export type ProjectType = "residential" | "commercial";
export type ItemKey = "sauna" | "bath";
export type CameraView = "overview" | "sauna" | "bath" | "top";

/**
 * DEMO-ONLY configuration. Names echo the Arctic Wellness range, but every
 * model, footprint and colour here is a stand-in for the concept — nothing is
 * an official product specification, dimension or price.
 */
export interface SaunaOption {
  id: SaunaId;
  name: string;
  tagline: string;
  /** concept footprint in metres, used for placement only */
  footprint: { w: number; d: number };
}

export interface IceBathOption {
  id: IceBathId;
  name: string;
  tagline: string;
  footprint: { w: number; d: number };
}

export interface FinishOption {
  id: FinishId;
  name: string;
  swatch: string;
  /** tint multiplied with the procedural grain */
  color: string;
  roughness: number;
}

export interface LightingOption {
  id: LightingId;
  name: string;
}

export const SAUNAS: SaunaOption[] = [
  { id: "nordic", name: "Nordic", tagline: "Glazed, flat-roof garden cabin", footprint: { w: 2.8, d: 2.3 } },
  { id: "ember", name: "Ember", tagline: "Compact cabin with a stove flue", footprint: { w: 2.2, d: 2.2 } },
];

export const ICE_BATHS: IceBathOption[] = [
  { id: "fjell", name: "Fjell", tagline: "Timber-clad soft-oval tub", footprint: { w: 1.9, d: 1.0 } },
  { id: "fjell-black", name: "Fjell Black", tagline: "Blackened shell, matte finish", footprint: { w: 1.9, d: 1.0 } },
  { id: "fjord", name: "Fjord", tagline: "Slim slate-panel plunge", footprint: { w: 2.0, d: 0.9 } },
];

export const FINISHES: FinishOption[] = [
  { id: "natural", name: "Natural timber", swatch: "#c79763", color: "#d3a673", roughness: 0.72 },
  { id: "dark", name: "Dark timber", swatch: "#4a3426", color: "#6a4a35", roughness: 0.68 },
  { id: "charcoal", name: "Charcoal", swatch: "#2b2c2f", color: "#46484c", roughness: 0.6 },
];

export const LIGHTINGS: LightingOption[] = [
  { id: "day", name: "Day" },
  { id: "sunset", name: "Sunset" },
  { id: "evening", name: "Evening" },
];

export const PROJECT_TYPES: { id: ProjectType; name: string; context: string }[] = [
  { id: "residential", name: "Residential", context: "Private garden deck" },
  { id: "commercial", name: "Commercial", context: "Hospitality / wellness venue" },
];

export const LIMITS = {
  width: { min: 6, max: 14, step: 0.5, def: 9 },
  length: { min: 5, max: 12, step: 0.5, def: 7 },
} as const;

/** Distance the garden boundary sits outside the deck edge. */
export const BED = 0.9;

export const CONTACT_EMAIL = "jonathan@arcticwellness.ie";

export const byId = <T extends { id: string }>(list: T[], id: string) =>
  list.find((i) => i.id === id) ?? list[0];
