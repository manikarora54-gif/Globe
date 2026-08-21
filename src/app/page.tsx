"use client";
import Globe from "@/components/globe/Globe";
import { TopBar } from "@/components/layout/TopBar";
import { PanelDock } from "@/components/layout/PanelDock";
import { Timeline } from "@/components/timeline/Timeline";
import { SearchPalette } from "@/components/search/SearchPalette";
import { useAppStore } from "@/store/useAppStore";
import { MousePointerClick } from "lucide-react";

export default function Home() {
  const selectedCountryId = useAppStore((s) => s.selectedCountryId);
  const searchOpen = useAppStore((s) => s.searchOpen);
  const showHint = !selectedCountryId && !searchOpen;

  return (
    <div className="relative h-dvh w-dvw overflow-hidden bg-[#05070d]">
      <Globe />
      <TopBar />
      <Timeline />
      <PanelDock />
      <SearchPalette />

      {showHint && (
        <div className="pointer-events-none absolute bottom-6 left-1/2 z-10 -translate-x-1/2 sm:left-6 sm:translate-x-0">
          <div className="flex items-center gap-2 rounded-full glass-panel px-4 py-2.5 text-xs text-neutral-300 animate-fade-in-up">
            <MousePointerClick className="h-3.5 w-3.5 text-sky-400" />
            Drag to rotate · Scroll to zoom · Click a country to explore
          </div>
        </div>
      )}
    </div>
  );
}
