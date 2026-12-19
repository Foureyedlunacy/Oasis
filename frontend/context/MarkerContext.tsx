"use client";

import { createContext, useCallback, useContext, useMemo, useState, ReactNode } from "react";

export interface MarkerItem {
  id: string;
  name: string;
  lat: number;
  lon: number;
}

type MarkerStoreShape = Record<string, MarkerItem[]>;

export interface MarkerStore {
  /** All markers of every map, keyed by markerId. */
  markers: MarkerStoreShape;
  add: (markerId: string, lat: number, lon: number, name?: string) => string;
  update: (markerId: string, id: string, patch: Partial<Omit<MarkerItem, "id">>) => void;
  remove: (markerId: string, id: string) => void;
  clear: (markerId: string) => void;
}

const MarkerContext = createContext<MarkerStore | null>(null);

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

export function MarkerProvider({ children }: { children: ReactNode }) {
  const [markers, setMarkers] = useState<MarkerStoreShape>({});

  const add = useCallback((markerId: string, lat: number, lon: number, name = "") => {
    const id = newId();
    setMarkers((prev) => ({ ...prev, [markerId]: [...(prev[markerId] ?? []), { id, name, lat, lon }] }));
    return id;
  }, []);

  const update = useCallback((markerId: string, id: string, patch: Partial<Omit<MarkerItem, "id">>) => {
    setMarkers((prev) => ({
      ...prev,
      [markerId]: (prev[markerId] ?? []).map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
  }, []);

  const remove = useCallback((markerId: string, id: string) => {
    setMarkers((prev) => ({ ...prev, [markerId]: (prev[markerId] ?? []).filter((m) => m.id !== id) }));
  }, []);

  const clear = useCallback((markerId: string) => {
    setMarkers((prev) => ({ ...prev, [markerId]: [] }));
  }, []);

  const value = useMemo(() => ({ markers, add, update, remove, clear }), [markers, add, update, remove, clear]);

  return <MarkerContext.Provider value={value}>{children}</MarkerContext.Provider>;
}

/** Returns null when there is no MarkerProvider, so OceanMap still works without one. */
export function useOptionalMarkerStore() {
  return useContext(MarkerContext);
}

const EMPTY: MarkerItem[] = [];

/** Markers of one map (matching markerId) plus the functions to change them. */
export function useMarkers(markerId: string) {
  const store = useContext(MarkerContext);
  if (!store) throw new Error("useMarkers must be used inside <MarkerProvider>");
  const items = store.markers[markerId] ?? EMPTY;
  return {
    items,
    add: (lat: number, lon: number, name?: string) => store.add(markerId, lat, lon, name),
    update: (id: string, patch: Partial<Omit<MarkerItem, "id">>) => store.update(markerId, id, patch),
    remove: (id: string) => store.remove(markerId, id),
    clear: () => store.clear(markerId),
  };
}
