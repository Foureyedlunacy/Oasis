"use client";

import { useEffect, useState } from "react";
import {
  GROUPS,
  GROUP_KEYS,
  PERIODS,
  REGIONS,
  LEVELS,
  COLOURMAPS,
  getPeriodLimits,
  getVariable,
} from "./OceanMap";
import type { Colourmap, GroupKey, OceanKey, Period } from "./OceanMap";
import { useForm } from "@/context/FormContext";
import Toggle from "./UI/Toggle";
import MarkerList from "./MarkerList";

type Props = {
  /** markerId of every map whose markers should be listed. */
  markerIds?: string[];
};

export default function Inputtab({ markerIds = ["default"] }: Props) {
  const { form, setForm } = useForm();

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    setForm((prev) => ({ ...prev, date: new Date().toLocaleDateString("en-CA") }));
  }, []);

  const row = "flex flex-row justify-between gap-2";
  const group = GROUPS[form.group];
  const variables = Object.entries(group.variables);
  const def = getVariable(form.group, form.data);

  const onGroup = (key: GroupKey) => {
    const [first, firstDef] = Object.entries(GROUPS[key].variables)[0];
    setForm((prev) => ({ ...prev, group: key, data: first, color: firstDef.cmap ?? prev.color }));
  };

  const onVariable = (key: string) => {
    const d = getVariable(form.group, key);
    setForm((prev) => ({ ...prev, data: key, color: d?.cmap ?? prev.color }));
  };

  const onOcean = (key: OceanKey | "custom") => {
    if (key === "custom") {
      setForm((prev) => ({ ...prev, ocean: "custom" }));
      return;
    }
    const b = REGIONS[key].box;
    setForm((prev) => ({
      ...prev,
      ocean: key,
      min_lat: String(b.latMin),
      max_lat: String(b.latMax),
      min_long: String(b.lonMin),
      max_long: String(b.lonMax),
    }));
  };

  // Typing in a box field turns the ocean into "custom"
  const onBox = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value, ocean: "custom" }));
  };

  // The clock is read only after mount, never while Next.js prerenders
  const limits = mounted ? getPeriodLimits(form.period) : { min: undefined, max: undefined };
  const years: string[] = [];
  if (mounted) {
    const { min, max } = getPeriodLimits("year");
    for (let y = Number(max); y >= Number(min); y--) years.push(String(y));
  }
  const setPeriod = (p: Period) => setForm((prev) => ({ ...prev, period: p }));

  return (
    <div className="flex flex-col gap-2 p-5">
     
      <div className="flex flex-row gap-1" role="group" aria-label="Data period">
        {PERIODS.map((p) => (
          <button
            key={p.key}
            type="button"
            aria-pressed={form.period === p.key}
            onClick={() => setPeriod(p.key)}
            className={`flex-1 rounded border px-2 py-1 text-sm ${
              form.period === p.key ? "bg-sky-600 text-white border-sky-600" : "bg-transparent"}`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className={row}>
        <label htmlFor="date">{form.period === "day" ? "Date" : form.period === "month" ? "Month" : "Year"}</label>
        {form.period === "day" && (
          <input
         className="inputfeild text-right [&::-webkit-calendar-picker-indicator]:hidden"      
          id="date"
            type="date"
            min={limits.min}
            max={limits.max}
            value={form.date}
            onClick={(e)=>e.currentTarget.showPicker()}
            onChange={(e) => setForm((prev) => ({ ...prev, date: e.target.value }))}
          />
        )}
        {form.period === "month" && (
          <input
          className="inputfeild [&::-webkit-calendar-picker-indicator]:hidden"
            id="date"
            type="month"
            min={limits.min}
            max={limits.max}
            value={form.date.slice(0, 7)}
            onChange={(e) => e.target.value && setForm((prev) => ({ ...prev, date: `${e.target.value}-01` }))}
          />
        )}
        {form.period === "year" && (
          <select  className="inputfeild"  id="date"
            value={form.date.slice(0, 4)}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, date: `${e.target.value}-${prev.date.slice(5, 7) || "01"}-01` }))
            }
          >
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        )}
      </div>

      <div className={row} > 
        <label  htmlFor="group">Data group</label>
        <select id="group"  className="inputfeild" value={form.group} onChange={(e) => onGroup(e.target.value as GroupKey)}>
          {GROUP_KEYS.map((key) => (
            <option className="popuplist no-scrollbar" key={key} value={key}>{GROUPS[key].label}</option>
          ))}
        </select>
      </div>

      <div className={row}>
        <label htmlFor="data">Data variable</label>
        <select  className="inputfeild" id="data" value={form.data} onChange={(e) => onVariable(e.target.value)}>
          {variables.map(([key, v]) => (
            <option className="popuplist" key={key} value={key}>{v.unit ? `${v.label} (${v.unit})` : v.label}</option>
          ))}
        </select>
      </div>

      <div className={row}>
        <label htmlFor="color">Map color</label>
        <select className="inputfeild"
          id="color"
          value={form.color}
          onChange={(e) => setForm((prev) => ({ ...prev, color: e.target.value as Colourmap }))}
        >
          {COLOURMAPS.map((c) => (
            <option className="popuplist"  key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {def?.hasDepth && (
        <div className={row}>
          <label htmlFor="depth">Depth (m)</label>
          <select 
          className="inputfeild no-scrollbar"
            id="depth"
            value={form.depth}
            onChange={(e) => setForm((prev) => ({ ...prev, depth: e.target.value }))}
          >
            {LEVELS.map((level) => (
              <option className="popuplist no-scrollbar" key={level} value={level}>{level.toFixed(3)}</option>
            ))}
          </select>
        </div>
      )}

      {([
        { name: "depth_min", label: "Volume min depth (m)", step: "any" },
        { name: "depth_max", label: "Volume max depth (m)", step: "any" },
        { name: "depth_gap", label: "Layer gap", step: "0.01" },
      ] as const).map(({ name, label, step }) => (
        <div key={name} className={row}>
          <label htmlFor={name}>{label}</label>
          <input 
           className="inputfeild"
            type="number"
            id={name}
            min={0}
            step={step}
            value={form[name]}
            onChange={(e) => setForm((prev) => ({ ...prev, [name]: e.target.value }))}
          />
        </div>
      ))}

      <div className={row}>
        <label htmlFor="grid">Lat/lon grid</label>
        <Toggle id="grid" checked={form.grid} onChange={(value) => setForm((prev) => ({ ...prev, grid: value }))} />
      </div>

      <div className={row}>
        <label htmlFor="ocean">Ocean</label>
        <select className="inputfeild" value={form.ocean} onChange={(e) => onOcean(e.target.value as OceanKey | "custom")}>
          {(Object.keys(REGIONS) as OceanKey[]).map((key) => (
            <option className="popuplist" key={key} value={key}>{REGIONS[key].label}</option>
          ))}
          <option className="popuplist" value="custom">Custom area</option>
        </select>
      </div>

      {([
        { name: "max_lat", label: "Maximum latitude" },
        { name: "min_lat", label: "Minimum latitude" },
        { name: "max_long", label: "Maximum longitude" },
        { name: "min_long", label: "Minimum longitude" },
      ] as const).map(({ name, label }) => (
        <div key={name} className={row}>
          <label htmlFor={name}>{label}</label>
          <input className="inputfeild"
            type="number"
            id={name}
            name={name}
            value={form[name]}
            onChange={onBox}
            required
          />
        </div>
      ))}

      <div className={row}>
        <label htmlFor="labels">Labels</label>
        <Toggle
          id="labels"
          checked={form.label}
          onChange={(value) => setForm((prev) => ({ ...prev, label: value }))}
        />
      </div>
        <div className={row}>
        <label htmlFor="landmass">LandMass</label>
        <Toggle
          id="landmass"
          checked={form.landmass}
          onChange={(value) => setForm((prev) => ({ ...prev, landmass: value }))}
        />
      </div>
      <div className={row}>
        <label htmlFor="borders">Borders</label>
        <Toggle
          id="borders"
          checked={form.borders}
          onChange={(value) => setForm((prev) => ({ ...prev, borders: value }))}
        />
      </div>

      <div className={row}>
        <label htmlFor="markers">Markers</label>
        <Toggle
          id="markers"
          checked={form.markers}
          onChange={(value) => setForm((prev) => ({ ...prev, markers: value }))}
        />
      </div>

      {def?.vector && (
        <div className={row}>
          <label htmlFor="vectors">Moving vectors</label>
          <Toggle
            id="vectors"
            checked={form.vectors}
            onChange={(value) => setForm((prev) => ({ ...prev, vectors: value }))}
          />
        </div>
      )}

      {form.markers && markerIds.map((id) => <MarkerList key={id} markerId={id} />)}
    </div>
  );
}
