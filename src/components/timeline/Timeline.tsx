"use client";
import { useMemo } from "react";
import { useAppStore } from "@/store/useAppStore";
import { Slider } from "@/components/ui/slider";
import { dataProvider } from "@/lib/data-provider";
import { yearLabel, cn } from "@/lib/utils";

const MIN_YEAR = -2600;
const MAX_YEAR = 2026;
const MARKERS = [-500, 0, 500, 1000, 1500, 1800, 1900, 1945, 1990, 2026];

function yearToPct(year: number) {
  return ((year - MIN_YEAR) / (MAX_YEAR - MIN_YEAR)) * 100;
}

export function Timeline() {
  const historyMode = useAppStore((s) => s.historyMode);
  const year = useAppStore((s) => s.year);
  const setYear = useAppStore((s) => s.setYear);
  const selectedCountryId = useAppStore((s) => s.selectedCountryId);
  const selectEvent = useAppStore((s) => s.selectEvent);
  const panelOpen = useAppStore((s) => s.activePanel !== null);

  const events = useMemo(() => {
    const all = dataProvider.getAllEvents();
    return selectedCountryId ? all.filter((e) => e.countryIds.includes(selectedCountryId)) : all;
  }, [selectedCountryId]);

  if (!historyMode) return null;

  return (
    <div
      className={cn(
        "pointer-events-auto absolute inset-x-0 bottom-0 z-20 p-3 sm:p-4 transition-[right] duration-300",
        panelOpen && "max-md:hidden md:right-[420px]"
      )}
    >
      <div className="mx-auto max-w-4xl rounded-2xl glass-panel p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wide text-neutral-400">History Mode</span>
          <span className="rounded-full bg-sky-400/15 px-3 py-1 text-sm font-semibold text-sky-300">
            {yearLabel(year)}
          </span>
        </div>

        <div className="relative mb-2 h-6">
          {events.map((e) => (
            <button
              key={e.id}
              onClick={() => {
                setYear(e.year);
                selectEvent(e.id);
              }}
              title={`${e.title} (${yearLabel(e.year)})`}
              style={{ left: `${yearToPct(e.year)}%` }}
              className={cn(
                "absolute top-0 h-2.5 w-2.5 -translate-x-1/2 rounded-full transition-transform hover:scale-150",
                Math.abs(e.year - year) <= 15 ? "bg-amber-400" : "bg-white/25"
              )}
            />
          ))}
        </div>

        <Slider
          min={MIN_YEAR}
          max={MAX_YEAR}
          step={1}
          value={[year]}
          onValueChange={([v]) => setYear(v)}
        />

        <div className="mt-2 flex flex-wrap justify-between gap-1 text-[10px] text-neutral-500">
          {MARKERS.map((m) => (
            <button
              key={m}
              onClick={() => setYear(m)}
              className="rounded px-1 py-0.5 transition-colors hover:bg-white/10 hover:text-neutral-200"
            >
              {yearLabel(m)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
