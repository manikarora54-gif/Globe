import { create } from "zustand";
import type { GlobeMode } from "@/data/types";

export type PanelKind = "country" | "city" | "event" | "atlas-ai" | null;

interface AppState {
  mode: GlobeMode;
  setMode: (mode: GlobeMode) => void;

  selectedCountryId: string | null;
  selectedCityId: string | null;
  selectedEventId: string | null;
  activePanel: PanelKind;

  selectCountry: (id: string | null) => void;
  selectCity: (id: string | null) => void;
  selectEvent: (id: string | null) => void;
  openAtlasAI: () => void;
  closePanel: () => void;

  historyMode: boolean;
  setHistoryMode: (on: boolean) => void;
  year: number;
  setYear: (year: number) => void;

  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;

  flyToTarget: { lat: number; lng: number; altitude?: number } | null;
  flyTo: (lat: number, lng: number, altitude?: number) => void;

  travelerPassportId: string | null;
  setTravelerPassportId: (id: string | null) => void;
}

const PASSPORT_STORAGE_KEY = "world-atlas:travelerPassportId";

function loadStoredPassportId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(PASSPORT_STORAGE_KEY);
  } catch {
    return null;
  }
}

export const useAppStore = create<AppState>((set) => ({
  mode: "explore",
  setMode: (mode) => set({ mode }),

  selectedCountryId: null,
  selectedCityId: null,
  selectedEventId: null,
  activePanel: null,

  selectCountry: (id) =>
    set({ selectedCountryId: id, selectedCityId: null, selectedEventId: null, activePanel: id ? "country" : null }),
  selectCity: (id) =>
    set({ selectedCityId: id, selectedEventId: null, activePanel: id ? "city" : null }),
  selectEvent: (id) =>
    set({ selectedEventId: id, activePanel: id ? "event" : null }),
  openAtlasAI: () => set({ activePanel: "atlas-ai" }),
  closePanel: () => set({ activePanel: null, selectedEventId: null }),

  historyMode: false,
  setHistoryMode: (on) => set({ historyMode: on, mode: on ? "history" : "explore" }),
  year: 2026,
  setYear: (year) => set({ year }),

  searchOpen: false,
  setSearchOpen: (open) => set({ searchOpen: open }),

  flyToTarget: null,
  flyTo: (lat, lng, altitude = 1.5) => set({ flyToTarget: { lat, lng, altitude } }),

  travelerPassportId: loadStoredPassportId(),
  setTravelerPassportId: (id) => {
    try {
      if (id) window.localStorage.setItem(PASSPORT_STORAGE_KEY, id);
      else window.localStorage.removeItem(PASSPORT_STORAGE_KEY);
    } catch {
      // ignore (private browsing / storage disabled)
    }
    set({ travelerPassportId: id });
  },
}));
