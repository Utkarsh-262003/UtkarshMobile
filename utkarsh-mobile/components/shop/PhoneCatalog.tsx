"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Phone } from "@/lib/types";
import { PHONES } from "@/lib/data/phones";
import { money } from "@/lib/pricing";
import { PhoneArt } from "@/components/ui/PhoneArt";
import { SelectField } from "@/components/ui/Field";
import { EmptyState } from "@/components/ui/Layout";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Chips } from "./Chips";
import { Swatches } from "./Bits";
import { featuredColorId } from "./helpers";
import s from "./PhoneCatalog.module.css";

type Brand = "all" | Phone["brand"];
type Budget = "any" | "under500" | "500up";
type Sort = "low" | "high";

const BRANDS: { value: Brand; label: string }[] = [
  { value: "all", label: "All" },
  { value: "Apple", label: "Apple" },
  { value: "Samsung", label: "Samsung" },
  { value: "Google", label: "Google" },
  { value: "Motorola", label: "Motorola" },
];

const BUDGETS: { value: Budget; label: string }[] = [
  { value: "any", label: "Any price" },
  { value: "under500", label: "Under $500" },
  { value: "500up", label: "$500 and up" },
];

/** Filterable, sortable phone list. Filters live in component state (no query params). */
export function PhoneCatalog() {
  const [brand, setBrand] = useState<Brand>("all");
  const [budget, setBudget] = useState<Budget>("any");
  const [sort, setSort] = useState<Sort>("low");

  const phones = useMemo(() => {
    const list = PHONES.filter((p) => (brand === "all" || p.brand === brand) && (budget === "any" || (budget === "under500" ? p.price < 500 : p.price >= 500)));
    return [...list].sort((a, b) => (sort === "low" ? a.price - b.price : b.price - a.price) || a.name.localeCompare(b.name));
  }, [brand, budget, sort]);

  const reset = () => {
    setBrand("all");
    setBudget("any");
  };

  return (
    <div className={s.catalog}>
      <div className={s.controls}>
        <Chips label="Brand" options={BRANDS} value={brand} onChange={setBrand} />
        <Chips label="Price" options={BUDGETS} value={budget} onChange={setBudget} />
        <SelectField
          label="Sort"
          className={s.sort}
          value={sort}
          onChange={(e) => setSort(e.target.value as Sort)}
          options={[
            { value: "low", label: "Price: low to high" },
            { value: "high", label: "Price: high to low" },
          ]}
        />
      </div>

      <p className={s.count} aria-live="polite">
        {phones.length} {phones.length === 1 ? "phone" : "phones"} · sample prices, not offers
      </p>

      {phones.length === 0 ? (
        <EmptyState
          title="No phones match those filters."
          actions={
            <>
              <Button onClick={reset} icon="refresh">
                Show all phones
              </Button>
              <Button href="/bring-your-phone" variant="quiet">
                Bring your own phone
              </Button>
            </>
          }
        >
          Try another brand or price, or keep the phone you already have.
        </EmptyState>
      ) : (
        <ul className={s.list}>
          {phones.map((p) => (
            <li key={p.id}>
              <Link href={`/phones/${p.id}`} className={s.row}>
                <span className={s.art}>
                  <PhoneArt phone={p} colorId={featuredColorId(p)} size={120} />
                </span>
                <span className={s.main}>
                  <span className={s.brand}>{p.brand}</span>
                  <span className={s.name}>{p.name}</span>
                  <span className={s.summary}>{p.summary}</span>
                </span>
                <span className={s.specs}>
                  <span>{p.screen}</span>
                  <span>
                    {p.camera} camera · {p.battery} battery
                  </span>
                  <span>
                    {p.fiveG ? "5G" : "4G LTE"} · {p.esim ? "eSIM or SIM card" : "SIM card"} · {p.storage.map((x) => `${x.gb} GB`).join(" / ")}
                  </span>
                  <Swatches phone={p} />
                </span>
                <span className={s.price}>
                  <span className={s.from}>from</span>
                  {money(p.price)}
                </span>
                <Icon name="arrowRight" size={22} className={s.arrow} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
