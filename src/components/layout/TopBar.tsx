"use client";
import { useMemo } from "react";
import { Search, Sparkles, Globe2 } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { ModeSelector } from "./ModeSelector";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function useTodayLabel() {
  // Computed on both server and client; wrapped with suppressHydrationWarning
  // at the call site in case a render happens to straddle midnight.
  return useMemo(
    () =>
      new Date().toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      }),
    []
  );
}

export function TopBar() {
  const setSearchOpen = useAppStore((s) => s.setSearchOpen);
  const openAtlasAI = useAppStore((s) => s.openAtlasAI);
  const historyMode = useAppStore((s) => s.historyMode);
  const year = useAppStore((s) => s.year);
  const panelOpen = useAppStore((s) => s.activePanel !== null);
  const today = useTodayLabel();

  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col gap-3 p-3 sm:p-4 transition-[margin] duration-300",
        panelOpen && "lg:mr-[420px]"
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="pointer-events-auto flex items-center gap-2 rounded-full glass-panel px-3 py-2">
          <Globe2 className="h-5 w-5 text-sky-400" />
          <span className="hidden text-sm font-semibold tracking-wide sm:inline">World Atlas</span>
        </div>

        <button
          onClick={() => setSearchOpen(true)}
          className="pointer-events-auto flex flex-1 max-w-md items-center gap-2 rounded-full glass-panel px-4 py-2 text-left text-sm text-neutral-400 transition-colors hover:text-neutral-200"
        >
          <Search className="h-4 w-4 shrink-0" />
          <span className="truncate">Search countries, cities, events…</span>
          <kbd className="ml-auto hidden shrink-0 rounded border border-white/15 px-1.5 py-0.5 text-[10px] text-neutral-500 sm:inline">
            ⌘K
          </kbd>
        </button>

        <div className="pointer-events-auto flex items-center gap-2">
          <div className="hidden flex-col items-end leading-tight md:flex">
            <span className="text-xs text-neutral-400">{historyMode ? "Viewing" : "Today"}</span>
            <span className="text-sm font-medium" suppressHydrationWarning>
              {historyMode ? (year < 0 ? `${-year} BC` : `${year} AD`) : today}
            </span>
          </div>
          <Button size="icon" variant="subtle" className="rounded-full" onClick={openAtlasAI} title="Ask Atlas AI" aria-label="Ask Atlas AI">
            <Sparkles className="h-4 w-4 text-sky-300" />
          </Button>
        </div>
      </div>

      <div className="pointer-events-auto max-w-full self-center">
        <ModeSelector />
      </div>
    </div>
  );
}
