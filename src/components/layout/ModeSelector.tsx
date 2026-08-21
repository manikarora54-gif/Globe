"use client";
import { useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import type { GlobeMode } from "@/data/types";
import { cn } from "@/lib/utils";
import {
  Globe2, History, Users, TrendingUp, Languages, CloudSun, Mountain, Swords, Crown, Ship,
} from "lucide-react";

const MODES: { id: GlobeMode; label: string; icon: React.ElementType; live: boolean }[] = [
  { id: "explore", label: "Explore", icon: Globe2, live: true },
  { id: "history", label: "History", icon: History, live: true },
  { id: "population", label: "Population", icon: Users, live: true },
  { id: "economy", label: "Economy", icon: TrendingUp, live: true },
  { id: "languages", label: "Languages", icon: Languages, live: false },
  { id: "climate", label: "Climate", icon: CloudSun, live: false },
  { id: "geography", label: "Geography", icon: Mountain, live: false },
  { id: "conflict", label: "Conflict", icon: Swords, live: false },
  { id: "empires", label: "Empires", icon: Crown, live: false },
  { id: "trade", label: "Trade", icon: Ship, live: false },
];

export function ModeSelector() {
  const mode = useAppStore((s) => s.mode);
  const setMode = useAppStore((s) => s.setMode);
  const setHistoryMode = useAppStore((s) => s.setHistoryMode);
  const [comingSoon, setComingSoon] = useState<string | null>(null);

  const handleClick = (m: (typeof MODES)[number]) => {
    if (!m.live) {
      setComingSoon(m.label);
      setTimeout(() => setComingSoon(null), 1800);
      return;
    }
    setHistoryMode(m.id === "history");
    setMode(m.id);
  };

  return (
    <div className="relative">
      <div className="flex items-center gap-1 overflow-x-auto scrollbar-none rounded-full glass-panel px-1.5 py-1.5">
        {MODES.map((m) => {
          const Icon = m.icon;
          const active = mode === m.id;
          return (
            <button
              key={m.id}
              onClick={() => handleClick(m)}
              title={m.live ? m.label : `${m.label} (coming soon)`}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                active
                  ? "bg-sky-400/90 text-slate-950"
                  : m.live
                    ? "text-neutral-300 hover:bg-white/10"
                    : "text-neutral-500 hover:bg-white/5"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{m.label}</span>
              {!m.live && <span className="hidden text-[9px] uppercase tracking-wide text-neutral-500 md:inline">soon</span>}
            </button>
          );
        })}
      </div>
      {comingSoon && (
        <div className="absolute -bottom-10 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md bg-black/90 px-3 py-1.5 text-xs text-white shadow-lg animate-fade-in-up">
          {comingSoon} mode is coming soon
        </div>
      )}
    </div>
  );
}
