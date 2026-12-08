"use client";

/*
 * CatalogProvider — loads the live product catalog from the admin API (D1)
 * and falls back to the bundled static catalog when the API is unavailable
 * (e.g. local demo without backend). Any component can call useCatalog().
 */
import { createContext, useContext, useEffect, useState } from "react";
import { PRODUCTS, CATEGORY_META as STATIC_META } from "@/data/products";

/* Size charts are stored in D1 as { cat: [size, ...] } (plain arrays, the shape
   the admin Settings panel writes) while the bundled static meta uses the
   legacy { name, sizes } shape. Normalize every entry to a sorted array so
   storefront consumers (shop filter, mega menu) can read categorySizes[cat]
   directly — previously arrays hit the `.sizes` fallback and the admin chart
   silently never reached the storefront. */
function normalizeChart(chart) {
  const out = {};
  for (const [k, v] of Object.entries(chart || {})) {
    if (Array.isArray(v)) out[k] = [...v].sort((a, b) => a - b);
    else if (v && Array.isArray(v.sizes)) out[k] = [...v.sizes].sort((a, b) => a - b);
  }
  return out;
}

const STATIC_SIZES = normalizeChart(STATIC_META);

const CatalogContext = createContext({ products: PRODUCTS, categorySizes: STATIC_SIZES, live: false, loaded: false });

export function CatalogProvider({ children }) {
  const [state, setState] = useState({ products: PRODUCTS, categorySizes: STATIC_SIZES, live: false, loaded: false });

  useEffect(() => {
    let alive = true;
    fetch("/api/products", { headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!alive || !d?.ok || !Array.isArray(d.products) || !d.products.length) return;
        // merge live catalog: keep server shapes identical to the static ones
        const list = d.products.map((p) => ({ ...p, images: p.images?.length ? p.images : PRODUCTS.find((s) => s.slug === p.slug)?.images || [] }));
        setState({
          products: list,
          categorySizes: { ...STATIC_SIZES, ...normalizeChart(d.categorySizes) },
          live: !!d.live,
          loaded: true,
        });
      })
      .catch(() => { /* keep static fallback */ });
    return () => { alive = false; };
  }, []);

  return <CatalogContext.Provider value={state}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  return useContext(CatalogContext);
}
