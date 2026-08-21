"use client";
import { X, Landmark, MapPin } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { cities } from "@/data/cities";
import { getCountryByNumericId } from "@/data/countries";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatNumber, yearLabel } from "@/lib/utils";

export function CityPanel() {
  const cityId = useAppStore((s) => s.selectedCityId);
  const closePanel = useAppStore((s) => s.closePanel);
  const selectCountry = useAppStore((s) => s.selectCountry);
  const setHistoryMode = useAppStore((s) => s.setHistoryMode);
  const setYear = useAppStore((s) => s.setYear);
  const openAtlasAI = useAppStore((s) => s.openAtlasAI);

  if (!cityId) return null;
  const city = cities[cityId];
  if (!city) return null;
  const country = getCountryByNumericId(city.countryId);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3 border-b border-white/10 p-4">
        <div>
          <h2 className="text-lg font-semibold text-white">{city.name}</h2>
          {country && (
            <button
              onClick={() => selectCountry(country.id)}
              className="mt-0.5 flex items-center gap-1 text-xs text-neutral-500 hover:text-sky-400"
            >
              {country.flagEmoji} {country.name}
            </button>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Button size="icon" variant="ghost" onClick={openAtlasAI} title="Ask Atlas AI about this city" aria-label="Ask Atlas AI about this city">
            <span className="text-sky-400">✦</span>
          </Button>
          <Button size="icon" variant="ghost" onClick={closePanel} aria-label="Close panel">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="space-y-4 p-4">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-white/5 p-3">
              <div className="text-[11px] uppercase tracking-wide text-neutral-500">Population</div>
              <div className="mt-0.5 text-sm font-semibold text-white">
                {formatNumber(city.population)} ({city.populationYear})
              </div>
            </div>
            <div className="rounded-lg bg-white/5 p-3">
              <div className="text-[11px] uppercase tracking-wide text-neutral-500">Founded</div>
              <div className="mt-0.5 text-sm font-semibold text-white">{city.founded}</div>
            </div>
          </div>

          {city.isCapital && <Badge variant="accent">National Capital</Badge>}

          <div>
            <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500">History</h4>
            <p className="text-sm leading-relaxed text-neutral-300">{city.history}</p>
          </div>

          <div>
            <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500">
              <Landmark className="h-3.5 w-3.5" /> Landmarks
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {city.landmarks.map((l) => (
                <Badge key={l} variant="outline">
                  {l}
                </Badge>
              ))}
            </div>
          </div>

          {city.timeline.length > 0 && (
            <div>
              <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500">Timeline</h4>
              <div className="space-y-2">
                {city.timeline.map((t) => (
                  <button
                    key={t.year}
                    onClick={() => {
                      setHistoryMode(true);
                      setYear(t.year);
                    }}
                    className="block w-full rounded-lg bg-white/5 p-3 text-left hover:bg-white/10"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-white">{t.title}</span>
                      <span className="text-xs text-sky-400">{yearLabel(t.year)}</span>
                    </div>
                    <p className="mt-1 text-xs text-neutral-400">{t.description}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center gap-1.5 text-xs text-neutral-500">
            <MapPin className="h-3.5 w-3.5" />
            {city.lat.toFixed(2)}°, {city.lng.toFixed(2)}°
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}
