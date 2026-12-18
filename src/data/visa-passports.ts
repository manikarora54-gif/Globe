// Curated set of passport nationalities the Visa Requirements feature
// supports. Visa policy is bilateral (passport x destination) and changes
// often, so rather than attempting a full ~195x195 matrix (unreliable at
// that scale), we cover a representative spread of major passports.
//
// Germany, France, Italy, and Spain are all Schengen Area / EU members —
// their outward visa policy toward third countries is effectively shared
// (set by common EU regulation), so they're backed by one shared matrix
// (see `visa-matrix.json`'s "SCHENGEN" key) rather than four separate ones.
export interface SupportedPassport {
  id: string; // numeric country id (matches Country.id) — used for display (flag/name)
  matrixKey: string; // key into visa-matrix.json
}

export const SUPPORTED_PASSPORTS: SupportedPassport[] = [
  { id: "276", matrixKey: "SCHENGEN" }, // Germany
  { id: "250", matrixKey: "SCHENGEN" }, // France
  { id: "380", matrixKey: "SCHENGEN" }, // Italy
  { id: "724", matrixKey: "SCHENGEN" }, // Spain
  { id: "840", matrixKey: "840" }, // United States
  { id: "826", matrixKey: "826" }, // United Kingdom
  { id: "356", matrixKey: "356" }, // India
  { id: "156", matrixKey: "156" }, // China
  { id: "392", matrixKey: "392" }, // Japan
  { id: "124", matrixKey: "124" }, // Canada
  { id: "036", matrixKey: "036" }, // Australia
  { id: "076", matrixKey: "076" }, // Brazil
  { id: "566", matrixKey: "566" }, // Nigeria
  { id: "710", matrixKey: "710" }, // South Africa
  { id: "784", matrixKey: "784" }, // United Arab Emirates
  { id: "643", matrixKey: "643" }, // Russia
  { id: "410", matrixKey: "410" }, // South Korea
  { id: "484", matrixKey: "484" }, // Mexico
  { id: "360", matrixKey: "360" }, // Indonesia
  { id: "586", matrixKey: "586" }, // Pakistan
];

export function getSupportedPassport(id: string): SupportedPassport | undefined {
  return SUPPORTED_PASSPORTS.find((p) => p.id === id);
}
