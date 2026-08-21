"use client";
import { useAppStore } from "@/store/useAppStore";
import { CountryPanel } from "@/components/panels/CountryPanel";
import { CityPanel } from "@/components/panels/CityPanel";
import { EventPanel } from "@/components/panels/EventPanel";
import { AtlasAIPanel } from "@/components/panels/AtlasAIPanel";
import { cn } from "@/lib/utils";

export function PanelDock() {
  const activePanel = useAppStore((s) => s.activePanel);
  const open = activePanel !== null;

  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-end",
        "md:inset-y-0 md:right-0 md:left-auto md:items-stretch"
      )}
    >
      <div
        className={cn(
          "pointer-events-auto w-full overflow-hidden rounded-t-2xl glass-panel shadow-2xl transition-transform duration-300 ease-out",
          "max-h-[78vh] md:max-h-none md:h-full md:w-[420px] md:rounded-t-none md:rounded-l-2xl",
          open ? "translate-y-0 md:translate-x-0" : "translate-y-full md:translate-y-0 md:translate-x-full"
        )}
      >
        <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-white/20 md:hidden" />
        <div className="h-[calc(78vh-8px)] md:h-full">
          {activePanel === "country" && <CountryPanel />}
          {activePanel === "city" && <CityPanel />}
          {activePanel === "event" && <EventPanel />}
          {activePanel === "atlas-ai" && <AtlasAIPanel />}
        </div>
      </div>
    </div>
  );
}
