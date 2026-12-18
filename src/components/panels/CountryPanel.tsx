"use client";
import { useState } from "react";
import { X, MapPin, ArrowRight, Plane } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { getCountryByNumericId } from "@/data/countries";
import { dataProvider } from "@/lib/data-provider";
import countryNames from "@/data/country-names.json";
import type { VisaStatus } from "@/data/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCurrency, formatNumber, yearLabel } from "@/lib/utils";

const VISA_STATUS_DISPLAY: Record<VisaStatus, { label: string; className: string }> = {
  home: { label: "Home country", className: "border-transparent bg-white/10 text-neutral-300" },
  "freedom-of-movement": { label: "Freedom of movement", className: "border-transparent bg-emerald-500/20 text-emerald-300" },
  "visa-free": { label: "Visa-free", className: "border-transparent bg-emerald-500/20 text-emerald-300" },
  "eta-required": { label: "eTA required (online, pre-travel)", className: "border-transparent bg-sky-500/20 text-sky-300" },
  "e-visa": { label: "e-Visa required", className: "border-transparent bg-amber-500/20 text-amber-300" },
  "visa-on-arrival": { label: "Visa on arrival", className: "border-transparent bg-orange-500/20 text-orange-300" },
  "visa-required": { label: "Visa required", className: "border-transparent bg-rose-500/20 text-rose-300" },
};

function VisaTab({ destinationId }: { destinationId: string }) {
  const travelerPassportId = useAppStore((s) => s.travelerPassportId);
  const setTravelerPassportId = useAppStore((s) => s.setTravelerPassportId);
  const passports = dataProvider.getSupportedPassports();
  const destinationInfo = dataProvider.getVisaDestinationInfo(destinationId);
  const requirement = travelerPassportId ? dataProvider.getVisaRequirement(destinationId, travelerPassportId) : undefined;
  const selectedPassportCountry = travelerPassportId ? getCountryByNumericId(travelerPassportId) : undefined;

  return (
    <div className="space-y-4">
      <div>
        <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500">
          Traveling on a passport from
        </h4>
        <Select value={travelerPassportId ?? undefined} onValueChange={setTravelerPassportId}>
          <SelectTrigger>
            <SelectValue placeholder="Choose your passport country…" />
          </SelectTrigger>
          <SelectContent>
            {passports.map((p) => {
              const c = getCountryByNumericId(p.id);
              if (!c) return null;
              return (
                <SelectItem key={p.id} value={p.id}>
                  {c.flagEmoji} {c.name}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </div>

      {!travelerPassportId && (
        <p className="rounded-lg border border-dashed border-white/15 p-3 text-xs text-neutral-400">
          Pick a passport country above to see visa requirements for traveling there.
        </p>
      )}

      {travelerPassportId && requirement && (
        <div className="rounded-lg bg-white/5 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-sm text-neutral-300">
              <Plane className="h-3.5 w-3.5 text-sky-400" />
              {selectedPassportCountry?.flagEmoji} {selectedPassportCountry?.name} passport
            </span>
            <Badge className={VISA_STATUS_DISPLAY[requirement.status].className}>
              {VISA_STATUS_DISPLAY[requirement.status].label}
            </Badge>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Stat label="Processing time" value={requirement.processingTime} />
            <Stat
              label="Typical max stay"
              value={requirement.maxStayDays ? `${requirement.maxStayDays} days` : "—"}
            />
          </div>
          {requirement.notes && <p className="mt-2 text-xs text-neutral-400">{requirement.notes}</p>}
        </div>
      )}

      {travelerPassportId && !requirement && (
        <p className="rounded-lg border border-dashed border-white/15 p-3 text-xs text-neutral-400">
          No specific visa data available for this passport/destination combination yet.
        </p>
      )}

      {destinationInfo && (
        <>
          <Section title="Visa types offered" items={destinationInfo.visaTypesOffered} />
          <Section title="Typical required documents" items={destinationInfo.documentChecklist} />
          {destinationInfo.notes && <p className="text-xs text-neutral-400">{destinationInfo.notes}</p>}
        </>
      )}

      <p className="rounded-lg border border-dashed border-white/15 p-3 text-[11px] text-neutral-500">
        General guidance only, based on widely published visa policies — not legal advice, and not a substitute
        for checking the destination country&apos;s embassy, consulate, or official government site. Visa rules
        change often; always verify before booking travel.
      </p>
    </div>
  );
}

const RELATIONSHIP_LABEL: Record<string, string> = {
  border: "Border",
  trade: "Trade",
  alliance: "Alliance",
  "historical-conflict": "Historical Conflict",
  diplomatic: "Diplomatic",
  cultural: "Cultural",
  "colonial-history": "Colonial History",
};

function Section({ title, items }: { title: string; items: (string | undefined | null)[] }) {
  const filtered = items.filter(Boolean) as string[];
  if (filtered.length === 0) return null;
  return (
    <div>
      <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500">{title}</h4>
      <div className="flex flex-wrap gap-1.5">
        {filtered.map((item) => (
          <Badge key={item} variant="outline">
            {item}
          </Badge>
        ))}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-white/5 p-3">
      <div className="text-[11px] uppercase tracking-wide text-neutral-500">{label}</div>
      <div className="mt-0.5 text-sm font-semibold text-white">{value}</div>
    </div>
  );
}

export function CountryPanel() {
  const countryId = useAppStore((s) => s.selectedCountryId);
  const closePanel = useAppStore((s) => s.closePanel);
  const selectCountry = useAppStore((s) => s.selectCountry);
  const setHistoryMode = useAppStore((s) => s.setHistoryMode);
  const setYear = useAppStore((s) => s.setYear);
  const flyTo = useAppStore((s) => s.flyTo);
  const openAtlasAI = useAppStore((s) => s.openAtlasAI);
  const [tab, setTab] = useState("overview");

  if (!countryId) return null;
  const country = getCountryByNumericId(countryId);
  const fallbackName = (countryNames as Record<string, string>)[countryId];

  if (!country) {
    return (
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-white/10 p-4">
          <h2 className="text-lg font-semibold">{fallbackName ?? "Unknown territory"}</h2>
          <Button size="icon" variant="ghost" onClick={closePanel} aria-label="Close panel">
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex-1 p-6 text-sm text-neutral-400">
          <p>
            {fallbackName ?? "This territory"} doesn&apos;t have its own sovereign profile in World Atlas — it&apos;s
            a dependent territory, disputed area, or uninhabited region rather than a UN-recognized country, so
            there&apos;s no government/economy data of its own to show.
          </p>
        </div>
      </div>
    );
  }

  const cities = dataProvider.getCitiesForCountry(country.id);
  const events = dataProvider.getEventsForCountry(country.id);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3 border-b border-white/10 p-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl leading-none">{country.flagEmoji}</span>
            <h2 className="text-lg font-semibold text-white">{country.name}</h2>
          </div>
          <p className="mt-0.5 text-xs text-neutral-500">{country.officialName}</p>
        </div>
        <div className="flex items-center gap-1">
          <Button size="icon" variant="ghost" onClick={openAtlasAI} title="Ask Atlas AI about this country" aria-label="Ask Atlas AI about this country">
            <span className="text-sky-400">✦</span>
          </Button>
          <Button size="icon" variant="ghost" onClick={closePanel} aria-label="Close panel">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="geography">Geography</TabsTrigger>
              <TabsTrigger value="people">People</TabsTrigger>
              <TabsTrigger value="economy">Economy</TabsTrigger>
              <TabsTrigger value="government">Government</TabsTrigger>
              <TabsTrigger value="culture">Culture</TabsTrigger>
              <TabsTrigger value="travel">Travel</TabsTrigger>
              <TabsTrigger value="visa">Visa</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-4">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
                <Stat label="Continent" value={country.continent} />
                <Stat label="Population" value={`${formatNumber(country.population)} (${country.populationYear})`} />
                <Stat label="Area" value={`${country.area.toLocaleString()} km²`} />
                <Stat label="Currency" value={`${country.currency.name} (${country.currency.symbol})`} />
                <Stat label="Government" value={country.government} />
                <Stat label="Calling code" value={country.callingCode} />
                <Stat label="Internet TLD" value={country.tld} />
              </div>
              <Section title="Official languages" items={country.languages} />
              <Section title="Time zones" items={country.timezones} />
              <Section title="International organizations" items={country.internationalOrgs} />

              {cities.length > 0 && (
                <div>
                  <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500">Major cities</h4>
                  <div className="space-y-1.5">
                    {cities.map((city) => (
                      <button
                        key={city.id}
                        onClick={() => {
                          flyTo(city.lat, city.lng, 0.7);
                          useAppStore.getState().selectCity(city.id);
                        }}
                        className="flex w-full items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-left text-sm hover:bg-white/10"
                      >
                        <span className="flex items-center gap-2">
                          <MapPin className="h-3.5 w-3.5 text-sky-400" />
                          {city.name}
                          {city.isCapital && <Badge variant="accent">Capital</Badge>}
                        </span>
                        <span className="text-xs text-neutral-500">{formatNumber(city.population)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {events.length > 0 && (
                <div>
                  <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500">Key historical events</h4>
                  <div className="space-y-1.5">
                    {events.slice(0, 5).map((e) => (
                      <button
                        key={e.id}
                        onClick={() => {
                          setHistoryMode(true);
                          setYear(e.year);
                          useAppStore.getState().selectEvent(e.id);
                        }}
                        className="flex w-full items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-left text-sm hover:bg-white/10"
                      >
                        <span>{e.title}</span>
                        <span className="text-xs text-neutral-500">{yearLabel(e.year)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {country.relationships.length > 0 && (
                <div>
                  <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500">Relationships</h4>
                  <div className="space-y-2">
                    {country.relationships.map((rel) => {
                      const other = getCountryByNumericId(rel.countryId);
                      if (!other) return null;
                      return (
                        <button
                          key={rel.countryId}
                          onClick={() => selectCountry(rel.countryId)}
                          className="w-full rounded-lg bg-white/5 p-3 text-left hover:bg-white/10"
                        >
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-sm font-medium text-white">
                              {other.flagEmoji} {other.name}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5 text-neutral-500" />
                          </div>
                          <div className="mt-1 flex flex-wrap gap-1">
                            {rel.types.map((t) => (
                              <Badge key={t} variant="accent">
                                {RELATIONSHIP_LABEL[t] ?? t}
                              </Badge>
                            ))}
                          </div>
                          <p className="mt-1.5 text-xs text-neutral-400">{rel.description}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <p className="pt-2 text-[11px] text-neutral-600">
                Sources: {country.sources.join(", ")}
              </p>
            </TabsContent>

            <TabsContent value="geography" className="space-y-4">
              <div className="grid grid-cols-1 gap-2">
                <Stat label="Terrain" value={country.geography.terrain} />
                <Stat label="Climate" value={country.geography.climate} />
                {country.geography.coastlineKm !== null && (
                  <Stat label="Coastline" value={`${country.geography.coastlineKm.toLocaleString()} km`} />
                )}
              </div>
              <Section title="Major rivers" items={country.geography.majorRivers} />
              <Section title="Mountains" items={country.geography.mountains} />
              <Section title="Lakes" items={country.geography.lakes} />
              <Section title="Natural resources" items={country.geography.naturalResources} />
              <Section
                title="Neighboring countries"
                items={country.neighbors.map(
                  (id) => getCountryByNumericId(id)?.name ?? countryNames[id as keyof typeof countryNames]
                )}
              />
            </TabsContent>

            <TabsContent value="people" className="space-y-4">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <Stat label="Population" value={`${formatNumber(country.population)} (${country.populationYear})`} />
                <Stat label="Density" value={`${country.people.populationDensity}/km²`} />
                <Stat label="Urbanization" value={`${country.people.urbanizationPct}%`} />
              </div>
              <p className="text-sm leading-relaxed text-neutral-300">{country.people.note}</p>
              <p className="text-[11px] text-neutral-600">
                Detailed ethnic/demographic breakdowns are omitted where reliable, up-to-date public data isn&apos;t available.
              </p>
            </TabsContent>

            <TabsContent value="economy" className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <Stat label="GDP" value={`${formatCurrency(country.economy.gdpUsd)} (${country.economy.gdpYear})`} />
                <Stat label="GDP per capita" value={`$${country.economy.gdpPerCapitaUsd.toLocaleString()}`} />
              </div>
              <Section title="Major industries" items={country.economy.majorIndustries} />
              <Section title="Exports" items={country.economy.exports} />
              <Section title="Imports" items={country.economy.imports} />
              <Section title="Major trading partners" items={country.economy.tradingPartners} />
            </TabsContent>

            <TabsContent value="government" className="space-y-4">
              <div className="grid grid-cols-1 gap-2">
                <Stat label="Government" value={country.government} />
                {country.headOfState && <Stat label="Head of state" value={country.headOfState} />}
                {country.headOfGovernment && <Stat label="Head of government" value={country.headOfGovernment} />}
                <Stat label="Capital" value={country.capital} />
              </div>
              <Section title="International organizations" items={country.internationalOrgs} />
            </TabsContent>

            <TabsContent value="culture" className="space-y-4">
              <Section title="Food" items={country.culture.food} />
              <Section title="Music" items={country.culture.music} />
              <Section title="Literature & art" items={country.culture.literatureArt} />
              <Section title="Festivals" items={country.culture.festivals} />
              <Section title="Sports" items={country.culture.sports} />
              <Section title="Landmarks" items={country.culture.landmarks} />
            </TabsContent>

            <TabsContent value="travel" className="space-y-4">
              <Section title="UNESCO World Heritage Sites" items={country.travel.unescoSites} />
              <Section title="National parks" items={country.travel.nationalParks} />
              <Section title="Popular destinations" items={country.travel.popularDestinations} />
            </TabsContent>

            <TabsContent value="visa">
              <VisaTab destinationId={country.id} />
            </TabsContent>
          </Tabs>
        </div>
      </ScrollArea>
    </div>
  );
}
