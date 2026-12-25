"use client";

import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import type * as Leaflet from "leaflet";
import { startFlow, type FlowField } from "./flowParticles";
import { useOptionalMarkerStore, type MarkerItem } from "@/context/MarkerContext";

type LeafletModule = typeof Leaflet;

/* ================================================================== */
/* 1. Dataset ids come from .env, what each dataset holds lives here   */
/* ================================================================== */

// Next.js only inlines NEXT_PUBLIC_ variables that are written out in full, so each one is listed once here.
const ENV = {
  PRODUCT_PHY: process.env.NEXT_PUBLIC_CMEMS_PRODUCT_PHY,
  PRODUCT_BGC: process.env.NEXT_PUBLIC_CMEMS_PRODUCT_BGC,
  PRODUCT_WAV: process.env.NEXT_PUBLIC_CMEMS_PRODUCT_WAV,
  PRODUCT_ALGAE: process.env.NEXT_PUBLIC_CMEMS_PRODUCT_ALGAE,
  VERSION_PHY: process.env.NEXT_PUBLIC_CMEMS_VERSION_PHY,
  VERSION_BGC: process.env.NEXT_PUBLIC_CMEMS_VERSION_BGC,
  VERSION_WAV: process.env.NEXT_PUBLIC_CMEMS_VERSION_WAV,
  VERSION_ALGAE: process.env.NEXT_PUBLIC_CMEMS_VERSION_ALGAE,
  VERSION_PHY_SST_ANOM: process.env.NEXT_PUBLIC_CMEMS_VERSION_PHY_SST_ANOM,
  DS_PHY_2D: process.env.NEXT_PUBLIC_CMEMS_DS_PHY_2D,
  DS_PHY_THETAO: process.env.NEXT_PUBLIC_CMEMS_DS_PHY_THETAO,
  DS_PHY_SO: process.env.NEXT_PUBLIC_CMEMS_DS_PHY_SO,
  DS_PHY_CUR: process.env.NEXT_PUBLIC_CMEMS_DS_PHY_CUR,
  DS_PHY_WCUR: process.env.NEXT_PUBLIC_CMEMS_DS_PHY_WCUR,
  DS_PHY_SST_ANOM: process.env.NEXT_PUBLIC_CMEMS_DS_PHY_SST_ANOM,
  DS_BGC_BIO: process.env.NEXT_PUBLIC_CMEMS_DS_BGC_BIO,
  DS_BGC_PFT: process.env.NEXT_PUBLIC_CMEMS_DS_BGC_PFT,
  DS_BGC_NUT: process.env.NEXT_PUBLIC_CMEMS_DS_BGC_NUT,
  DS_BGC_CAR: process.env.NEXT_PUBLIC_CMEMS_DS_BGC_CAR,
  DS_BGC_CO2: process.env.NEXT_PUBLIC_CMEMS_DS_BGC_CO2,
  DS_BGC_OPTICS: process.env.NEXT_PUBLIC_CMEMS_DS_BGC_OPTICS,
  DS_BGC_PLANKTON: process.env.NEXT_PUBLIC_CMEMS_DS_BGC_PLANKTON,
  DS_WAV: process.env.NEXT_PUBLIC_CMEMS_DS_WAV,
  DS_ALGAE: process.env.NEXT_PUBLIC_CMEMS_DS_ALGAE,
};

const PRODUCTS = {
  phy: { id: ENV.PRODUCT_PHY, version: ENV.VERSION_PHY ?? "", envName: "NEXT_PUBLIC_CMEMS_PRODUCT_PHY" },
  bgc: { id: ENV.PRODUCT_BGC, version: ENV.VERSION_BGC ?? "", envName: "NEXT_PUBLIC_CMEMS_PRODUCT_BGC" },
  wav: { id: ENV.PRODUCT_WAV, version: ENV.VERSION_WAV ?? "", envName: "NEXT_PUBLIC_CMEMS_PRODUCT_WAV" },
  algae: { id: ENV.PRODUCT_ALGAE, version: ENV.VERSION_ALGAE ?? "", envName: "NEXT_PUBLIC_CMEMS_PRODUCT_ALGAE" },
};
type ProductKey = keyof typeof PRODUCTS;

export type Period = "day" | "month" | "year";
export const PERIODS: { key: Period; label: string }[] = [
  { key: "day", label: "Day" },
  { key: "month", label: "Month" },
  { key: "year", label: "Year" },
];

type DatasetKey =
  | "phy2d" | "thetao" | "so" | "cur" | "wcur" | "sstAnom"
  | "bgcBio" | "bgcPft" | "bgcNut" | "bgcCar" | "bgcCo2" | "bgcOptics" | "bgcPlankton"
  | "wav" | "algae";

interface DatasetDef {
  product: ProductKey;
  /** Template from .env, {P} is replaced by the period code below. */
  template: string | undefined;
  envName: string;
  /** Period code per period this dataset really has. No entry = no such data. */
  periods: Partial<Record<Period, string>>;
  /** Instantaneous (not averaged) data needs a full timestamp. */
  instant?: boolean;
  /** Version suffix of this dataset when it differs from its product's. */
  version?: string;
}

const DAY_MONTH = { day: "P1D", month: "P1M" };

export const DATASETS: Record<DatasetKey, DatasetDef> = {
  // Ocean physics
  phy2d: { product: "phy", template: ENV.DS_PHY_2D, envName: "NEXT_PUBLIC_CMEMS_DS_PHY_2D", periods: DAY_MONTH },
  thetao: { product: "phy", template: ENV.DS_PHY_THETAO, envName: "NEXT_PUBLIC_CMEMS_DS_PHY_THETAO", periods: DAY_MONTH },
  so: { product: "phy", template: ENV.DS_PHY_SO, envName: "NEXT_PUBLIC_CMEMS_DS_PHY_SO", periods: DAY_MONTH },
  cur: { product: "phy", template: ENV.DS_PHY_CUR, envName: "NEXT_PUBLIC_CMEMS_DS_PHY_CUR", periods: DAY_MONTH },
  wcur: { product: "phy", template: ENV.DS_PHY_WCUR, envName: "NEXT_PUBLIC_CMEMS_DS_PHY_WCUR", periods: DAY_MONTH },
  sstAnom: { product: "phy", template: ENV.DS_PHY_SST_ANOM, envName: "NEXT_PUBLIC_CMEMS_DS_PHY_SST_ANOM", periods: DAY_MONTH, version: ENV.VERSION_PHY_SST_ANOM },
  // Biogeochemistry
  bgcBio: { product: "bgc", template: ENV.DS_BGC_BIO, envName: "NEXT_PUBLIC_CMEMS_DS_BGC_BIO", periods: DAY_MONTH },
  bgcPft: { product: "bgc", template: ENV.DS_BGC_PFT, envName: "NEXT_PUBLIC_CMEMS_DS_BGC_PFT", periods: DAY_MONTH },
  bgcNut: { product: "bgc", template: ENV.DS_BGC_NUT, envName: "NEXT_PUBLIC_CMEMS_DS_BGC_NUT", periods: DAY_MONTH },
  bgcCar: { product: "bgc", template: ENV.DS_BGC_CAR, envName: "NEXT_PUBLIC_CMEMS_DS_BGC_CAR", periods: DAY_MONTH },
  bgcCo2: { product: "bgc", template: ENV.DS_BGC_CO2, envName: "NEXT_PUBLIC_CMEMS_DS_BGC_CO2", periods: DAY_MONTH },
  bgcOptics: { product: "bgc", template: ENV.DS_BGC_OPTICS, envName: "NEXT_PUBLIC_CMEMS_DS_BGC_OPTICS", periods: DAY_MONTH },
  bgcPlankton: { product: "bgc", template: ENV.DS_BGC_PLANKTON, envName: "NEXT_PUBLIC_CMEMS_DS_BGC_PLANKTON", periods: DAY_MONTH },
  // Waves: 3-hourly only
  wav: { product: "wav", template: ENV.DS_WAV, envName: "NEXT_PUBLIC_CMEMS_DS_WAV", periods: { day: "PT3H" }, instant: true },
  // Floating algae: daily only
  algae: { product: "algae", template: ENV.DS_ALGAE, envName: "NEXT_PUBLIC_CMEMS_DS_ALGAE", periods: { day: "P1D" } },
};

/* ------------------------------------------------------------------ */
/* Colour maps                                                         */
/* ------------------------------------------------------------------ */

export const COLOURMAPS = [
  "thermal", "plasma", "inferno", "viridis", "magma", "jet",
  "balance", "diff", "delta", "haline", "algae", "ice", "speed", "oxy", "turbid", "deep", "amp", "matter", "tempo", "rain",
] as const;
export type Colourmap = (typeof COLOURMAPS)[number];

/* ------------------------------------------------------------------ */
/* Groups and the variables each dataset holds                         */
/* ------------------------------------------------------------------ */

/** Moving arrows: either two components (u, v) or a direction (degrees, coming from) plus a magnitude. */
export type VectorSpec =
  | { kind: "uv"; u: string; v: string; range: number }
  | { kind: "dir"; dir: string; mag: string; magMax: number };

export interface VariableDef {
  label: string;
  unit: string;
  dataset: DatasetKey;
  hasDepth: boolean;
  /** Suggested colour map. */
  cmap?: Colourmap;
  /** Colour range used when none is set by the caller. */
  range?: [number, number];
  vector?: VectorSpec;
}

export interface GroupDef {
  label: string;
  variables: Record<string, VariableDef>;
}

const v = (
  dataset: DatasetKey,
  label: string,
  unit: string,
  o: { depth?: boolean; cmap?: Colourmap; range?: [number, number]; vector?: VectorSpec } = {},
): VariableDef => ({ dataset, label, unit, hasDepth: o.depth ?? false, cmap: o.cmap, range: o.range, vector: o.vector });

const CUR_VEC: VectorSpec = { kind: "uv", u: "uo", v: "vo", range: 1.5 };
const ICE_VEC: VectorSpec = { kind: "uv", u: "usi", v: "vsi", range: 0.6 };
const STOKES_VEC: VectorSpec = { kind: "uv", u: "VSDX", v: "VSDY", range: 0.6 };
const waveVec = (dir: string, mag: string): VectorSpec => ({ kind: "dir", dir, mag, magMax: 8 });

// Variable keys are unique across all groups.
export const GROUPS = {
  physics: {
    label: "Ocean physics",
    variables: {
      thetao: v("thetao", "Temperature", "°C", { depth: true, cmap: "thermal" }),
      so: v("so", "Salinity", "PSU", { depth: true, cmap: "haline" }),
      uo: v("cur", "Eastward current", "m/s", { depth: true, cmap: "balance", range: [-1.5, 1.5], vector: CUR_VEC }),
      vo: v("cur", "Northward current", "m/s", { depth: true, cmap: "balance", range: [-1.5, 1.5], vector: CUR_VEC }),
      wo: v("wcur", "Upward current", "m/s", { depth: true, cmap: "balance" }),
      zos: v("phy2d", "Sea surface height", "m", { cmap: "balance" }),
      mlotst: v("phy2d", "Mixed layer thickness", "m", { cmap: "deep" }),
      tob: v("phy2d", "Sea floor temperature", "°C", { cmap: "thermal" }),
      sob: v("phy2d", "Sea floor salinity", "PSU", { cmap: "haline" }),
    },
  },
  ice: {
    label: "Sea ice",
    variables: {
      siconc: v("phy2d", "Sea ice concentration", "fraction", { cmap: "ice", range: [0, 1] }),
      sithick: v("phy2d", "Sea ice thickness", "m", { cmap: "ice" }),
      sisnthick: v("phy2d", "Snow thickness on ice", "m", { cmap: "ice" }),
      siage: v("phy2d", "Sea ice age", "years", { cmap: "ice" }),
      ist: v("phy2d", "Sea ice surface temperature", "°C", { cmap: "thermal" }),
      usi: v("phy2d", "Sea ice eastward velocity", "m/s", { cmap: "balance", range: [-0.6, 0.6], vector: ICE_VEC }),
      vsi: v("phy2d", "Sea ice northward velocity", "m/s", { cmap: "balance", range: [-0.6, 0.6], vector: ICE_VEC }),
    },
  },
  waves: {
    label: "Waves",
    variables: {
      VHM0: v("wav", "Significant wave height", "m", { cmap: "amp", vector: waveVec("VMDR", "VHM0") }),
      VHM0_WW: v("wav", "Wind wave height", "m", { cmap: "amp", vector: waveVec("VMDR_WW", "VHM0_WW") }),
      VHM0_SW1: v("wav", "Primary swell height", "m", { cmap: "amp", vector: waveVec("VMDR_SW1", "VHM0_SW1") }),
      VHM0_SW2: v("wav", "Secondary swell height", "m", { cmap: "amp", vector: waveVec("VMDR_SW2", "VHM0_SW2") }),
      VTPK: v("wav", "Peak wave period", "s", { cmap: "tempo" }),
      VTM10: v("wav", "Mean wave period (-1,0)", "s", { cmap: "tempo" }),
      VTM02: v("wav", "Mean wave period (0,2)", "s", { cmap: "tempo" }),
      VMDR: v("wav", "Mean wave direction", "°", { cmap: "jet", range: [0, 360] }),
      VPED: v("wav", "Peak wave direction", "°", { cmap: "jet", range: [0, 360] }),
      VSDX: v("wav", "Stokes drift, eastward", "m/s", { cmap: "balance", range: [-0.6, 0.6], vector: STOKES_VEC }),
      VSDY: v("wav", "Stokes drift, northward", "m/s", { cmap: "balance", range: [-0.6, 0.6], vector: STOKES_VEC }),
      VMXL: v("wav", "Highest crest height", "m", { cmap: "amp" }),
      VCMX: v("wav", "Maximum crest-trough height", "m", { cmap: "amp" }),
    },
  },
  bgc: {
    label: "Biogeochemistry",
    variables: {
      chl: v("bgcPft", "Chlorophyll-a", "mg/m³", { depth: true, cmap: "algae" }),
      phyc: v("bgcPft", "Phytoplankton carbon", "mmol/m³", { depth: true, cmap: "algae" }),
      nppv: v("bgcBio", "Primary production", "mg/m³/day", { depth: true, cmap: "algae" }),
      o2: v("bgcBio", "Dissolved oxygen", "mmol/m³", { depth: true, cmap: "oxy" }),
      zooc: v("bgcPlankton", "Zooplankton carbon", "g/m²", { cmap: "matter" }),
      kd490: v("bgcOptics", "Light attenuation (Kd490)", "1/m", { cmap: "turbid" }),
    },
  },
  geochem: {
    label: "Nutrients and ocean chemistry",
    variables: {
      no3: v("bgcNut", "Nitrate", "mmol/m³", { depth: true, cmap: "matter" }),
      po4: v("bgcNut", "Phosphate", "mmol/m³", { depth: true, cmap: "matter" }),
      si: v("bgcNut", "Silicate", "mmol/m³", { depth: true, cmap: "matter" }),
      fe: v("bgcNut", "Dissolved iron", "mmol/m³", { depth: true, cmap: "matter" }),
      dissic: v("bgcCar", "Dissolved inorganic carbon", "mol/m³", { depth: true, cmap: "viridis" }),
      talk: v("bgcCar", "Total alkalinity", "mol/m³", { depth: true, cmap: "viridis" }),
      ph: v("bgcCar", "pH", "", { depth: true, cmap: "viridis" }),
      spco2: v("bgcCo2", "Surface pCO2", "Pa", { cmap: "plasma" }),
      fpco2: v("bgcCo2", "Sea-air CO2 flux", "mol/m²/yr", { cmap: "balance" }),
    },
  },
  enso: {
    label: "El Niño / La Niña",
    variables: {
      sea_surface_temperature_anomaly: v("sstAnom", "Sea surface temperature anomaly", "°C", { cmap: "balance", range: [-3, 3] }),
    },
  },
  algae: {
    label: "Floating algae (Sargassum)",
    variables: {
      // Variable names below follow the product description: check them in GetCapabilities if the map stays empty.
      nfai: v("algae", "Normalized floating algae index", "", { cmap: "algae" }),
      fai_anomaly: v("algae", "Floating algae index anomaly", "", { cmap: "algae" }),
      mci: v("algae", "Maximum chlorophyll index", "", { cmap: "algae" }),
    },
  },
} satisfies Record<string, GroupDef>;

export type GroupKey = keyof typeof GROUPS;
export const GROUP_KEYS = Object.keys(GROUPS) as GroupKey[];
export type VariableKey = string;

/** Every variable of every group, flat. */
export const VARIABLES: Record<string, VariableDef & { group: GroupKey }> = Object.fromEntries(
  GROUP_KEYS.flatMap((g) =>
    Object.entries((GROUPS[g] as GroupDef).variables).map(([key, def]) => [key, { ...def, group: g }]),
  ),
);

export function findGroup(variable: string): GroupKey | undefined {
  return VARIABLES[variable]?.group;
}

export function getVariable(group: GroupKey | undefined, variable: string): VariableDef | undefined {
  const g = group ?? findGroup(variable);
  return g ? (GROUPS[g] as GroupDef).variables[variable] : undefined;
}

export const LEVELS = [
  0.49, 1.54, 2.65, 3.82, 5.08, 6.44, 7.93, 9.57, 11.4, 13.47,
  15.81, 18.5, 21.6, 25.21, 29.44, 34.43, 40.34, 47.37, 55.76, 65.81,
  77.85, 92.33, 109.73, 130.67, 155.85, 186.13, 222.48, 266.04, 318.13, 380.21,
  453.94, 541.09, 643.57, 763.33, 902.34, 1062.44, 1245.29, 1452.25, 1684.28, 1941.89,
  2225.08, 2533.34, 2865.7, 3220.82, 3597.03, 3992.48, 4405.22, 4833.29, 5274.78, 5727.92,
];

/* ================================================================== */
/* 2. Regions, boxes, dates                                            */
/* ================================================================== */

export interface Box {
  latMin: number;
  latMax: number;
  lonMin: number;
  lonMax: number;
}

export const GLOBAL_BOX: Box = { latMin: -80, latMax: 85, lonMin: -180, lonMax: 180 };

export const REGIONS = {
  global: { label: "Global", box: GLOBAL_BOX },
  indian: { label: "Indian Ocean", box: { latMin: -40, latMax: 30, lonMin: 20, lonMax: 120 } },
  indiaseas: { label: "India and nearby seas", box: { latMin: 0, latMax: 30, lonMin: 55, lonMax: 100 } },
  arabian: { label: "Arabian Sea", box: { latMin: 5, latMax: 27, lonMin: 50, lonMax: 78 } },
  bengal: { label: "Bay of Bengal", box: { latMin: 5, latMax: 23, lonMin: 78, lonMax: 100 } },
  atlantic: { label: "Atlantic Ocean", box: { latMin: -60, latMax: 65, lonMin: -80, lonMax: 20 } },
  tropatlantic: { label: "Tropical Atlantic (Sargassum belt)", box: { latMin: -5, latMax: 40, lonMin: -100, lonMax: 13 } },
  westpac: { label: "West Pacific", box: { latMin: -40, latMax: 50, lonMin: 95, lonMax: 180 } },
  eastpac: { label: "East Pacific", box: { latMin: -60, latMax: 60, lonMin: -180, lonMax: -70 } },
  tropicpac: { label: "Tropical Pacific", box: { latMin: -30, latMax: 30, lonMin: 120, lonMax: 180 } },
  nino34: { label: "Niño 3.4 region", box: { latMin: -5, latMax: 5, lonMin: -170, lonMax: -120 } },
  southern: { label: "Southern Ocean", box: { latMin: -80, latMax: -40, lonMin: -180, lonMax: 180 } },
  arctic: { label: "Arctic Ocean", box: { latMin: 60, latMax: 85, lonMin: -180, lonMax: 180 } },
  med: { label: "Mediterranean Sea", box: { latMin: 30, latMax: 46, lonMin: -6, lonMax: 37 } },
  caribbean: { label: "Gulf of Mexico / Caribbean", box: { latMin: 8, latMax: 31, lonMin: -100, lonMax: -60 } },
} as const;
export type OceanKey = keyof typeof REGIONS;

const DAY_MS = 86400000;

/** Dates the daily dataset can serve (the upper limit is an estimate). */
export function getDateLimits() {
  const now = Date.now();
  return {
    min: "2022-06-01",
    max: new Date(now + 7 * DAY_MS).toISOString().slice(0, 10),
    latest: new Date(now - DAY_MS).toISOString().slice(0, 10),
  };
}

/** Limits in the format of the matching input: YYYY-MM-DD, YYYY-MM or YYYY. */
export function getPeriodLimits(period: Period) {
  if (period === "day") {
    const { min, max } = getDateLimits();
    return { min, max };
  }
  const today = new Date().toISOString().slice(0, 10);
  return period === "month" ? { min: "2021-10", max: today.slice(0, 7) } : { min: "2021", max: today.slice(0, 4) };
}

function dateProblem(period: Period, date: string, checkRange: boolean): string | null {
  // The range check reads the clock, which Next.js does not allow while prerendering
  if (!checkRange) return null;
  // No date yet (first render): do not read the clock, it is not allowed while Next.js prerenders
  if (!date) return "Pick a date.";
  const { min, max } = getPeriodLimits(period);
  const value = period === "day" ? date : period === "month" ? date.slice(0, 7) : date.slice(0, 4);
  if (value < min || value > max) return `Pick a ${period} between ${min} and ${max}.`;
  return null;
}

/** Returns a message if the box is unusable, otherwise null. */
export function boxProblem(b: Box): string | null {
  const nums = [b.latMin, b.latMax, b.lonMin, b.lonMax];
  if (!nums.every(Number.isFinite)) return "Latitude and longitude must be numbers.";
  if (!(b.latMin < b.latMax && b.lonMin < b.lonMax)) return "Minimum must be below maximum for latitude and longitude.";
  if (b.latMin < -85 || b.latMax > 85) return "Latitude must be within -85 to 85 (map projection limit).";
  if (b.lonMin < -180 || b.lonMax > 180) return "Longitude must be within -180 to 180.";
  return null;
}

/* ================================================================== */
/* 3. Turning a choice (group, variable, period, date) into a layer    */
/* ================================================================== */

export type ResolvedLayer = {
  ok: true;
  /** product/dataset/variable, as the WMTS expects it */
  layer: string;
  time: string;
  datasetId: string;
  def: VariableDef;
  variable: string;
  periodUsed: Period;
  /** Something the person should know, such as a fallback. */
  note?: string;
};
export type ResolveFail = { ok: false; error: string };

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function resolveLayer(
  group: GroupKey | undefined,
  variable: string,
  period: Period,
  date: string,
  /** Check the date against the allowed range. Needs the clock, so leave it off while prerendering. */
  checkRange = true,
): ResolvedLayer | ResolveFail {
  const g = group ?? findGroup(variable);
  const def = g ? (GROUPS[g] as GroupDef).variables[variable] : undefined;
  if (!g || !def) {
    return { ok: false, error: `"${variable}" is not a variable of ${group ? GROUPS[group].label : "any group"}.` };
  }

  const ds = DATASETS[def.dataset];
  const product = PRODUCTS[ds.product];
  if (!product.id) return { ok: false, error: `${def.label}: product id missing in .env (${product.envName}).` };
  if (!ds.template) return { ok: false, error: `${def.label}: dataset id missing in .env (${ds.envName}).` };

  let periodUsed: Period = period;
  let note: string | undefined;
  if (!ds.periods[period]) {
    if (period === "year" && ds.periods.month) {
      periodUsed = "month";
      note = `No yearly dataset for ${def.label}: showing the ${MONTHS[Number(date.slice(5, 7)) - 1] ?? "monthly"} ${date.slice(0, 4)} monthly mean.`;
    } else {
      const have = (Object.keys(ds.periods) as Period[]).join(", ");
      return { ok: false, error: `${def.label} has no ${period} data (available: ${have}).` };
    }
  }

  const problem = dateProblem(period, date, checkRange);
  if (problem) return { ok: false, error: problem };

  const code = ds.periods[periodUsed]!;
  const datasetId = ds.template.replace("{P}", code) + (ds.version ?? product.version);
  const time =
    periodUsed === "day" ? (ds.instant ? `${date}T00:00:00Z` : date) : `${date.slice(0, 7)}-01`; // monthly means are stamped on the 1st

  return { ok: true, layer: `${product.id}/${datasetId}/${variable}`, time, datasetId, def, variable, periodUsed, note };
}

/* ------------------------------------------------------------------ */
/* URL helpers                                                         */
/* ------------------------------------------------------------------ */

const WMTS = "https://wmts.marine.copernicus.eu/teroWmts/";
const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/";

function buildStyle(cmap: string, reverse: boolean, rangeMin?: number, rangeMax?: number, fallback?: [number, number]) {
  let style = `cmap:${cmap}`;
  if (reverse) style += ",inverse";
  if (rangeMin !== undefined && rangeMax !== undefined && Number.isFinite(rangeMin) && Number.isFinite(rangeMax)) {
    style += `,range=${rangeMin}/${rangeMax}`;
  } else if (fallback) {
    style += `,range=${fallback[0]}/${fallback[1]}`;
  }
  return style;
}

function wmtsBase(r: ResolvedLayer, style: string, matrixSet: "EPSG:3857" | "EPSG:4326", depth: number, cacheBust: number) {
  let base =
    `${WMTS}?service=WMTS&version=1.0.0&request=GetTile&format=image/png` +
    `&layer=${r.layer}&tilematrixset=${matrixSet}` +
    `&time=${encodeURIComponent(r.time)}&style=${encodeURIComponent(style)}`;
  if (r.def.hasDepth) base += `&elevation=${-Math.abs(depth)}`;
  if (cacheBust) base += `&_cb=${cacheBust}`;
  return base;
}

/* ================================================================== */
/* 4. Component props and form values                                  */
/* ================================================================== */

export interface OceanMapProps {
  /** Variable key from GROUPS, e.g. "thetao". */
  variable: VariableKey;
  /** Group of the variable. Found automatically when left out. */
  group?: GroupKey;
  /** day | month | year. Default day. */
  period?: Period;
  /** YYYY-MM-DD. Month and year use its month and year. */
  date: string;
  /** Metres, positive downward. Ignored for variables without depth. */
  depth?: number;
  colourmap?: Colourmap;
  reverse?: boolean;
  /** Set both to fix the colour range. */
  rangeMin?: number;
  rangeMax?: number;
  /** Only this area is rendered. Defaults to the whole world. */
  box?: Box;
  /** Ocean preset (bounding box). Overrides box unless "custom". */
  ocean?: OceanKey | "custom";
  showBorders?: boolean;
  showLabels?: boolean;
  /** Show the + / - zoom buttons. Off by default. */
  showZoomControl?: boolean;
  /** Change this number to force fresh tiles (manual refresh). */
  refreshKey?: number;
  /** Moving arrows for currents, waves, ice drift and Stokes drift. */
  showVectors?: boolean;
  /** Maps with the same syncGroup follow each other's pan and zoom. */
  syncGroup?: string;
  /** Maps with the same markerId share one marker list. */
  markerId?: string;
  showMarkers?: boolean;
  /** Click the map to add a marker. On by default. */
  allowMarkerPlacing?: boolean;
  /** Show the built-in error banner. On by default. */
  showError?: boolean;
  /** Receives the current error message, or null when there is none. */
  onError?: (message: string | null) => void;
  onStatus?: (message: string) => void;
  /** Receives the URL of one real tile, handy for debugging a blank map. */
  onTestTileUrl?: (url: string) => void;
  onPick?: (lat: number, lon: number) => void;
  /** Receives a whole-world image URL for useTexture. Built only when this is set. */
  onTextureUrl?: (url: string | null) => void;
  /** Texture size: 2 gives 2048x1024, 3 gives 4096x2048, 4 gives 8192x4096. Default 3. */
  textureZoom?: number;
  /** Leave land and missing data see-through in the texture. Off by default. */
  transparentLand?: boolean;
  /** Receives a seabed depth image (same size, region and alignment as the data texture). */
  onDepthTextureUrl?: (url: string | null) => void;
  /** Depth image in black and white, handy for bumpMap or displacementMap. */
  depthGrayscale?: boolean;
  /**
   * Receives a transparent image holding only borders and labels (showBorders / showLabels), same size and
   * alignment as the data and depth textures. When set, the data texture no longer draws them itself.
   */
  onOverlayTextureUrl?: (url: string | null) => void;
  /** Show the built-in loading overlay. On by default. */
  showLoader?: boolean;
  /** Fires when loading starts or stops, if you want your own loader. */
  onLoadingChange?: (loading: boolean) => void;
}

/** What a parent gets from ref: call ref.current?.refresh() from a button. */
export interface OceanMapHandle {
  refresh: () => void;
}

/** Matches FormState from your form context. */
export interface OceanFormValues {
  group: GroupKey;
  data: VariableKey;
  color: Colourmap;
  depth: string;
  period: Period;
  date: string;
  ocean: OceanKey | "custom";
  max_lat: string;
  min_lat: string;
  max_long: string;
  min_long: string;
  label: boolean;
  borders: boolean;
  markers: boolean;
  vectors: boolean;
  /** Volume view only. */
  depth_min: string;
  depth_max: string;
  depth_gap: string;
  grid: boolean;
}

// An empty input becomes NaN, not 0
const toNumber = (s: string) => (s.trim() === "" ? NaN : Number(s));

/** Turns the form into OceanMap props. */
export function formToProps(form: OceanFormValues) {
  const depth = toNumber(form.depth);
  const box: Box =
    form.ocean !== "custom"
      ? REGIONS[form.ocean].box
      : {
          latMin: toNumber(form.min_lat),
          latMax: toNumber(form.max_lat),
          lonMin: toNumber(form.min_long),
          lonMax: toNumber(form.max_long),
        };
  return {
    group: form.group,
    variable: form.data,
    colourmap: form.color,
    period: form.period,
    date: form.date,
    depth: Number.isFinite(depth) ? depth : LEVELS[0],
    box,
    showLabels: form.label,
    showBorders: form.borders,
    showMarkers: form.markers,
    showVectors: form.vectors,
  };
}

/* ================================================================== */
/* 5. Canvas helpers                                                   */
/* ================================================================== */

type TextureSettings = Pick<
  OceanMapProps,
  | "group" | "variable" | "period" | "date" | "depth" | "colourmap" | "reverse" | "rangeMin" | "rangeMax"
  | "box" | "refreshKey" | "showBorders" | "showLabels" | "transparentLand"
>;

/**
 * Frees an old blob url a while after a new one replaces it. Revoking at once breaks three.js,
 * which may still be loading the old image (Fast Refresh and Strict Mode re-run effects too).
 */
function useRevokeLater(url: string | null, delay = 15000) {
  const previous = useRef<string | null>(null);
  useEffect(() => {
    const old = previous.current;
    previous.current = url;
    if (old && old !== url) {
      const timer = setTimeout(() => URL.revokeObjectURL(old), delay);
      return () => clearTimeout(timer);
    }
  }, [url, delay]);
}

const loadTile = (src: string) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous"; // needed to export the canvas
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

/**
 * Esri tiles are Web Mercator, so stretch them row by row to fit the sphere.
 * Works strip by strip (no square canvas), so large sizes stay light on memory.
 * fillPoles: Mercator stops at 85.05 degrees; the caps are filled by repeating the edge row and fading it
 * to its average colour, which leaves no hole at the poles.
 */
async function loadOverlay(path: string, z: number, fillPoles = false) {
  const count = 2 ** z;
  const size = count * 256;

  const tiles: Promise<HTMLImageElement | null>[] = [];
  for (let y = 0; y < count; y++) {
    for (let x = 0; x < count; x++) {
      tiles.push(loadTile(ESRI + path.replace("{z}", String(z)).replace("{y}", String(y)).replace("{x}", String(x))));
    }
  }
  const images = await Promise.all(tiles);

  const out = document.createElement("canvas");
  out.width = size;
  out.height = size / 2;
  const octx = out.getContext("2d")!;

  const mercY = (lat: number) => ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * size;

  // which output rows read from which tile row
  const rowsByTile: number[][] = Array.from({ length: count }, () => []);
  let firstRow = -1;
  let lastRow = -1;
  for (let row = 0; row < out.height; row++) {
    const lat = 90 - ((row + 0.5) / out.height) * 180;
    if (Math.abs(lat) > 85.05) continue; // Mercator stops here
    const sy = Math.min(Math.floor(mercY(lat)), size - 1);
    rowsByTile[Math.floor(sy / 256)].push(row, sy);
    if (firstRow < 0) firstRow = row;
    lastRow = row;
  }

  const strip = document.createElement("canvas");
  strip.width = size;
  strip.height = 256;
  const sctx = strip.getContext("2d")!;
  for (let ty = 0; ty < count; ty++) {
    const pairs = rowsByTile[ty];
    if (!pairs.length) continue;
    sctx.clearRect(0, 0, size, 256);
    for (let tx = 0; tx < count; tx++) {
      const img = images[ty * count + tx];
      if (img) sctx.drawImage(img, tx * 256, 0, 256, 256);
    }
    for (let i = 0; i < pairs.length; i += 2) {
      octx.drawImage(strip, 0, pairs[i + 1] - ty * 256, size, 1, 0, pairs[i], size, 1);
    }
  }

  if (fillPoles && firstRow > 0) {
    const average = (row: number) => {
      const d = octx.getImageData(0, row, size, 1).data;
      let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] === 0) continue;
        r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
      }
      return n ? `rgb(${Math.round(r / n)},${Math.round(g / n)},${Math.round(b / n)})` : null;
    };
    const north = average(firstRow);
    const south = average(lastRow);
    for (let row = 0; row < firstRow; row++) {
      const t = (firstRow - row) / firstRow; // 0 at the edge, 1 at the pole
      octx.drawImage(out, 0, firstRow, size, 1, 0, row, size, 1);
      if (north) {
        octx.globalAlpha = t;
        octx.fillStyle = north;
        octx.fillRect(0, row, size, 1);
        octx.globalAlpha = 1;
      }
    }
    for (let row = lastRow + 1; row < out.height; row++) {
      const t = (row - lastRow) / (out.height - lastRow);
      octx.drawImage(out, 0, lastRow, size, 1, 0, row, size, 1);
      if (south) {
        octx.globalAlpha = t;
        octx.fillStyle = south;
        octx.fillRect(0, row, size, 1);
        octx.globalAlpha = 1;
      }
    }
  }
  return out;
}

/**
 * Makes a texture wrap without a seam: the left and right edge columns become identical and blend inward,
 * and the top and bottom rows become one colour so the poles do not pinch.
 */
function smoothSeam(canvas: HTMLCanvasElement, blend = 6) {
  const ctx = canvas.getContext("2d")!;
  const { width: w, height: h } = canvas;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const at = (x: number, y: number) => (y * w + x) * 4;

  for (let y = 0; y < h; y++) {
    const l = at(0, y);
    const r = at(w - 1, y);
    const la = d[l + 3];
    const ra = d[r + 3];
    if (!la && !ra) continue;
    const s = [0, 0, 0, 0];
    for (let c = 0; c < 4; c++) s[c] = la && ra ? (d[l + c] + d[r + c]) / 2 : la ? d[l + c] : d[r + c];
    for (let c = 0; c < 4; c++) {
      d[l + c] = s[c];
      d[r + c] = s[c];
    }
    for (let i = 1; i < blend; i++) {
      const t = i / blend; // 0 = seam colour, 1 = untouched
      for (const p of [at(i, y), at(w - 1 - i, y)]) {
        if (!d[p + 3]) continue; // keep see-through land see-through
        for (let c = 0; c < 3; c++) d[p + c] = s[c] * (1 - t) + d[p + c] * t;
      }
    }
  }

  const poleColour = (y: number) => {
    let r = 0, g = 0, b = 0, a = 0, n = 0;
    for (let x = 0; x < w; x++) {
      const p = at(x, y);
      if (!d[p + 3]) continue;
      r += d[p]; g += d[p + 1]; b += d[p + 2]; a = Math.max(a, d[p + 3]); n++;
    }
    return n ? [r / n, g / n, b / n, a] : null;
  };
  for (const [edge, dir] of [[0, 1], [h - 1, -1]] as const) {
    const s = poleColour(edge);
    if (!s) continue;
    for (let i = 0; i < 3; i++) {
      const y = edge + dir * i;
      const t = i / 3;
      for (let x = 0; x < w; x++) {
        const p = at(x, y);
        if (!d[p + 3]) continue;
        for (let c = 0; c < 3; c++) d[p + c] = s[c] * (1 - t) + d[p + c] * t;
      }
    }
  }

  ctx.putImageData(img, 0, 0);
}

/* ================================================================== */
/* 6. Globe texture                                                    */
/* ================================================================== */

// Stitches Copernicus tiles into one equirectangular image for a sphere
function useStitchedTexture(settings: TextureSettings, zoom: number, enabled: boolean) {
  const {
    group,
    variable,
    period = "day",
    date,
    depth = LEVELS[0],
    colourmap = "thermal",
    reverse = false,
    rangeMin,
    rangeMax,
    box = GLOBAL_BOX,
    refreshKey = 0,
    showBorders = true,
    showLabels = false,
    transparentLand = false,
  } = settings;
  const { latMin, latMax, lonMin, lonMax } = box;

  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    const resolved = resolveLayer(group, variable, period, date);
    const problem = resolved.ok ? boxProblem({ latMin, latMax, lonMin, lonMax }) : resolved.error;
    setError(problem);
    if (problem || !resolved.ok) {
      setUrl(null);
      setLoading(false);
      return;
    }

    const style = buildStyle(colourmap, reverse, rangeMin, rangeMax, resolved.def.range);
    const base = wmtsBase(resolved, style, "EPSG:4326", depth, refreshKey); // lat/lon grid, which is what a sphere needs

    const cols = 2 ** (zoom + 1);
    const rows = 2 ** zoom;
    const canvas = document.createElement("canvas");
    canvas.width = cols * 256;
    canvas.height = rows * 256;
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (!transparentLand) {
      ctx.fillStyle = "#c9ced3"; // land and missing data
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Only draw inside the selected box
    const px = (lon: number) => ((lon + 180) / 360) * canvas.width;
    const py = (lat: number) => ((90 - lat) / 180) * canvas.height;
    ctx.save();
    ctx.beginPath();
    // The map projection stops at 85, but the texture goes to the poles; reach them
    // when the box does, otherwise a blank strip shows at the top and bottom
    const top = latMax >= 85 ? 90 : latMax;
    const bottom = latMin <= -80 ? -90 : latMin;
    ctx.rect(px(lonMin), py(top), px(lonMax) - px(lonMin), py(bottom) - py(top));
    ctx.clip();

    setLoading(true);
    const o = 0.5; // tiles overlap by half a pixel so no thin lines show between them
    const jobs: Promise<boolean>[] = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        jobs.push(
          loadTile(`${base}&tilematrix=${zoom}&tilerow=${y}&tilecol=${x}`).then((img) => {
            if (img && !cancelled) ctx.drawImage(img, x * 256 - o, y * 256 - o, 256 + 2 * o, 256 + 2 * o);
            return img !== null;
          }),
        );
      }
    }

    // Same Esri layers as the flat map; zoom + 1 matches the texture width
    const overlays: Promise<HTMLCanvasElement>[] = [];
    if (showBorders) {
      overlays.push(loadOverlay("Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}", zoom + 1));
    }
    if (showLabels) {
      overlays.push(loadOverlay("Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}", zoom + 1));
    }

    Promise.all([Promise.all(jobs), Promise.all(overlays)]).then(([results, images]) => {
      if (cancelled) return;
      if (!results.some(Boolean)) {
        setUrl(null);
        setLoading(false);
        setError(`No ocean tiles could be loaded for ${resolved.def.label} (${resolved.time}).`);
        return;
      }
      ctx.restore(); // labels cover the whole globe, not just the box
      images.forEach((image) => ctx.drawImage(image, 0, 0));
      smoothSeam(canvas);
      canvas.toBlob((blob) => {
        if (cancelled || !blob) return;
        setUrl(URL.createObjectURL(blob));
        setLoading(false);
      }, "image/png");
    });

    return () => {
      cancelled = true;
    };
  }, [enabled, group, variable, period, date, depth, colourmap, reverse, rangeMin, rangeMax, latMin, latMax, lonMin, lonMax, refreshKey, showBorders, showLabels, transparentLand, zoom]);

  // Free the previous image once a new one replaces it
  useRevokeLater(url);

  return { url, loading, error };
}

/** Use this when you want the texture without showing the flat map. */
export function useOceanTexture(
  form: OceanFormValues,
  zoom = 3,
  options: { transparentLand?: boolean; showLabels?: boolean; showBorders?: boolean } = {},
) {
  return useStitchedTexture({ ...formToProps(form), ...options }, zoom, true);
}

/* ------------------------------------------------------------------ */
/* One depth layer for the volume view, abortable                       */
/* ------------------------------------------------------------------ */

const loadTileAbortable = (src: string, signal: AbortSignal) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    if (signal.aborted) return resolve(null);
    const img = new Image();
    const finish = (result: HTMLImageElement | null) => {
      signal.removeEventListener("abort", stop);
      img.onload = img.onerror = null;
      resolve(result);
    };
    const stop = () => {
      finish(null);
      img.src = ""; // cancels the download
    };
    signal.addEventListener("abort", stop);
    img.crossOrigin = "anonymous";
    img.onload = () => finish(img);
    img.onerror = () => finish(null);
    img.src = src;
  });

/** Whole-world canvas of one depth, land see-through. null if aborted or no tiles. */
export async function buildDepthTexture(form: OceanFormValues, depth: number, zoom: number, signal: AbortSignal) {
  const { group, variable, period, date, colourmap, box } = formToProps(form);
  const resolved = resolveLayer(group, variable, period, date);
  if (!resolved.ok) throw new Error(resolved.error);
  const problem = boxProblem(box);
  if (problem) throw new Error(problem);

  const style = buildStyle(colourmap, false, undefined, undefined, resolved.def.range);
  const base = wmtsBase(resolved, style, "EPSG:4326", depth, 0);
  const cols = 2 ** (zoom + 1);
  const rows = 2 ** zoom;
  const canvas = document.createElement("canvas");
  canvas.width = cols * 256;
  canvas.height = rows * 256;
  const ctx = canvas.getContext("2d")!;

  const jobs: Promise<boolean>[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      jobs.push(
        loadTileAbortable(`${base}&tilematrix=${zoom}&tilerow=${y}&tilecol=${x}`, signal).then((img) => {
          if (img && !signal.aborted) ctx.drawImage(img, x * 256, y * 256, 256, 256);
          return img !== null;
        }),
      );
    }
  }
  const results = await Promise.all(jobs);
  if (signal.aborted || !results.some(Boolean)) return null;
  smoothSeam(canvas);
  return canvas;
}

/* ------------------------------------------------------------------ */
/* Depth (seabed) texture, aligned with the data texture                */
/* ------------------------------------------------------------------ */

const DEPTH_PATH = "Ocean/World_Ocean_Base/MapServer/tile/{z}/{y}/{x}";

// Same canvas size, projection, box and pole handling as the data texture,
// so the two images line up pixel for pixel
function useStitchedDepth(
  settings: { box?: Box; depthGrayscale?: boolean },
  zoom: number,
  enabled: boolean,
) {
  const { box = GLOBAL_BOX, depthGrayscale = false } = settings;
  const { latMin, latMax, lonMin, lonMax } = box;

  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    const problem = boxProblem({ latMin, latMax, lonMin, lonMax });
    setError(problem);
    if (problem) {
      setUrl(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    // fillPoles closes the hole the Mercator tiles leave above 85 degrees (Antarctica and the Arctic)
    loadOverlay(DEPTH_PATH, zoom + 1, true).then((img) => {
      if (cancelled) return;
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d")!;

      const px = (lon: number) => ((lon + 180) / 360) * canvas.width;
      const py = (lat: number) => ((90 - lat) / 180) * canvas.height;
      const top = latMax >= 85 ? 90 : latMax;
      const bottom = latMin <= -80 ? -90 : latMin;
      ctx.beginPath();
      ctx.rect(px(lonMin), py(top), px(lonMax) - px(lonMin), py(bottom) - py(top));
      ctx.clip();
      ctx.drawImage(img, 0, 0);

      if (depthGrayscale) {
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = data.data;
        for (let i = 0; i < d.length; i += 4) {
          const g = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
          d[i] = d[i + 1] = d[i + 2] = g;
        }
        ctx.putImageData(data, 0, 0);
      }

      smoothSeam(canvas);
      canvas.toBlob((blob) => {
        if (cancelled || !blob) return;
        setUrl(URL.createObjectURL(blob));
        setLoading(false);
      }, "image/png");
    });

    return () => {
      cancelled = true;
    };
  }, [enabled, depthGrayscale, latMin, latMax, lonMin, lonMax, zoom]);

  useRevokeLater(url);

  return { url, loading, error };
}

/** Seabed image with the same size, region and alignment as useOceanTexture. */
export function useOceanDepthTexture(
  form: OceanFormValues,
  zoom = 3,
  options: { grayscale?: boolean } = {},
) {
  const { box } = formToProps(form);
  return useStitchedDepth({ box, depthGrayscale: options.grayscale }, zoom, true);
}

/* ------------------------------------------------------------------ */
/* Borders and labels texture (transparent), aligned with the others    */
/* ------------------------------------------------------------------ */

// Same canvas size and projection as the data and depth textures, so all three line up pixel for pixel.
// Everything except borders and labels stays see-through, so it can sit on a second sphere above the data one.
function useStitchedOverlay(
  settings: { showBorders?: boolean; showLabels?: boolean },
  zoom: number,
  enabled: boolean,
) {
  const { showBorders = true, showLabels = true } = settings;
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    setLoading(true);

    const jobs: Promise<HTMLCanvasElement>[] = [];
    if (showBorders) jobs.push(loadOverlay("Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}", zoom + 1));
    if (showLabels) jobs.push(loadOverlay("Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}", zoom + 1));

    Promise.all(jobs).then((images) => {
      if (cancelled) return;
      const size = 2 ** (zoom + 1) * 256; // equals the data texture width
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size / 2; // equals the data texture height
      const ctx = canvas.getContext("2d")!;
      images.forEach((image) => ctx.drawImage(image, 0, 0));
      smoothSeam(canvas);
      canvas.toBlob((blob) => {
        if (cancelled || !blob) return;
        setUrl(URL.createObjectURL(blob));
        setLoading(false);
      }, "image/png");
    });

    return () => {
      cancelled = true;
    };
  }, [enabled, showBorders, showLabels, zoom]);

  useRevokeLater(url);

  return { url, loading };
}

/** Transparent borders and labels image with the same size and alignment as useOceanTexture and useOceanDepthTexture. */
export function useOceanOverlayTexture(
  form: OceanFormValues,
  zoom = 3,
  options: { borders?: boolean; labels?: boolean } = {},
) {
  return useStitchedOverlay(
    { showBorders: options.borders ?? form.borders, showLabels: options.labels ?? form.label },
    zoom,
    true,
  );
}

/* ================================================================== */
/* 7. Vector field for the moving arrows                               */
/* ================================================================== */

// Tiles are requested with the "jet" colour map and a known range, then each colour is turned back into a number.
let jetTable: Uint8Array | null = null;
function jetIndex(r: number, g: number, b: number) {
  if (!jetTable) {
    const clamp = (x: number) => Math.max(0, Math.min(1, x));
    const lut: number[][] = [];
    for (let i = 0; i < 256; i++) {
      const x = i / 255;
      lut.push([
        clamp(1.5 - Math.abs(4 * x - 3)) * 255,
        clamp(1.5 - Math.abs(4 * x - 2)) * 255,
        clamp(1.5 - Math.abs(4 * x - 1)) * 255,
      ]);
    }
    jetTable = new Uint8Array(32 * 32 * 32);
    for (let ri = 0; ri < 32; ri++) {
      for (let gi = 0; gi < 32; gi++) {
        for (let bi = 0; bi < 32; bi++) {
          let best = 0;
          let bestD = Infinity;
          for (let i = 0; i < 256; i++) {
            const dr = lut[i][0] - (ri * 8 + 4);
            const dg = lut[i][1] - (gi * 8 + 4);
            const db = lut[i][2] - (bi * 8 + 4);
            const dd = dr * dr + dg * dg + db * db;
            if (dd < bestD) {
              bestD = dd;
              best = i;
            }
          }
          jetTable[(ri << 10) | (gi << 5) | bi] = best;
        }
      }
    }
  }
  return jetTable[((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)];
}

const FIELD_ZOOM = 2; // 8 x 4 tiles = 2048 x 1024, sampled every second pixel

async function loadScalarField(base: string, min: number, max: number) {
  const cols = 2 ** (FIELD_ZOOM + 1);
  const rows = 2 ** FIELD_ZOOM;
  const canvas = document.createElement("canvas");
  canvas.width = cols * 256;
  canvas.height = rows * 256;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;

  const jobs: Promise<boolean>[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      jobs.push(
        loadTile(`${base}&tilematrix=${FIELD_ZOOM}&tilerow=${y}&tilecol=${x}`).then((img) => {
          if (img) ctx.drawImage(img, x * 256, y * 256, 256, 256);
          return img !== null;
        }),
      );
    }
  }
  const ok = (await Promise.all(jobs)).some(Boolean);
  if (!ok) return null;

  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const w = canvas.width / 2;
  const h = canvas.height / 2;
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = (y * 2 * canvas.width + x * 2) * 4;
      out[y * w + x] = data[p + 3] < 200 ? NaN : min + (jetIndex(data[p], data[p + 1], data[p + 2]) / 255) * (max - min);
    }
  }
  return { data: out, width: w, height: h };
}

async function loadFlowField(
  spec: VectorSpec,
  group: GroupKey | undefined,
  period: Period,
  date: string,
  depth: number,
  cacheBust: number,
): Promise<FlowField | null> {
  const component = async (variable: string, min: number, max: number) => {
    const r = resolveLayer(group, variable, period, date);
    if (!r.ok) return null;
    return loadScalarField(wmtsBase(r, `cmap:jet,range=${min}/${max}`, "EPSG:4326", depth, cacheBust), min, max);
  };

  if (spec.kind === "uv") {
    const [u, v] = await Promise.all([component(spec.u, -spec.range, spec.range), component(spec.v, -spec.range, spec.range)]);
    if (!u || !v) return null;
    return { width: u.width, height: u.height, u: u.data, v: v.data, maxMag: spec.range };
  }

  const [dir, mag] = await Promise.all([component(spec.dir, 0, 360), component(spec.mag, 0, spec.magMax)]);
  if (!dir || !mag) return null;
  const u = new Float32Array(dir.data.length);
  const v = new Float32Array(dir.data.length);
  for (let i = 0; i < u.length; i++) {
    // Wave direction is the direction the waves come from, so they travel the opposite way
    const rad = (dir.data[i] * Math.PI) / 180;
    const m = Math.max(mag.data[i], 0.25);
    u[i] = -Math.sin(rad) * m;
    v[i] = -Math.cos(rad) * m;
  }
  return { width: dir.width, height: dir.height, u, v, maxMag: spec.magMax };
}

/* ================================================================== */
/* 8. Component                                                        */
/* ================================================================== */

// Reports which layer is failing and retries a failed tile once
function watchLayer(
  layer: Leaflet.TileLayer,
  name: string,
  problems: Set<string>,
  report: (message: string) => void,
  onResult?: (hasTiles: boolean) => void,
) {
  const retried = new Set<string>();
  let loaded = 0;
  let failed = 0;
  layer.on("loading", () => {
    loaded = 0;
    failed = 0;
  });
  layer.on("tileload", () => {
    loaded++;
    onResult?.(true);
  });
  layer.on("tileerror", (e: Leaflet.TileErrorEvent) => {
    const img = e.tile as HTMLImageElement;
    const src = img.src;
    if (!retried.has(src)) {
      retried.add(src);
      const sep = src.includes("?") ? "&" : "?";
      setTimeout(() => {
        img.src = src + sep + "retry=1";
      }, 700 + Math.random() * 800);
    } else {
      failed++;
      problems.add(name);
      report("Tiles failed to load from: " + Array.from(problems).join(", ") + ". Refresh the map to try again.");
    }
  });
  layer.on("load", () => {
    if (failed === 0) problems.delete(name);
    if (loaded === 0 && failed > 0) onResult?.(false);
  });
  return layer;
}

// Maps with the same syncGroup follow each other
const syncRegistry = new Map<string, Set<Leaflet.Map>>();
let syncLock = false;

const NO_MARKERS: MarkerItem[] = [];

const OceanMap = forwardRef<OceanMapHandle, OceanMapProps>(function OceanMap({
  variable,
  group,
  period = "day",
  date,
  depth = LEVELS[0],
  colourmap = "thermal",
  reverse = false,
  rangeMin,
  rangeMax,
  box: boxProp = GLOBAL_BOX,
  ocean,
  showBorders = true,
  showLabels = false,
  showZoomControl = false,
  refreshKey = 0,
  showVectors = false,
  syncGroup,
  markerId = "default",
  showMarkers = true,
  allowMarkerPlacing = true,
  showError = true,
  onError,
  onStatus,
  onTestTileUrl,
  onPick,
  onTextureUrl,
  textureZoom = 3,
  transparentLand = false,
  onDepthTextureUrl,
  depthGrayscale = false,
  onOverlayTextureUrl,
  showLoader = true,
  onLoadingChange,
}, ref) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const mapElRef = useRef<HTMLDivElement>(null);
  const leafletRef = useRef<LeafletModule | null>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const zoomRef = useRef<Leaflet.Control.Zoom | null>(null);
  const layers = useRef<{
    base?: Leaflet.TileLayer;
    borders?: Leaflet.TileLayer;
    labels?: Leaflet.TileLayer;
    data?: Leaflet.TileLayer;
  }>({});
  const problems = useRef(new Set<string>());
  const markerLayers = useRef(new Map<string, Leaflet.Marker>());
  const [ready, setReady] = useState(false);

  // The ocean preset wins over a custom box
  const box: Box = ocean && ocean !== "custom" ? REGIONS[ocean].box : boxProp;

  // Always call the latest callbacks without re-running the effects
  const callbacks = useRef({ onStatus, onTestTileUrl, onPick, onTextureUrl, onLoadingChange, onDepthTextureUrl, onOverlayTextureUrl, onError });
  callbacks.current = { onStatus, onTestTileUrl, onPick, onTextureUrl, onLoadingChange, onDepthTextureUrl, onOverlayTextureUrl, onError };
  const report = (message: string) => callbacks.current.onStatus?.(message);

  // Markers: one shared store, this map reads the list with its markerId
  const markerStore = useOptionalMarkerStore();
  const markerItems = markerStore?.markers[markerId] ?? NO_MARKERS;
  const markerApi = useRef({ store: markerStore, markerId, canPlace: false });
  markerApi.current = { store: markerStore, markerId, canPlace: Boolean(markerStore) && showMarkers && allowMarkerPlacing };

  // refresh() from a parent bumps this; the refreshKey prop still works too
  const [tick, setTick] = useState(0);
  useImperativeHandle(ref, () => ({ refresh: () => setTick((t) => t + 1) }), []);

  // Manual refresh adds a changing number to the tile URLs
  const refreshTotal = refreshKey + tick;
  const cacheBust = useMemo(() => (refreshTotal ? Date.now() : 0), [refreshTotal]);

  // What to show, worked out from group, variable, period and date
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const resolved = useMemo(
    () => resolveLayer(group, variable, period, date, mounted),
    [group, variable, period, date, mounted],
  );
  const [tileError, setTileError] = useState<string | null>(null);
  const [vectorError, setVectorError] = useState<string | null>(null);
  const errorMessage = !resolved.ok ? resolved.error : tileError ?? vectorError;
  const noteMessage = resolved.ok ? resolved.note ?? null : null;
  useEffect(() => {
    callbacks.current.onError?.(errorMessage);
  }, [errorMessage]);

  // Globe texture, only when someone asks for it
  const texture = useStitchedTexture(
    { group, variable, period, date, depth, colourmap, reverse, rangeMin, rangeMax, box, refreshKey: cacheBust, showBorders: showBorders && !onOverlayTextureUrl, showLabels: showLabels && !onOverlayTextureUrl, transparentLand },
    textureZoom,
    Boolean(onTextureUrl),
  );
  useEffect(() => {
    callbacks.current.onTextureUrl?.(texture.url);
  }, [texture.url]);

  // Seabed depth image, only when someone asks for it
  const depth_ = useStitchedDepth({ box, depthGrayscale }, textureZoom, Boolean(onDepthTextureUrl));
  useEffect(() => {
    callbacks.current.onDepthTextureUrl?.(depth_.url);
  }, [depth_.url]);

  // Transparent borders and labels image, only when someone asks for it
  const overlay_ = useStitchedOverlay({ showBorders, showLabels }, textureZoom, Boolean(onOverlayTextureUrl));
  useEffect(() => {
    callbacks.current.onOverlayTextureUrl?.(overlay_.url);
  }, [overlay_.url]);

  // Loading state for the flat map and the texture
  const [mapLoading, setMapLoading] = useState(false);
  const isLoading = mapLoading || texture.loading || depth_.loading || overlay_.loading;
  useEffect(() => {
    callbacks.current.onLoadingChange?.(isLoading);
  }, [isLoading]);

  // The box as plain numbers, so effects only re-run when a value really changes
  const { latMin, latMax, lonMin, lonMax } = box;

  /* 1. Create the map once ---------------------------------------- */
  useEffect(() => {
    let cancelled = false;
    let map: Leaflet.Map | undefined;

    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !mapElRef.current) return;
      leafletRef.current = L;

      map = L.map(mapElRef.current, {
        zoomControl: false, // added/removed by effect 1b based on showZoomControl
        zoomSnap: 0.1,
        zoomDelta: 0.5,
        maxZoom: 9,
        maxBoundsViscosity: 1.0,
        worldCopyJump: false,
      });
      map.createPane("data").style.zIndex = "300";
      const labelPane = map.createPane("labels");
      labelPane.style.zIndex = "650";
      labelPane.style.pointerEvents = "none";

      map.on("click", (e: Leaflet.LeafletMouseEvent) => {
        const { lat, lng } = e.latlng;
        callbacks.current.onPick?.(lat, lng);
        const api = markerApi.current;
        if (api.canPlace && api.store) api.store.add(api.markerId, lat, lng);
      });
      mapRef.current = map;
      setReady(true);
    })();

    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
      zoomRef.current = null;
      layers.current = {};
      markerLayers.current.clear();
      setReady(false);
    };
  }, []);

  /* 1b. Show or hide the zoom buttons ------------------------------ */
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!ready || !L || !map) return;

    if (showZoomControl && !zoomRef.current) {
      zoomRef.current = L.control.zoom({ position: "topleft" }).addTo(map);
    } else if (!showZoomControl && zoomRef.current) {
      zoomRef.current.remove();
      zoomRef.current = null;
    }
  }, [ready, showZoomControl]);

  /* 2. Size the map to the region so there is no empty space -------- */
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    const wrap = wrapRef.current;
    const el = mapElRef.current;
    if (!ready || !L || !map || !wrap || !el) return;

    const problem = boxProblem({ latMin, latMax, lonMin, lonMax });
    if (problem) {
      report(problem);
      return;
    }
    const bounds = L.latLngBounds([latMin, lonMin], [latMax, lonMax]);

    const apply = () => {
      const crs = L.CRS.EPSG3857;
      const a = crs.latLngToPoint(bounds.getSouthWest(), 0);
      const b = crs.latLngToPoint(bounds.getNorthEast(), 0);
      const aspect = Math.abs(b.x - a.x) / Math.abs(a.y - b.y);
      const W = wrap.clientWidth - 4;
      const H = wrap.clientHeight - 4;
      if (W <= 0 || H <= 0) return;
      let w: number;
      let h: number;
      if (W / H > aspect) {
        h = H;
        w = H * aspect;
      } else {
        w = W;
        h = W / aspect;
      }
      el.style.width = Math.floor(w) + "px";
      el.style.height = Math.floor(h) + "px";

      map.setMaxBounds(L.latLngBounds([-90, -180], [90, 180])); // loosen before fitting
      map.setMinZoom(0);
      map.invalidateSize({ animate: false });
      map.fitBounds(bounds, { animate: false });
      map.setMinZoom(map.getZoom());
      map.setMaxBounds(bounds);
    };

    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, [ready, latMin, latMax, lonMin, lonMax]);

  /* 3. Base map, borders and labels (keyless Esri tiles) ------------ */
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!ready || !L || !map) return;
    if (boxProblem({ latMin, latMax, lonMin, lonMax })) return;

    const bounds = L.latLngBounds([latMin, lonMin], [latMax, lonMax]);
    const old = layers.current;
    [old.base, old.borders, old.labels].forEach((l) => l && map.removeLayer(l));
    problems.current.clear();

    const make = (path: string, name: string, options: Leaflet.TileLayerOptions) =>
      watchLayer(
        L.tileLayer(ESRI + path, { noWrap: true, bounds, maxNativeZoom: 12, ...options }),
        name,
        problems.current,
        report,
      );

    layers.current.base = make("Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}", "base map (Esri)", {
      attribution: "Tiles © Esri",
    }).addTo(map);
    layers.current.borders = make(
      "Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
      "borders (Esri)",
      { pane: "labels", attribution: "© Esri" },
    );
    layers.current.labels = make(
      "Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
      "more labels (Esri)",
      { pane: "labels", attribution: "© Esri" },
    );
  }, [ready, latMin, latMax, lonMin, lonMax]);

  /* 4. Show or hide borders and labels ------------------------------ */
  useEffect(() => {
    const map = mapRef.current;
    const { borders, labels } = layers.current;
    if (!ready || !map) return;
    if (borders) (showBorders ? borders.addTo(map) : map.removeLayer(borders));
    if (labels) (showLabels ? labels.addTo(map) : map.removeLayer(labels));
  }, [ready, latMin, latMax, lonMin, lonMax, showBorders, showLabels]);

  /* 5. Ocean data from Copernicus Marine ---------------------------- */
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!ready || !L || !map) return;

    if (layers.current.data) {
      map.removeLayer(layers.current.data);
      layers.current.data = undefined;
    }
    setMapLoading(false);
    setTileError(null);
    problems.current.delete("ocean data (Copernicus)");

    // Unknown variable, missing .env id, period without data or a half-typed date: show the error, request nothing
    if (!resolved.ok) {
      report(resolved.error);
      return;
    }
    if (boxProblem({ latMin, latMax, lonMin, lonMax })) return;

    const style = buildStyle(colourmap, reverse, rangeMin, rangeMax, resolved.def.range);
    const url = wmtsBase(resolved, style, "EPSG:3857", depth, cacheBust) + "&tilematrix={z}&tilerow={y}&tilecol={x}";

    callbacks.current.onTestTileUrl?.(url.replace("{z}", "1").replace("{y}", "0").replace("{x}", "1"));

    const label = resolved.def.label;
    report(`Loading ${label}...`);
    const bounds = L.latLngBounds([latMin, lonMin], [latMax, lonMax]);
    const layer = watchLayer(
      L.tileLayer(url, {
        noWrap: true,
        bounds,
        pane: "data",
        opacity: 0.9,
        maxNativeZoom: 7,
        attribution: "E.U. Copernicus Marine Service Information",
      }),
      "ocean data (Copernicus)",
      problems.current,
      report,
      (hasTiles) => setTileError(hasTiles ? null : `No ${label} data was returned for ${resolved.time}. This dataset may not cover that date or depth.`),
    );
    layer.on("loading", () => setMapLoading(true));
    layer.on("load", () => {
      setMapLoading(false);
      if (problems.current.size === 0) report(`${label} | ${resolved.time}`);
    });
    setMapLoading(true);
    layer.addTo(map);
    layers.current.data = layer;
  }, [ready, latMin, latMax, lonMin, lonMax, resolved, depth, colourmap, reverse, rangeMin, rangeMax, cacheBust]);

  /* 6. Moving vectors ----------------------------------------------- */
  const vectorSpec = resolved.ok ? resolved.def.vector : undefined;
  useEffect(() => {
    const map = mapRef.current;
    setVectorError(null);
    if (!ready || !map || !showVectors || !vectorSpec || !resolved.ok) return;

    let cancelled = false;
    let stop: (() => void) | undefined;
    loadFlowField(vectorSpec, group, period, date, depth, cacheBust).then((field) => {
      if (cancelled) return;
      if (!field) {
        setVectorError(`Vector data for ${resolved.def.label} could not be loaded.`);
        return;
      }
      stop = startFlow(map, field, { box: { latMin, latMax, lonMin, lonMax } });
    });
    return () => {
      cancelled = true;
      stop?.();
    };
    // resolved is derived from group, variable, period and date, which are listed below
  }, [ready, showVectors, vectorSpec, group, variable, period, date, depth, cacheBust, latMin, latMax, lonMin, lonMax]);

  /* 7. Markers ------------------------------------------------------- */
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!ready || !L || !map) return;
    const live = markerLayers.current;

    if (!showMarkers) {
      live.forEach((m) => m.remove());
      live.clear();
      return;
    }

    const ids = new Set(markerItems.map((m) => m.id));
    live.forEach((m, id) => {
      if (!ids.has(id)) {
        m.remove();
        live.delete(id);
      }
    });

    markerItems.forEach((item, index) => {
      const label = item.name || `Marker ${index + 1}`;
      const existing = live.get(item.id);
      if (existing) {
        const at = existing.getLatLng();
        if (at.lat !== item.lat || at.lng !== item.lon) existing.setLatLng([item.lat, item.lon]);
        existing.setTooltipContent(label);
        return;
      }
      const marker = L.marker([item.lat, item.lon], {
        draggable: true,
        icon: L.divIcon({
          className: "",
          html: '<div style="width:14px;height:14px;border-radius:50%;background:#ef4444;border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.45)"></div>',
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        }),
      });
      marker.bindTooltip(label, { direction: "top", offset: [0, -8] });
      marker.on("dragend", () => {
        const p = marker.getLatLng();
        const api = markerApi.current;
        api.store?.update(api.markerId, item.id, {
          lat: Math.max(-90, Math.min(90, p.lat)),
          lon: Math.max(-180, Math.min(180, p.lng)),
        });
      });
      marker.addTo(map);
      live.set(item.id, marker);
    });
  }, [ready, showMarkers, markerItems]);

  /* 8. Follow the other maps of the same syncGroup ------------------- */
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !syncGroup) return;

    const members = syncRegistry.get(syncGroup) ?? new Set<Leaflet.Map>();
    syncRegistry.set(syncGroup, members);
    members.add(map);

    const onMove = () => {
      if (syncLock) return;
      syncLock = true;
      try {
        const center = map.getCenter();
        const zoom = map.getZoom();
        members.forEach((other) => {
          if (other !== map) other.setView(center, zoom, { animate: false });
        });
      } finally {
        syncLock = false;
      }
    };
    map.on("move", onMove);

    return () => {
      map.off("move", onMove);
      members.delete(map);
      if (members.size === 0) syncRegistry.delete(syncGroup);
    };
  }, [ready, syncGroup]);

  const banner = (text: string, error: boolean) => (
    <div
      role={error ? "alert" : "status"}
      style={{
        position: "absolute",
        left: 12,
        right: 12,
        top: 12,
        zIndex: 1100,
        padding: "8px 12px",
        borderRadius: 8,
        fontSize: 13,
        pointerEvents: "none",
        background: error ? "#fef2f2" : "#eff6ff",
        color: error ? "#991b1b" : "#1e3a8a",
        border: `1px solid ${error ? "#fecaca" : "#bfdbfe"}`,
      }}
    >
      {text}
    </div>
  );

  return (
    <div
      ref={wrapRef}
      style={{ position: "relative", width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}
    >
      <div ref={mapElRef} style={{ background: "#e8edf2" }} />
      {showError && errorMessage && banner(errorMessage, true)}
      {showError && !errorMessage && noteMessage && banner(noteMessage, false)}
      {showLoader && isLoading && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 1000,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
            background: "rgba(255,255,255,0.55)",
            color: "#334155",
            fontSize: 14,
            pointerEvents: "none",
          }}
        >
          <style>{"@keyframes oceanmap-spin{to{transform:rotate(360deg)}}"}</style>
          <div
            style={{
              width: 34,
              height: 34,
              border: "4px solid #cbd5e1",
              borderTopColor: "#0ea5e9",
              borderRadius: "50%",
              animation: "oceanmap-spin 0.8s linear infinite",
            }}
          />
          Loading ocean data...
        </div>
      )}
    </div>
  );
});

export default OceanMap;
