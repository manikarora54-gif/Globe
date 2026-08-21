"use client";
import { useEffect, useMemo, useState } from "react";
import { Command } from "cmdk";
import { Globe2, MapPin, CalendarClock, Search } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { search, type SearchResult } from "@/lib/data-provider";
import { getCountryByNumericId } from "@/data/countries";
import { cities } from "@/data/cities";
import { getEventById } from "@/data/events";

const ICONS: Record<SearchResult["type"], React.ElementType> = {
  country: Globe2,
  city: MapPin,
  event: CalendarClock,
};

export function SearchPalette() {
  const open = useAppStore((s) => s.searchOpen);
  const setOpen = useAppStore((s) => s.setSearchOpen);
  const selectCountry = useAppStore((s) => s.selectCountry);
  const selectCity = useAppStore((s) => s.selectCity);
  const selectEvent = useAppStore((s) => s.selectEvent);
  const flyTo = useAppStore((s) => s.flyTo);
  const setHistoryMode = useAppStore((s) => s.setHistoryMode);
  const setYear = useAppStore((s) => s.setYear);
  const [query, setQuery] = useState("");

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!open);
      }
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, setOpen]);

  const results = useMemo(() => search(query, 20), [query]);
  const grouped = useMemo(() => {
    const groups: Record<SearchResult["type"], SearchResult[]> = { country: [], city: [], event: [] };
    for (const r of results) groups[r.type].push(r);
    return groups;
  }, [results]);

  function handleSelect(r: SearchResult) {
    if (r.type === "country") {
      const c = getCountryByNumericId(r.id);
      if (c) flyTo(c.capitalLocation.lat, c.capitalLocation.lng, 1.2);
      selectCountry(r.id);
    } else if (r.type === "city") {
      const city = cities[r.id];
      if (city) {
        flyTo(city.lat, city.lng, 0.7);
        selectCity(r.id);
      }
    } else if (r.type === "event") {
      const event = getEventById(r.id);
      if (event) {
        flyTo(event.lat, event.lng, 1.0);
        setHistoryMode(true);
        setYear(event.year);
        selectEvent(r.id);
      }
    }
    setOpen(false);
    setQuery("");
  }

  return (
    <Command.Dialog
      open={open}
      onOpenChange={setOpen}
      label="Global search"
      shouldFilter={false}
      className="fixed left-1/2 top-24 z-50 w-[92vw] max-w-xl -translate-x-1/2 overflow-hidden rounded-xl glass-panel shadow-2xl"
    >
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
        <Search className="h-4 w-4 text-neutral-400" />
        <Command.Input
          autoFocus
          value={query}
          onValueChange={setQuery}
          placeholder="Search countries, cities, historical events…"
          className="w-full bg-transparent text-sm text-white outline-none placeholder:text-neutral-500"
        />
      </div>
      <Command.List className="max-h-[60vh] overflow-y-auto p-2 scrollbar-none">
        <Command.Empty className="px-3 py-8 text-center text-sm text-neutral-500">
          {query ? "No results found." : "Start typing to search the atlas."}
        </Command.Empty>

        {(["country", "city", "event"] as const).map((type) =>
          grouped[type].length > 0 ? (
            <Command.Group
              key={type}
              heading={type === "country" ? "Countries" : type === "city" ? "Cities" : "Events"}
              className="px-2 py-1.5 text-[11px] font-medium uppercase tracking-wide text-neutral-500 [&_[cmdk-group-items]]:mt-1"
            >
              {grouped[type].map((r) => {
                const Icon = ICONS[r.type];
                return (
                  <Command.Item
                    key={`${r.type}-${r.id}`}
                    value={`${r.type}-${r.id}-${r.title}`}
                    onSelect={() => handleSelect(r)}
                    className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-neutral-200 aria-selected:bg-white/10"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-sky-400" />
                    <div className="flex flex-col">
                      <span className="font-medium text-white">{r.title}</span>
                      <span className="text-xs text-neutral-500">{r.subtitle}</span>
                    </div>
                  </Command.Item>
                );
              })}
            </Command.Group>
          ) : null
        )}
      </Command.List>
    </Command.Dialog>
  );
}
