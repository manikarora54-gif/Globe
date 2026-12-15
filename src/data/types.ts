export type RelationshipType =
  | "border"
  | "trade"
  | "alliance"
  | "historical-conflict"
  | "diplomatic"
  | "cultural"
  | "colonial-history";

export interface CountryRelationship {
  countryId: string;
  types: RelationshipType[];
  description: string;
}

// Lighter-weight record for every sovereign country that doesn't have a full
// deep profile (see Country below). Core, stable facts only — no economy,
// culture, history, or relationships, so there's nothing here that invites
// fabrication for countries we have less detailed sourcing for.
export interface CountryOverview {
  id: string;
  name: string;
  officialName: string;
  flagEmoji: string;
  capital: string;
  continent: string;
  region: string;
  population: number;
  populationYear: number;
  area: number;
  currency: { name: string; code: string; symbol: string };
  languages: string[];
  government: string;
  callingCode: string;
  tld: string;
}

export interface TimelinePoint {
  year: number;
  title: string;
  description: string;
}

export interface Country {
  id: string; // ISO 3166-1 numeric code, matches world-atlas topojson feature id
  iso2: string;
  iso3: string;
  name: string;
  officialName: string;
  flagEmoji: string;
  capital: string;
  capitalLocation: { lat: number; lng: number };
  continent: string;
  region: string;
  population: number;
  populationYear: number;
  area: number; // km^2
  currency: { name: string; code: string; symbol: string };
  languages: string[];
  government: string;
  headOfState?: string;
  headOfGovernment?: string;
  timezones: string[];
  callingCode: string;
  tld: string;
  internationalOrgs: string[];
  geography: {
    terrain: string;
    climate: string;
    majorRivers: string[];
    mountains: string[];
    lakes: string[];
    coastlineKm: number | null;
    naturalResources: string[];
  };
  people: {
    populationDensity: number; // per km^2
    urbanizationPct: number;
    majorCityIds: string[];
    note: string;
  };
  economy: {
    gdpUsd: number;
    gdpYear: number;
    gdpPerCapitaUsd: number;
    majorIndustries: string[];
    exports: string[];
    imports: string[];
    tradingPartners: string[];
  };
  culture: {
    food: string[];
    music: string[];
    literatureArt: string[];
    festivals: string[];
    sports: string[];
    landmarks: string[];
  };
  travel: {
    unescoSites: string[];
    nationalParks: string[];
    popularDestinations: string[];
  };
  neighbors: string[]; // country ids
  relationships: CountryRelationship[];
  timeline: TimelinePoint[];
  sources: string[];
}

export interface City {
  id: string;
  name: string;
  countryId: string;
  isCapital: boolean;
  population: number;
  populationYear: number;
  lat: number;
  lng: number;
  founded: string;
  history: string;
  landmarks: string[];
  timeline: TimelinePoint[];
}

export type EventCategory =
  | "war"
  | "revolution"
  | "political"
  | "scientific"
  | "cultural"
  | "economic"
  | "natural-disaster"
  | "exploration"
  | "invention"
  | "independence"
  | "treaty"
  | "migration"
  | "religion"
  | "technology";

export interface HistoricalEvent {
  id: string;
  title: string;
  year: number;
  endYear?: number;
  location: string;
  lat: number;
  lng: number;
  description: string;
  countryIds: string[];
  category: EventCategory;
  importance: 1 | 2 | 3 | 4 | 5;
  relatedPeople: string[];
  relatedEventIds: string[];
  sources: string[];
}

export type GlobeMode =
  | "explore"
  | "history"
  | "population"
  | "economy"
  | "languages"
  | "climate"
  | "geography"
  | "conflict"
  | "empires"
  | "trade";
