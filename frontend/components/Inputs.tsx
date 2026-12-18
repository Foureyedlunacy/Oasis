"use client";

import { useEffect, useState } from "react";
import { VARIABLES, LEVELS, COLOURMAPS, Colourmap, VariableKey } from "./OceanMap";
import { useForm } from "@/context/FormContext";
import Toggle from "./UI/Toggle";

export default function Inputs() {
  const {form, setForm} = useForm();
  
 
  useEffect(() => {
    setForm((prev) => ({ ...prev, date: new Date().toLocaleDateString("en-CA") }));
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    console.log(form)
  };

  const row = "flex flex-row justify-between gap-2";

  return (
    <div className="flex flex-col gap-2 p-5">
      <div className={row}>
        <label htmlFor="data">Data Variable</label>
       <select
  value={form.data}
  onChange={(e) => setForm({ ...form, data: e.target.value as   VariableKey })}
>
  {Object.entries(VARIABLES).map(([key, v]) => (
    <option key={key} value={key}>{v.label}</option>
  ))}
</select>
      </div>

      <div className={row}>
        <label htmlFor="color">Map color</label>
        <select
  value={form.color}
  onChange={(e) => setForm({ ...form, color: e.target.value as Colourmap })}
>
  {COLOURMAPS.map((c) => (
    <option key={c} value={c}>{c}</option>
  ))}
</select>
      </div>

      <div className={row}>
        <label htmlFor="depth">Depth (m)</label>
        <select id="depth" name="depth" value={form.depth} onChange={handleChange}>
          {LEVELS.map((level) => (
            <option key={level} value={level}>{level.toFixed(3)}</option>
          ))}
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
    <input
      className="w-16 text-end"
      type="number"
      id={name}
      name={name}
      value={form[name]}
      onChange={handleChange}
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
    </div>
  );
}