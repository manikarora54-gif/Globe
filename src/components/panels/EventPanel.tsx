"use client";
import { X, Users, Link2 } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { getEventById } from "@/data/events";
import { getCountryByNumericId } from "@/data/countries";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { yearLabel } from "@/lib/utils";

const CATEGORY_LABEL: Record<string, string> = {
  war: "War", revolution: "Revolution", political: "Political", scientific: "Scientific",
  cultural: "Cultural", economic: "Economic", "natural-disaster": "Natural Disaster",
  exploration: "Exploration", invention: "Invention", independence: "Independence",
  treaty: "Treaty", migration: "Migration", religion: "Religion", technology: "Technology",
};

export function EventPanel() {
  const eventId = useAppStore((s) => s.selectedEventId);
  const closePanel = useAppStore((s) => s.closePanel);
  const selectCountry = useAppStore((s) => s.selectCountry);
  const selectEvent = useAppStore((s) => s.selectEvent);
  const flyTo = useAppStore((s) => s.flyTo);
  const openAtlasAI = useAppStore((s) => s.openAtlasAI);

  if (!eventId) return null;
  const event = getEventById(eventId);
  if (!event) return null;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3 border-b border-white/10 p-4">
        <div>
          <Badge variant="accent">{CATEGORY_LABEL[event.category] ?? event.category}</Badge>
          <h2 className="mt-2 text-lg font-semibold leading-tight text-white">{event.title}</h2>
          <p className="mt-0.5 text-xs text-neutral-500">
            {yearLabel(event.year)}
            {event.endYear ? ` – ${yearLabel(event.endYear)}` : ""} · {event.location}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Button size="icon" variant="ghost" onClick={openAtlasAI} title="Ask Atlas AI about this event" aria-label="Ask Atlas AI about this event">
            <span className="text-sky-400">✦</span>
          </Button>
          <Button size="icon" variant="ghost" onClick={closePanel} aria-label="Close panel">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="space-y-4 p-4">
          <p className="text-sm leading-relaxed text-neutral-300">{event.description}</p>

          {event.relatedPeople.length > 0 && (
            <div>
              <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500">
                <Users className="h-3.5 w-3.5" /> Key figures
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {event.relatedPeople.map((p) => (
                  <Badge key={p} variant="outline">
                    {p}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <div>
            <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500">Countries involved</h4>
            <div className="space-y-1.5">
              {event.countryIds.map((id) => {
                const c = getCountryByNumericId(id);
                if (!c) return null;
                return (
                  <button
                    key={id}
                    onClick={() => {
                      flyTo(c.capitalLocation.lat, c.capitalLocation.lng, 1.2);
                      selectCountry(id);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg bg-white/5 px-3 py-2 text-left text-sm hover:bg-white/10"
                  >
                    {c.flagEmoji} {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          {event.relatedEventIds.length > 0 && (
            <div>
              <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500">
                <Link2 className="h-3.5 w-3.5" /> Connected events
              </h4>
              <div className="space-y-1.5">
                {event.relatedEventIds.map((relId) => {
                  const relEvent = getEventById(relId);
                  if (!relEvent) return null;
                  return (
                    <button
                      key={relId}
                      onClick={() => selectEvent(relId)}
                      className="flex w-full items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-left text-sm hover:bg-white/10"
                    >
                      <span>{relEvent.title}</span>
                      <span className="text-xs text-neutral-500">{yearLabel(relEvent.year)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <p className="pt-2 text-[11px] text-neutral-600">Sources: {event.sources.join(", ")}</p>
        </div>
      </ScrollArea>
    </div>
  );
}
