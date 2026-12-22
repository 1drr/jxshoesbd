"use client";

/*
 * CatalogProvider — loads the live product catalog from the admin API (D1)
 * and falls back to the bundled static catalog when the API is unavailable
 * (e.g. local demo without backend). Any component can call useCatalog().
 *
 * D1 is the source of truth: when the API answers live, its list is final —
 * including an EMPTY one (the client deleting every demo product is a real
 * state, it must render an empty store, never the bundled demo catalog).
 * `products` starts empty and only flips to the static demo catalog when the
 * API is actually unreachable (local `next dev`), so the live site never
 * flashes demo products while the fetch is in flight.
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

const INITIAL = { products: [], categorySizes: STATIC_SIZES, live: false, loaded: false };

const CatalogContext = createContext(INITIAL);

export function CatalogProvider({ children }) {
  const [state, setState] = useState(INITIAL);

  useEffect(() => {
    let alive = true;
    fetch("/api/products", { headers: { Accept: "application/json" } })
      .then(async (r) => {
        /* 404 = no Pages Functions at all (local `next dev`) → demo catalog.
           Any other failure (e.g. a 500 from a D1 hiccup) must NOT fall back to
           the demo catalog — an empty/erroring store is honest, fake products are not. */
        if (r.status === 404) return { __noBackend: true };
        try { return await r.json(); } catch { return null; }
      })
      .then((d) => {
        if (!alive) return;
        if (d && d.__noBackend) {
          setState((s) => (s.loaded ? s : { products: PRODUCTS, categorySizes: STATIC_SIZES, live: false, loaded: true }));
        } else if (d?.ok && d.live === true && Array.isArray(d.products)) {
          // merge live catalog: keep server shapes identical to the static ones
          const list = d.products.map((p) => ({ ...p, images: p.images?.length ? p.images : PRODUCTS.find((s) => s.slug === p.slug)?.images || [] }));
          setState({
            products: list,
            categorySizes: { ...STATIC_SIZES, ...normalizeChart(d.categorySizes) },
            live: true,
            loaded: true,
          });
        } else {
          /* API answered but errored: keep the catalog empty, let consumers show
             "couldn't load" instead of flashing the demo catalog */
          setState((s) => (s.loaded ? s : { products: [], categorySizes: STATIC_SIZES, live: false, loaded: true }));
        }
      })
      .catch(() => {
        /* network-level failure mid-flight: same honest-empty handling */
        if (alive) setState((s) => (s.loaded ? s : { products: [], categorySizes: STATIC_SIZES, live: false, loaded: true }));
      });
    return () => { alive = false; };
  }, []);

  return <CatalogContext.Provider value={state}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  return useContext(CatalogContext);
}
