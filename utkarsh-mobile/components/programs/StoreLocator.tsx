"use client";

import { useMemo, useState, type FormEvent, type MouseEvent } from "react";
import { useSearchParams } from "next/navigation";
import { STORES, SERVICE_LABEL, milesBetween, type Store } from "@/lib/data/stores";
import { checkCoverage } from "@/lib/data/coverage";
import { onlyDigits } from "@/lib/data/test-values";
import { toast } from "@/lib/store";
import { EmptyState } from "@/components/ui/Layout";
import { TextField, TestValue } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Feedback";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "./Check";
import { StoreMap, type MapOrigin, type MapPin } from "./StoreMap";
import { stateName } from "./local-data";
import shared from "./Shared.module.css";
import s from "./Stores.module.css";

type Service = Store["services"][number];
type Kind = Store["kind"];
const SERVICES = Object.keys(SERVICE_LABEL) as Service[];
const KINDS: Kind[] = ["UtkarshMobile store", "Authorized retailer"];
const NEAR_MILES = 50;

interface Search {
  query: string;
  origin: (MapOrigin & { kind: "zip" | "city"; sub: string }) | null;
  notFound: string | null;
  error: string | null;
}

const NO_SEARCH: Search = { query: "", origin: null, notFound: null, error: null };

/** Pure: turns a ZIP or a city name into an origin. */
function resolve(raw: string): Search {
  const query = raw.trim();
  if (!query) return NO_SEARCH;
  if (/^\d+$/.test(query)) {
    const cov = checkCoverage(query);
    if (!cov) return { ...NO_SEARCH, query, error: "ZIP codes are 5 digits, for example 78701." };
    return { query, origin: { kind: "zip", label: `ZIP ${query}`, sub: `${cov.city}, ${cov.state}`, lat: cov.lat, lon: cov.lon }, notFound: null, error: null };
  }
  const city = query.split(",")[0].trim().toLowerCase();
  const first = STORES.find((x) => x.city.toLowerCase() === city) ?? (city.length >= 3 ? STORES.find((x) => x.city.toLowerCase().startsWith(city)) : undefined);
  if (!first) return { ...NO_SEARCH, query, notFound: query };
  return { query, origin: { kind: "city", label: first.city, sub: stateName(first.state), lat: first.lat, lon: first.lon }, notFound: null, error: null };
}

function fmtMiles(m: number) {
  return m < 10 ? m.toFixed(1) : Math.round(m).toLocaleString("en-US");
}

function fullAddress(x: Store) {
  return `${x.street}, ${x.city}, ${x.state} ${x.zip}`;
}

async function copyAddress(x: Store) {
  const text = fullAddress(x);
  try {
    await navigator.clipboard.writeText(text);
    toast(`Address copied: ${text}`, "success");
  } catch {
    toast(`Couldn't copy in this browser. The address is ${text}.`, "warning");
  }
}

/** Reads ?zip= (must sit inside <Suspense> in page.tsx). */
export function StoreLocatorFromUrl() {
  const zip = useSearchParams().get("zip");
  return <StoreLocator key={zip ?? ""} initialQuery={zip} />;
}

export function StoreLocator({ initialQuery = null }: { initialQuery?: string | null }) {
  const [input, setInput] = useState(initialQuery ?? "");
  const [search, setSearch] = useState<Search>(() => resolve(initialQuery ?? ""));
  const [services, setServices] = useState<Service[]>([]);
  const [kinds, setKinds] = useState<Kind[]>([]);
  const [showFar, setShowFar] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);

  const run = (q: string) => {
    setInput(q);
    setSearch(resolve(q));
    setShowFar(false);
    setSelected(null);
  };

  const filtersOn = services.length > 0 || kinds.length > 0;
  const clearFilters = () => {
    setServices([]);
    setKinds([]);
  };

  const filtered = useMemo(() => STORES.filter((x) => services.every((sv) => x.services.includes(sv)) && (kinds.length === 0 || kinds.includes(x.kind))), [services, kinds]);

  const { near, far, all } = useMemo(() => {
    if (search.notFound) return { near: [] as MapPin[], far: [] as MapPin[], all: [] as MapPin[] };
    if (search.origin) {
      const o = search.origin;
      const sorted = filtered.map((store) => ({ store, miles: milesBetween(o, store) })).sort((a, b) => a.miles - b.miles);
      const pins = sorted.map((x, i) => ({ id: x.store.id, n: i + 1, store: x.store, miles: x.miles }));
      return { near: pins.filter((p) => (p.miles ?? 0) <= NEAR_MILES), far: pins.filter((p) => (p.miles ?? 0) > NEAR_MILES), all: pins };
    }
    const sorted = [...filtered].sort((a, b) => stateName(a.state).localeCompare(stateName(b.state)) || a.city.localeCompare(b.city) || a.name.localeCompare(b.name));
    const pins = sorted.map((store, i) => ({ id: store.id, n: i + 1, store, miles: null }));
    return { near: pins, far: [] as MapPin[], all: pins };
  }, [filtered, search]);

  const origin = search.origin;
  const farOpen = showFar || (origin !== null && near.length === 0);
  const listed = origin ? (farOpen ? all : near) : all;
  const mapPins = origin ? (near.length ? near : all.slice(0, 1)) : all;
  const activeId = hover ?? selected;

  const toggleSelect = (id: string) => setSelected((cur) => (cur === id ? null : id));
  const pickFromMap = (id: string) => {
    setSelected(id);
    if (origin && !near.some((p) => p.id === id)) setShowFar(true);
    window.requestAnimationFrame(() => document.getElementById(`store-${id}`)?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
  };

  let summary: string;
  if (search.notFound) summary = `No stores found for “${search.notFound}”.`;
  else if (!all.length) summary = "No stores match these filters.";
  else if (origin) {
    summary = near.length
      ? `${near.length} ${near.length === 1 ? "store" : "stores"} within ${NEAR_MILES} miles of ${origin.label}${origin.kind === "zip" ? ` (${origin.sub})` : ""}, nearest first.`
      : `No stores within ${NEAR_MILES} miles of ${origin.label}. The nearest are listed below.`;
  } else {
    const states = new Set(all.map((p) => p.store.state)).size;
    summary = `${all.length} ${all.length === 1 ? "store" : "stores"} in ${states} ${states === 1 ? "state" : "states"}, listed by state.`;
  }

  const groups: { state: string; pins: MapPin[] }[] = [];
  if (!origin) {
    for (const p of listed) {
      const g = groups.find((x) => x.state === p.store.state);
      if (g) g.pins.push(p);
      else groups.push({ state: p.store.state, pins: [p] });
    }
  }

  const row = (p: MapPin) => {
    const x = p.store;
    const isSel = selected === p.id;
    const isActive = activeId === p.id;
    return (
      <li
        key={p.id}
        id={`store-${p.id}`}
        className={`${s.row} ${isActive ? s.rowActive : ""} ${isSel ? s.rowSelected : ""}`}
        onMouseEnter={() => setHover(p.id)}
        onMouseLeave={() => setHover(null)}
        onFocus={() => setHover(p.id)}
        onBlur={() => setHover(null)}
        onClick={(e: MouseEvent) => {
          if ((e.target as HTMLElement).closest("a, button")) return;
          toggleSelect(p.id);
        }}
      >
        <button type="button" className={`${s.num} ${x.kind === "UtkarshMobile store" ? s.numStore : ""}`} aria-pressed={isSel} aria-label={`${p.n}. Show ${x.name} on the map`} onClick={() => toggleSelect(p.id)}>
          {p.n}
        </button>
        <div className={s.rowMain}>
          <div className={s.rowHead}>
            <h3 className={s.name}>{x.name}</h3>
            <Badge>
              <span className={`${s.kindDot} ${x.kind === "UtkarshMobile store" ? s.kindFill : ""}`} aria-hidden />
              {x.kind}
            </Badge>
          </div>
          <p className={s.address}>{fullAddress(x)}</p>
          <p className={s.hours}>{x.hours}</p>
          <ul className={s.services} aria-label="Services">
            {x.services.map((sv) => (
              <li key={sv} className={services.includes(sv) ? s.serviceOn : undefined}>
                {SERVICE_LABEL[sv]}
              </li>
            ))}
          </ul>
          <div className={s.rowActions}>
            <a href={`tel:+1${onlyDigits(x.phone)}`} className={shared.textLink}>
              <Icon name="phone" size={16} />
              {x.phone}
            </a>
            <button type="button" className={s.copy} onClick={() => copyAddress(x)}>
              <Icon name="download" size={15} />
              Copy address
            </button>
          </div>
        </div>
        {p.miles !== null && (
          <p className={s.dist}>
            <span className={s.distNum}>{fmtMiles(p.miles)}</span>
            <span className={s.distUnit}>mi</span>
          </p>
        )}
      </li>
    );
  };

  return (
    <div className={s.locator}>
      <form
        className={s.searchForm}
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          run(input);
        }}
        noValidate
      >
        <TextField label="ZIP code or city" placeholder="78701 or Chicago" autoComplete="postal-code" value={input} onChange={(e) => setInput(e.target.value)} error={search.error} />
        <div className={s.searchBtns}>
          <Button type="submit" icon="search">
            Search
          </Button>
          {(origin || search.notFound || search.error) && (
            <Button variant="quiet" onClick={() => run("")}>
              Show all
            </Button>
          )}
        </div>
        <div className={s.searchTest}>
          <TestValue
            values={[
              { value: "78701", label: "78701" },
              { value: "10001", label: "10001" },
              { value: "Chicago", label: "Chicago" },
            ]}
            onUse={run}
          />
        </div>
      </form>

      <div className={s.filters}>
        <div className={s.filterGroup} role="group" aria-label="Filter by service">
          <span className={s.filterLabel}>Services</span>
          <div className={s.chips}>
            {SERVICES.map((sv) => (
              <Chip key={sv} pressed={services.includes(sv)} onClick={() => setServices((cur) => (cur.includes(sv) ? cur.filter((x) => x !== sv) : [...cur, sv]))}>
                {SERVICE_LABEL[sv]}
              </Chip>
            ))}
          </div>
        </div>
        <div className={s.filterGroup} role="group" aria-label="Filter by type of store">
          <span className={s.filterLabel}>Type</span>
          <div className={s.chips}>
            {KINDS.map((k) => (
              <Chip key={k} dot={k === "UtkarshMobile store" ? "fill" : "ring"} pressed={kinds.includes(k)} onClick={() => setKinds((cur) => (cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]))}>
                {k}
              </Chip>
            ))}
          </div>
        </div>
        {filtersOn && (
          <button type="button" className={shared.linkButton} onClick={clearFilters}>
            Clear filters
          </button>
        )}
      </div>

      <p className={s.summary} aria-live="polite">
        <span>{summary}</span>
        <span className={s.sampleNote}>Sample locations</span>
      </p>

      {listed.length === 0 ? (
        <EmptyState
          title={search.notFound ? `No stores in “${search.notFound}” yet` : "No stores match these filters"}
          actions={
            <>
              {filtersOn && <Button onClick={clearFilters}>Clear filters</Button>}
              {(search.notFound || origin) && (
                <Button variant={filtersOn ? "quiet" : "primary"} onClick={() => run("")}>
                  Show all stores
                </Button>
              )}
            </>
          }
        >
          {search.notFound
            ? "We only have sample stores in a few cities. Try a ZIP code to see the nearest ones, or show every store."
            : "No store offers every service you picked. Remove a filter or two to see more."}
        </EmptyState>
      ) : (
        <div className={s.results}>
          <div className={s.listCol}>
            {origin ? (
              <>
                {near.length > 0 && <ol className={s.list}>{near.map(row)}</ol>}
                {far.length > 0 && (
                  <div className={s.far}>
                    {near.length > 0 && (
                      <button type="button" className={s.farToggle} aria-expanded={farOpen} onClick={() => setShowFar((v) => !v)}>
                        <Icon name={farOpen ? "minus" : "plus"} size={16} />
                        {farOpen ? "Hide" : "Show"} {far.length} farther {far.length === 1 ? "store" : "stores"}
                      </button>
                    )}
                    {farOpen && (
                      <div className={s.group}>
                        <p className={s.groupHead}>
                          <span>More than {NEAR_MILES} miles away</span>
                          <span>{far.length}</span>
                        </p>
                        <ol className={s.list} start={near.length + 1}>
                          {far.map(row)}
                        </ol>
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              groups.map((g) => (
                <section key={g.state} className={s.group} aria-label={stateName(g.state)}>
                  <p className={s.groupHead}>
                    <span>{stateName(g.state)}</span>
                    <span>{g.pins.length}</span>
                  </p>
                  <ol className={s.list} start={g.pins[0].n}>
                    {g.pins.map(row)}
                  </ol>
                </section>
              ))
            )}
          </div>
          <div className={s.mapCol}>
            <StoreMap
              origin={origin}
              pins={mapPins}
              activeId={activeId}
              onPick={pickFromMap}
              note={origin && near.length === 0 ? `Nothing within ${NEAR_MILES} miles: the map shows the nearest store. Schematic, north up. Sample locations.` : origin && far.length ? `Stores more than ${NEAR_MILES} miles away are listed but not drawn. Schematic, north up. Sample locations.` : undefined}
            />
          </div>
        </div>
      )}
    </div>
  );
}
