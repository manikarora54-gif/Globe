"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import GlobeGL, { type GlobeMethods } from "react-globe.gl";
import { feature } from "topojson-client";
import { geoCentroid } from "d3-geo";
import { useAppStore } from "@/store/useAppStore";
import { dataProvider } from "@/lib/data-provider";
import { getCountryByNumericId } from "@/data/countries";

interface CountryFeature {
  type: "Feature";
  id: string;
  properties: { name: string };
  geometry: { type: string; coordinates: unknown };
}

const SUPPORTED_IDS = new Set([
  "276", "356", "840", "826", "250", "156", "392", "643", "380", "724",
]);

// Screen-space label decluttering: rather than a fixed population cutoff,
// labels are placed greedily (biggest population first, selected country
// always first) and skipped if their estimated footprint would overlap an
// already-placed label's projected screen position. This naturally adapts to
// zoom level (more labels fit once zoomed in) and to viewport size (a
// smaller canvas on mobile fits fewer before colliding) with no manual
// per-breakpoint tuning.
const LABEL_PADDING_PX = 10;

function labelRadiusPx(name: string) {
  return 14 + name.length * 3;
}

function angularDistanceDeg(lat1: number, lng1: number, lat2: number, lng2: number) {
  const toRad = Math.PI / 180;
  const p1 = lat1 * toRad;
  const p2 = lat2 * toRad;
  const dp = (lat2 - lat1) * toRad;
  const dl = (lng2 - lng1) * toRad;
  const a = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 180) / Math.PI;
}

function buildStarfield(count = 2200, radius = 800) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = radius * (0.6 + Math.random() * 0.4);
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.7,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.8,
  });
  const points = new THREE.Points(geometry, material);
  points.name = "starfield";
  return points;
}

function populationColor(pop: number) {
  const t = Math.min(1, Math.log10(pop) / Math.log10(1_500_000_000));
  const hue = 260 - t * 220; // purple (low) -> orange/red (high)
  return `hsla(${hue}, 85%, 55%, 0.85)`;
}

function gdpColor(gdpPerCapita: number) {
  const t = Math.min(1, gdpPerCapita / 90_000);
  const hue = 200 - t * 160; // blue (low) -> green/gold (high)
  return `hsla(${hue}, 80%, 50%, 0.85)`;
}

export default function GlobeCanvas() {
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState({ width: 800, height: 600 });
  const [countries, setCountries] = useState<CountryFeature[]>([]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [visibleLabelIds, setVisibleLabelIds] = useState<Set<string>>(new Set());
  const initialized = useRef(false);
  const lastZoomCheck = useRef(0);

  const mode = useAppStore((s) => s.mode);
  const year = useAppStore((s) => s.year);
  const historyMode = useAppStore((s) => s.historyMode);
  const selectedCountryId = useAppStore((s) => s.selectedCountryId);
  const flyToTarget = useAppStore((s) => s.flyToTarget);
  const selectCountry = useAppStore((s) => s.selectCountry);
  const selectEvent = useAppStore((s) => s.selectEvent);
  const flyTo = useAppStore((s) => s.flyTo);

  // Responsive sizing
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        setDims({ width: entry.contentRect.width, height: entry.contentRect.height });
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Load country borders
  useEffect(() => {
    fetch("/data/countries-50m.json")
      .then((res) => res.json())
      .then((topo) => {
        const geo = feature(topo, topo.objects.countries) as unknown as {
          features: CountryFeature[];
        };
        setCountries(geo.features.filter((f) => f.id !== "010")); // drop Antarctica
      })
      .catch(() => setCountries([]));
  }, []);

  // Initial camera + starfield + autorotate
  useEffect(() => {
    const g = globeRef.current;
    if (!g || initialized.current) return;
    initialized.current = true;
    g.pointOfView({ lat: 20, lng: 10, altitude: 2.4 }, 0);
    const controls = g.controls();
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.35;
    controls.enableDamping = true;
    controls.minDistance = 130;
    controls.maxDistance = 600;
    g.scene().add(buildStarfield());
    g.renderer().setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  }, [countries]);

  // Fly-to handling (search selection, etc.)
  useEffect(() => {
    if (!flyToTarget || !globeRef.current) return;
    const controls = globeRef.current.controls();
    controls.autoRotate = false;
    globeRef.current.pointOfView(
      { lat: flyToTarget.lat, lng: flyToTarget.lng, altitude: flyToTarget.altitude ?? 1.4 },
      1400
    );
  }, [flyToTarget]);

  const countryLabelInfo = useMemo(
    () =>
      countries.map((f) => {
        const flagship = getCountryByNumericId(f.id);
        const overview = flagship ? undefined : dataProvider.getCountryOverview(f.id);
        const [lng, lat] = geoCentroid(f as unknown as Parameters<typeof geoCentroid>[0]);
        return {
          id: f.id,
          lat,
          lng,
          name: flagship?.name ?? overview?.name ?? f.properties.name,
          population: flagship?.population ?? overview?.population ?? 0,
        };
      }),
    [countries]
  );

  const recomputeVisibleLabels = useCallback(() => {
    const g = globeRef.current;
    if (!g || countryLabelInfo.length === 0) return;
    const pov = g.pointOfView();
    const { width, height } = dims;

    const candidates = countryLabelInfo
      .filter((c) => angularDistanceDeg(pov.lat, pov.lng, c.lat, c.lng) <= 90)
      .map((c) => {
        const { x, y } = g.getScreenCoords(c.lat, c.lng, 0.011);
        return { ...c, x, y };
      })
      .filter((c) => c.x >= 0 && c.x <= width && c.y >= 0 && c.y <= height)
      .sort((a, b) => {
        if (a.id === selectedCountryId) return -1;
        if (b.id === selectedCountryId) return 1;
        return b.population - a.population;
      });

    const placed: { x: number; y: number; r: number }[] = [];
    const accepted = new Set<string>();
    for (const c of candidates) {
      const r = labelRadiusPx(c.name);
      const collides = placed.some((p) => {
        const dx = p.x - c.x;
        const dy = p.y - c.y;
        return dx * dx + dy * dy < (p.r + r + LABEL_PADDING_PX) ** 2;
      });
      if (!collides) {
        placed.push({ x: c.x, y: c.y, r });
        accepted.add(c.id);
      }
    }
    setVisibleLabelIds(accepted);
  }, [countryLabelInfo, dims, selectedCountryId]);

  const handleZoom = useCallback(() => {
    const now = Date.now();
    if (now - lastZoomCheck.current < 150) return;
    lastZoomCheck.current = now;
    recomputeVisibleLabels();
  }, [recomputeVisibleLabels]);

  // Recompute decluttered labels whenever the candidate set or viewport changes
  // (e.g. the initial load, or a tablet/phone rotating between orientations),
  // and on a steady interval regardless — the continuous autoRotate-driven
  // camera motion doesn't reliably keep re-triggering onZoom's listener in
  // practice, so without this the label set goes stale as the globe keeps
  // turning (some countries' labels rotate out of view with nothing new
  // revealed to replace them).
  useEffect(() => {
    recomputeVisibleLabels();
    const interval = setInterval(recomputeVisibleLabels, 400);
    return () => clearInterval(interval);
  }, [recomputeVisibleLabels]);

  const handlePolygonClick = useCallback(
    (polygon: object) => {
      const f = polygon as CountryFeature;
      const country = getCountryByNumericId(f.id);
      const controls = globeRef.current?.controls();
      if (controls) controls.autoRotate = false;
      if (country) {
        flyTo(country.capitalLocation.lat, country.capitalLocation.lng, 1.2);
      }
      selectCountry(f.id);
    },
    [selectCountry, flyTo]
  );

  const eventsForYear = useMemo(() => {
    if (!historyMode) return [];
    return dataProvider.getAllEvents().filter((e) => Math.abs(e.year - year) <= 15);
  }, [historyMode, year]);

  const citiesForSelected = useMemo(() => {
    if (!selectedCountryId) return [];
    return dataProvider.getCitiesForCountry(selectedCountryId);
  }, [selectedCountryId]);

  const capColor = useCallback(
    (polygon: object) => {
      const f = polygon as CountryFeature;
      const isSelected = f.id === selectedCountryId;
      const isHovered = f.id === hoveredId;
      const isSupported = SUPPORTED_IDS.has(f.id);

      if (mode === "population") {
        const pop = getCountryByNumericId(f.id)?.population ?? dataProvider.getCountryOverview(f.id)?.population;
        if (pop === undefined) return "rgba(120,130,150,0.12)";
        const color = populationColor(pop);
        return isSelected ? color.replace("0.85", "1") : color;
      }
      if (mode === "economy") {
        const country = getCountryByNumericId(f.id);
        if (!country) return "rgba(120,130,150,0.12)";
        const color = gdpColor(country.economy.gdpPerCapitaUsd);
        return isSelected ? color.replace("0.85", "1") : color;
      }

      if (isSelected) return "rgba(56,189,248,0.85)";
      if (isHovered) return "rgba(148,197,255,0.55)";
      if (isSupported) return "rgba(90,140,200,0.28)";
      return "rgba(90,110,140,0.16)";
    },
    [selectedCountryId, hoveredId, mode]
  );

  const strokeColor = useCallback(
    (polygon: object) => {
      const f = polygon as CountryFeature;
      if (f.id === selectedCountryId) return "rgba(226,247,255,0.95)";
      if (f.id === hoveredId) return "rgba(200,225,255,0.7)";
      return "rgba(255,255,255,0.18)";
    },
    [selectedCountryId, hoveredId]
  );

  const altitude = useCallback(
    (polygon: object) => {
      const f = polygon as CountryFeature;
      if (f.id === selectedCountryId) return 0.02;
      if (f.id === hoveredId) return 0.012;
      return 0.006;
    },
    [selectedCountryId, hoveredId]
  );

  const globeMaterial = useMemo(
    () =>
      new THREE.MeshPhongMaterial({
        color: new THREE.Color("#0a1730"),
        shininess: 8,
        specular: new THREE.Color("#1a3a66"),
      }),
    []
  );

  const polygonSideColor = useCallback(() => "rgba(10,20,40,0.25)", []);
  const polygonLabel = useCallback((polygon: object) => {
    const f = polygon as CountryFeature;
    const c = getCountryByNumericId(f.id);
    const overview = c ? undefined : dataProvider.getCountryOverview(f.id);
    const flag = c?.flagEmoji ?? overview?.flagEmoji;
    const capital = c?.capital ?? overview?.capital;
    return `<div style="
        background: rgba(10,14,24,0.92); border:1px solid rgba(255,255,255,0.12);
        padding:8px 12px; border-radius:8px; color:#f5f6fa; font-family:inherit;
        font-size:12.5px; max-width:220px;">
        <div style="font-weight:600; font-size:13.5px;">${flag ? `${flag} ` : ""}${f.properties.name}</div>
        ${capital ? `<div style="opacity:0.7; margin-top:2px;">Capital: ${capital}</div>` : `<div style="opacity:0.55; margin-top:2px;">Click to select</div>`}
      </div>`;
  }, []);
  const handlePolygonHover = useCallback(
    (polygon: object | null) => setHoveredId(polygon ? (polygon as CountryFeature).id : null),
    []
  );
  const labelLat = useCallback((d: object) => (d as { lat: number }).lat, []);
  const labelLng = useCallback((d: object) => (d as { lng: number }).lng, []);
  const labelText = useCallback((d: object) => {
    // three-globe's bundled label font lacks glyphs for many accented Latin
    // characters (renders as "?"); strip diacritics for the 3D label only —
    // the 2D UI (panels, search, tooltips) always shows the real spelling.
    return (d as { name: string }).name.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }, []);
  const labelColor = useCallback(() => "rgba(255,255,255,0.75)", []);
  const pointLat = useCallback((d: object) => (d as { lat: number }).lat, []);
  const pointLng = useCallback((d: object) => (d as { lng: number }).lng, []);
  const pointColor = useCallback(() => "#fbbf24", []);
  const pointRadius = useCallback(
    (d: object) => Math.max(0.25, Math.min(0.6, (d as { population: number }).population / 40_000_000)),
    []
  );
  const pointLabel = useCallback((d: object) => {
    const city = d as { name: string; population: number; isCapital: boolean };
    return `<div style="background: rgba(10,14,24,0.92); border:1px solid rgba(255,255,255,0.12); padding:6px 10px; border-radius:8px; color:#f5f6fa; font-size:12px;">
      <b>${city.name}</b>${city.isCapital ? " · Capital" : ""}<br/>Population: ${city.population.toLocaleString()}
    </div>`;
  }, []);
  const ringLat = useCallback((d: object) => (d as { lat: number }).lat, []);
  const ringLng = useCallback((d: object) => (d as { lng: number }).lng, []);
  const ringColor = useCallback(() => (t: number) => `rgba(251,146,60,${1 - t})`, []);
  const noop = useCallback(() => {}, []);

  const visibleLabels = useMemo(
    () => countryLabelInfo.filter((c) => visibleLabelIds.has(c.id)),
    [countryLabelInfo, visibleLabelIds]
  );

  return (
    <div ref={containerRef} className="h-full w-full">
      <GlobeGL
        ref={globeRef}
        rendererConfig={{ antialias: false, powerPreference: "high-performance", precision: "lowp" }}
        width={dims.width}
        height={dims.height}
        backgroundColor="rgba(0,0,0,0)"
        globeMaterial={globeMaterial}
        showAtmosphere
        atmosphereColor="#4fa3ff"
        atmosphereAltitude={0.22}
        polygonsData={countries}
        polygonCapColor={capColor}
        polygonSideColor={polygonSideColor}
        polygonStrokeColor={strokeColor}
        polygonAltitude={altitude}
        polygonsTransitionDuration={250}
        polygonLabel={polygonLabel}
        onPolygonHover={handlePolygonHover}
        onPolygonClick={handlePolygonClick}
        onZoom={handleZoom}
        labelsData={visibleLabels}
        labelLat={labelLat}
        labelLng={labelLng}
        labelText={labelText}
        labelSize={1.1}
        labelColor={labelColor}
        labelDotRadius={0.3}
        labelResolution={2}
        labelAltitude={0.011}
        pointsData={citiesForSelected}
        pointLat={pointLat}
        pointLng={pointLng}
        pointColor={pointColor}
        pointAltitude={0.015}
        pointRadius={pointRadius}
        pointLabel={pointLabel}
        ringsData={eventsForYear}
        ringLat={ringLat}
        ringLng={ringLng}
        ringColor={ringColor}
        ringMaxRadius={2.2}
        ringPropagationSpeed={2}
        ringRepeatPeriod={1400}
        onLabelClick={noop}
      />
      {historyMode && eventsForYear.length > 0 && (
        <EventMarkersOverlay events={eventsForYear} onSelect={selectEvent} />
      )}
    </div>
  );
}

function EventMarkersOverlay({
  events,
  onSelect,
}: {
  events: ReturnType<typeof dataProvider.getAllEvents>;
  onSelect: (id: string) => void;
}) {
  // Lightweight accessible list layered over the canvas for keyboard/AT users;
  // the visual rings on the globe are the primary affordance for sighted users.
  return (
    <div className="sr-only" aria-live="polite">
      {events.map((e) => (
        <button key={e.id} onClick={() => onSelect(e.id)}>
          {e.title} ({e.year})
        </button>
      ))}
    </div>
  );
}
