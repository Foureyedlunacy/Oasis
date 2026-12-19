"use client";

import { useEffect, useState } from "react";
import { useMarkers, type MarkerItem } from "@/context/MarkerContext";

function MarkerRow({
  marker,
  index,
  onChange,
  onRemove,
}: {
  marker: MarkerItem;
  index: number;
  onChange: (patch: Partial<Omit<MarkerItem, "id">>) => void;
  onRemove: () => void;
}) {
  // Local text so "-" or "12." can be typed; the marker moves once the number is valid
  const [lat, setLat] = useState(String(marker.lat));
  const [lon, setLon] = useState(String(marker.lon));

  useEffect(() => setLat(String(Number(marker.lat.toFixed(5)))), [marker.lat]);
  useEffect(() => setLon(String(Number(marker.lon.toFixed(5)))), [marker.lon]);

  const commit = (value: string, key: "lat" | "lon") => {
    const n = Number(value);
    const limit = key === "lat" ? 90 : 180;
    if (value.trim() === "" || !Number.isFinite(n) || Math.abs(n) > limit) return;
    onChange({ [key]: n });
  };

  return (
    <div className="flex flex-row items-center gap-2">
      <input
        className="w-28 border px-1"
        type="text"
        placeholder={`Marker ${index + 1}`}
        value={marker.name}
        onChange={(e) => onChange({ name: e.target.value })}
        aria-label={`Marker ${index + 1} name`}
      />
      <input
        className="w-20 border px-1 text-end"
        type="number"
        step="any"
        min={-90}
        max={90}
        value={lat}
        onChange={(e) => {
          setLat(e.target.value);
          commit(e.target.value, "lat");
        }}
        aria-label={`Marker ${index + 1} latitude`}
      />
      <input
        className="w-20 border px-1 text-end"
        type="number"
        step="any"
        min={-180}
        max={180}
        value={lon}
        onChange={(e) => {
          setLon(e.target.value);
          commit(e.target.value, "lon");
        }}
        aria-label={`Marker ${index + 1} longitude`}
      />
      <button type="button" onClick={onRemove} aria-label={`Delete marker ${index + 1}`} className="px-1">
        ✕
      </button>
    </div>
  );
}

/** One row per marker of the map with this markerId. */
export default function MarkerList({ markerId }: { markerId: string }) {
  const { items, update, remove, clear } = useMarkers(markerId);

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-row items-center justify-between">
        <span>Markers ({markerId})</span>
        {items.length > 0 && (
          <button type="button" onClick={clear} className="text-sm underline">
            Clear
          </button>
        )}
      </div>
      {items.length === 0 && <span className="text-sm opacity-60">Click the map to add a marker.</span>}
      {items.map((m, i) => (
        <MarkerRow key={m.id} marker={m} index={i} onChange={(patch) => update(m.id, patch)} onRemove={() => remove(m.id)} />
      ))}
    </div>
  );
}
