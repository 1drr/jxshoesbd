"use client";

/*
 * CatalogProvider — loads the live product catalog from the admin API (D1)
 * and falls back to the bundled static catalog when the API is unavailable
 * (e.g. local demo without backend). Any component can call useCatalog().
 */
import { createContext, useContext, useEffect, useState } from "react";
import { PRODUCTS, CATEGORY_META as STATIC_META } from "@/data/products";

const CatalogContext = createContext({ products: PRODUCTS, categorySizes: STATIC_META, live: false, loaded: false });

export function CatalogProvider({ children }) {
  const [state, setState] = useState({ products: PRODUCTS, categorySizes: STATIC_META, live: false, loaded: false });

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
          categorySizes: d.categorySizes && Object.keys(d.categorySizes).length ? { ...STATIC_META, ...d.categorySizes } : STATIC_META,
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
