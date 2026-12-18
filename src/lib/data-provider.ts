// Central data-access layer. Every read in the app should go through here rather
// than importing raw data files directly, so the underlying source (static JSON
// today) can later be swapped for a live API/database without touching UI code.
import { countries, countryList, getCountryByNumericId } from "@/data/countries";
import { cities, cityList } from "@/data/cities";
import { events, getEventsForCountry, getEventById } from "@/data/events";
import type { Country, City, HistoricalEvent, VisaRequirement, VisaDestinationInfo } from "@/data/types";
import { SUPPORTED_PASSPORTS, getSupportedPassport } from "@/data/visa-passports";
import visaMatrixJson from "@/data/visa-matrix.json";
import visaDestinationInfoJson from "@/data/visa-destination-info.json";

const visaMatrix = visaMatrixJson as unknown as Record<string, Record<string, VisaRequirement>>;
const visaDestinationInfo = visaDestinationInfoJson as unknown as Record<string, VisaDestinationInfo>;

export const dataProvider = {
  getAllCountries(): Country[] {
    return countryList;
  },
  getCountry(id: string): Country | undefined {
    return getCountryByNumericId(id);
  },
  getAllCities(): City[] {
    return cityList;
  },
  getCity(id: string): City | undefined {
    return cities[id];
  },
  getCitiesForCountry(countryId: string): City[] {
    return cityList.filter((c) => c.countryId === countryId);
  },
  getAllEvents(): HistoricalEvent[] {
    return events;
  },
  getEvent(id: string): HistoricalEvent | undefined {
    return getEventById(id);
  },
  getEventsForCountry(countryId: string): HistoricalEvent[] {
    return getEventsForCountry(countryId);
  },
  getEventsForYear(year: number, toleranceYears = 0): HistoricalEvent[] {
    return events.filter((e) => Math.abs(e.year - year) <= toleranceYears);
  },
  getSupportedPassports() {
    return SUPPORTED_PASSPORTS;
  },
  getVisaRequirement(destinationId: string, passportId: string): VisaRequirement | undefined {
    const passport = getSupportedPassport(passportId);
    if (!passport) return undefined;
    return visaMatrix[passport.matrixKey]?.[destinationId];
  },
  getVisaDestinationInfo(destinationId: string): VisaDestinationInfo | undefined {
    return visaDestinationInfo[destinationId];
  },
};

export type SearchResultType = "country" | "city" | "event";

export interface SearchResult {
  type: SearchResultType;
  id: string;
  title: string;
  subtitle: string;
  countryId?: string;
}

export function search(query: string, limit = 8): SearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const results: SearchResult[] = [];

  for (const c of countryList) {
    if (c.name.toLowerCase().includes(q) || c.capital.toLowerCase().includes(q)) {
      results.push({ type: "country", id: c.id, title: c.name, subtitle: `Country · ${c.capital}`, countryId: c.id });
    }
  }
  for (const city of cityList) {
    if (city.name.toLowerCase().includes(q)) {
      const country = countries[city.countryId];
      results.push({ type: "city", id: city.id, title: city.name, subtitle: `City · ${country?.name ?? ""}`, countryId: city.countryId });
    }
  }
  for (const e of events) {
    if (e.title.toLowerCase().includes(q) || e.location.toLowerCase().includes(q)) {
      results.push({ type: "event", id: e.id, title: e.title, subtitle: `Event · ${e.year < 0 ? `${-e.year} BC` : e.year}`, countryId: e.countryIds[0] });
    }
  }

  return results.slice(0, limit);
}
