"use client";

import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import type * as Leaflet from "leaflet";

type LeafletModule = typeof Leaflet;

/* ------------------------------------------------------------------ */
/* Data you can reuse to build your own controls                       */
/* ------------------------------------------------------------------ */

const PRODUCT = "GLOBAL_ANALYSISFORECAST_PHY_001_024";
const SUFFIX = "_anfc_0.083deg_P1D-m_202406";
const SURFACE = `cmems_mod_glo_phy${SUFFIX}`;

export const VARIABLES = {
  thetao: { label: "Temperature", dataset: `cmems_mod_glo_phy-thetao${SUFFIX}`, hasDepth: true },
  so: { label: "Salinity", dataset: `cmems_mod_glo_phy-so${SUFFIX}`, hasDepth: true },
  uo: { label: "Eastward current", dataset: `cmems_mod_glo_phy-cur${SUFFIX}`, hasDepth: true },
  vo: { label: "Northward current", dataset: `cmems_mod_glo_phy-cur${SUFFIX}`, hasDepth: true },
  wo: { label: "Upward current", dataset: `cmems_mod_glo_phy-wcur${SUFFIX}`, hasDepth: true },
  zos: { label: "Sea surface height", dataset: SURFACE, hasDepth: false },
  mlotst: { label: "Mixed layer thickness", dataset: SURFACE, hasDepth: false },
  tob: { label: "Sea floor temperature", dataset: SURFACE, hasDepth: false },
  sob: { label: "Sea floor salinity", dataset: SURFACE, hasDepth: false },
} as const;
export type VariableKey = keyof typeof VARIABLES;

/** Model depth levels in metres. Only the first two are full precision. */
export const LEVELS = [
  0.49402499198913574, 1.5413750410079956, 2.646, 3.819, 5.078, 7.929, 11.405,
  15.81, 21.599, 29.444, 40.344, 55.764, 77.854, 109.729, 155.851, 222.475,
  318.127, 453.938, 643.567, 902.339, 1245.29, 1684.28, 2225.08, 2865.7,
  3597.03, 4405.22, 5274.78,
];

export const COLOURMAPS = ["thermal", "plasma", "inferno", "viridis", "magma", "jet"] as const;
export type Colourmap = (typeof COLOURMAPS)[number];

export interface Box {
  latMin: number;
  latMax: number;
  lonMin: number;
  lonMax: number;
}

export const GLOBAL_BOX: Box = { latMin: -80, latMax: 85, lonMin: -180, lonMax: 180 };

export const REGIONS: Record<string, { label: string; box: Box }> = {
  global: { label: "Global", box: GLOBAL_BOX },
  indian: { label: "Indian Ocean", box: { latMin: -40, latMax: 30, lonMin: 20, lonMax: 120 } },
  indiaseas: { label: "India and nearby seas", box: { latMin: 0, latMax: 30, lonMin: 55, lonMax: 100 } },
  arabian: { label: "Arabian Sea", box: { latMin: 5, latMax: 27, lonMin: 50, lonMax: 78 } },
  bengal: { label: "Bay of Bengal", box: { latMin: 5, latMax: 23, lonMin: 78, lonMax: 100 } },
  atlantic: { label: "Atlantic Ocean", box: { latMin: -60, latMax: 65, lonMin: -80, lonMax: 20 } },
  westpac: { label: "West Pacific", box: { latMin: -40, latMax: 50, lonMin: 95, lonMax: 180 } },
  eastpac: { label: "East Pacific", box: { latMin: -60, latMax: 60, lonMin: -180, lonMax: -70 } },
  southern: { label: "Southern Ocean", box: { latMin: -80, latMax: -40, lonMin: -180, lonMax: 180 } },
  arctic: { label: "Arctic Ocean", box: { latMin: 60, latMax: 85, lonMin: -180, lonMax: 180 } },
  med: { label: "Mediterranean Sea", box: { latMin: 30, latMax: 46, lonMin: -6, lonMax: 37 } },
  caribbean: { label: "Gulf of Mexico / Caribbean", box: { latMin: 8, latMax: 31, lonMin: -100, lonMax: -60 } },
};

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

/** Returns a message if the box is unusable, otherwise null. */
export function boxProblem(b: Box): string | null {
  const nums = [b.latMin, b.latMax, b.lonMin, b.lonMax];
  if (!nums.every(Number.isFinite)) return "Latitude and longitude must be numbers.";
  if (!(b.latMin < b.latMax && b.lonMin < b.lonMax)) return "Minimum must be below maximum for latitude and longitude.";
  if (b.latMin < -85 || b.latMax > 85) return "Latitude must be within -85 to 85 (map projection limit).";
  if (b.lonMin < -180 || b.lonMax > 180) return "Longitude must be within -180 to 180.";
  return null;
}

/* ------------------------------------------------------------------ */
/* Component props                                                     */
/* ------------------------------------------------------------------ */

export interface OceanMapProps {
  variable: VariableKey;
  /** YYYY-MM-DD */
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
  showBorders?: boolean;
  showLabels?: boolean;
  /** Show the + / - zoom buttons. Off by default. */
  showZoomControl?: boolean;
  /** Change this number to force fresh tiles (manual refresh). */
  refreshKey?: number;
  onStatus?: (message: string) => void;
  /** Receives the URL of one real tile, handy for debugging a blank map. */
  onTestTileUrl?: (url: string) => void;
  onPick?: (lat: number, lon: number) => void;
  /** Receives a whole-world image URL for useTexture. Built only when this is set. */
  onTextureUrl?: (url: string | null) => void;
  /** Texture size: 2 gives 2048x1024, 3 gives 4096x2048. */
  textureZoom?: number;
  /** Leave land and missing data see-through in the texture. Off by default. */
  transparentLand?: boolean;
  /** Receives a seabed depth image (same size, region and alignment as the data texture). */
  onDepthTextureUrl?: (url: string | null) => void;
  /** Depth image in black and white, handy for bumpMap or displacementMap. */
  depthGrayscale?: boolean;
  /** Show the built-in loading overlay. On by default. */
  showLoader?: boolean;
  /** Fires when loading starts or stops, if you want your own loader. */
  onLoadingChange?: (loading: boolean) => void;
}

/** What a parent gets from ref: call ref.current?.refresh() from a button. */
export interface OceanMapHandle {
  refresh: () => void;
}

/* ------------------------------------------------------------------ */
/* Globe texture                                                       */
/* ------------------------------------------------------------------ */

/** Matches FormState from your form context. */
export interface OceanFormValues {
  data: VariableKey;
  color: Colourmap;
  depth: string;
  date: string;
  max_lat: string;
  min_lat: string;
  max_long: string;
  min_long: string;
  label: boolean;
}

// An empty input becomes NaN, not 0
const toNumber = (v: string) => (v.trim() === "" ? NaN : Number(v));

/** Turns the form into OceanMap props. */
export function formToProps(form: OceanFormValues) {
  const depth = toNumber(form.depth);
  return {
    variable: form.data,
    colourmap: form.color,
    date: form.date,
    depth: Number.isFinite(depth) ? depth : LEVELS[0],
    box: {
      latMin: toNumber(form.min_lat),
      latMax: toNumber(form.max_lat),
      lonMin: toNumber(form.min_long),
      lonMax: toNumber(form.max_long),
    },
    showLabels: form.label,
  };
}

type TextureSettings = Pick<
  OceanMapProps,
  "variable" | "date" | "depth" | "colourmap" | "reverse" | "rangeMin" | "rangeMax" | "box" | "refreshKey" | "showBorders" | "showLabels" | "transparentLand"
>;

const loadTile = (src: string) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous"; // needed to export the canvas
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

// Esri tiles are Web Mercator, so stretch them row by row to fit the sphere
async function loadOverlay(path: string, z: number) {
  const count = 2 ** z;
  const size = count * 256;
  const merc = document.createElement("canvas");
  merc.width = merc.height = size;
  const mctx = merc.getContext("2d")!;

  const jobs: Promise<void>[] = [];
  for (let y = 0; y < count; y++) {
    for (let x = 0; x < count; x++) {
      const src = ESRI + path.replace("{z}", String(z)).replace("{y}", String(y)).replace("{x}", String(x));
      jobs.push(
        loadTile(src).then((img) => {
          if (img) mctx.drawImage(img, x * 256, y * 256, 256, 256);
        }),
      );
    }
  }
  await Promise.all(jobs);

  const out = document.createElement("canvas");
  out.width = size;
  out.height = size / 2;
  const octx = out.getContext("2d")!;
  for (let row = 0; row < out.height; row++) {
    const lat = 90 - ((row + 0.5) / out.height) * 180;
    if (Math.abs(lat) > 85.05) continue; // Mercator stops here
    const rad = (lat * Math.PI) / 180;
    const sy = ((1 - Math.asinh(Math.tan(rad)) / Math.PI) / 2) * size;
    octx.drawImage(merc, 0, Math.min(Math.floor(sy), size - 1), size, 1, 0, row, size, 1);
  }
  return out;
}

// Stitches Copernicus tiles into one equirectangular image for a sphere
function useStitchedTexture(settings: TextureSettings, zoom: number, enabled: boolean) {
  const {
    variable,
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

    const { min, max } = getDateLimits();
    const problem =
      !date || date < min || date > max
        ? `Pick a date between ${min} and ${max}.`
        : boxProblem({ latMin, latMax, lonMin, lonMax });
    setError(problem);
    if (problem) {
      setUrl(null);
      setLoading(false);
      return;
    }

    const info = VARIABLES[variable];
    let style = `cmap:${colourmap}`;
    if (reverse) style += ",inverse";
    if (rangeMin !== undefined && rangeMax !== undefined && Number.isFinite(rangeMin) && Number.isFinite(rangeMax)) {
      style += `,range=${rangeMin}/${rangeMax}`;
    }

    let base =
      "https://wmts.marine.copernicus.eu/teroWmts/" +
      "?service=WMTS&version=1.0.0&request=GetTile&format=image/png" +
      `&layer=${PRODUCT}/${info.dataset}/${variable}` +
      "&tilematrixset=EPSG:4326" + // lat/lon grid, which is what a sphere needs
      `&time=${date}&style=${encodeURIComponent(style)}`;
    if (info.hasDepth) base += `&elevation=${-Math.abs(depth)}`;
    if (refreshKey) base += `&_cb=${refreshKey}`;

    const cols = 2 ** (zoom + 1);
    const rows = 2 ** zoom;
    const canvas = document.createElement("canvas");
    canvas.width = cols * 256;
    canvas.height = rows * 256;
    const ctx = canvas.getContext("2d")!;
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
    const jobs: Promise<boolean>[] = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        jobs.push(
          loadTile(`${base}&tilematrix=${zoom}&tilerow=${y}&tilecol=${x}`).then((img) => {
            if (img && !cancelled) ctx.drawImage(img, x * 256, y * 256, 256, 256);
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
        setError("No ocean tiles could be loaded.");
        return;
      }
      ctx.restore(); // labels cover the whole globe, not just the box
      images.forEach((image) => ctx.drawImage(image, 0, 0));
      canvas.toBlob((blob) => {
        if (cancelled || !blob) return;
        setUrl(URL.createObjectURL(blob));
        setLoading(false);
      });
    });

    return () => {
      cancelled = true;
    };
  }, [enabled, variable, date, depth, colourmap, reverse, rangeMin, rangeMax, latMin, latMax, lonMin, lonMax, refreshKey, showBorders, showLabels, transparentLand, zoom]);

  // Free the previous image once a new one replaces it
  useEffect(() => {
    if (!url) return;
    return () => URL.revokeObjectURL(url);
  }, [url]);

  return { url, loading, error };
}

/** Use this when you want the texture without showing the flat map. */
export function useOceanTexture(
  form: OceanFormValues,
  zoom = 2,
  options: { transparentLand?: boolean; showLabels?: boolean; showBorders?: boolean } = {},
) {
  return useStitchedTexture({ ...formToProps(form), ...options }, zoom, true);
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
    loadOverlay(DEPTH_PATH, zoom + 1).then((img) => {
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

      canvas.toBlob((blob) => {
        if (cancelled || !blob) return;
        setUrl(URL.createObjectURL(blob));
        setLoading(false);
      });
    });

    return () => {
      cancelled = true;
    };
  }, [enabled, depthGrayscale, latMin, latMax, lonMin, lonMax, zoom]);

  useEffect(() => {
    if (!url) return;
    return () => URL.revokeObjectURL(url);
  }, [url]);

  return { url, loading, error };
}

/** Seabed image with the same size, region and alignment as useOceanTexture. */
export function useOceanDepthTexture(
  form: OceanFormValues,
  zoom = 2,
  options: { grayscale?: boolean } = {},
) {
  const { box } = formToProps(form);
  return useStitchedDepth({ box, depthGrayscale: options.grayscale }, zoom, true);
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/";

// Reports which layer is failing and retries a failed tile once
function watchLayer(
  layer: Leaflet.TileLayer,
  name: string,
  problems: Set<string>,
  report: (message: string) => void,
) {
  const retried = new Set<string>();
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
      problems.add(name);
      report("Tiles failed to load from: " + Array.from(problems).join(", ") + ". Refresh the map to try again.");
    }
  });
  layer.on("load", () => problems.delete(name));
  return layer;
}

const OceanMap = forwardRef<OceanMapHandle, OceanMapProps>(function OceanMap({
  variable,
  date,
  depth = LEVELS[0],
  colourmap = "thermal",
  reverse = false,
  rangeMin,
  rangeMax,
  box = GLOBAL_BOX,
  showBorders = true,
  showLabels = false,
  showZoomControl = false,
  refreshKey = 0,
  onStatus,
  onTestTileUrl,
  onPick,
  onTextureUrl,
  textureZoom = 2,
  transparentLand = false,
  onDepthTextureUrl,
  depthGrayscale = false,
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
  const [ready, setReady] = useState(false);

  // Always call the latest callbacks without re-running the effects
  const callbacks = useRef({ onStatus, onTestTileUrl, onPick, onTextureUrl, onLoadingChange, onDepthTextureUrl });
  callbacks.current = { onStatus, onTestTileUrl, onPick, onTextureUrl, onLoadingChange, onDepthTextureUrl };
  const report = (message: string) => callbacks.current.onStatus?.(message);

  // refresh() from a parent bumps this; the refreshKey prop still works too
  const [tick, setTick] = useState(0);
  useImperativeHandle(ref, () => ({ refresh: () => setTick((t) => t + 1) }), []);

  // Manual refresh adds a changing number to the tile URLs
  const refreshTotal = refreshKey + tick;
  const cacheBust = useMemo(() => (refreshTotal ? Date.now() : 0), [refreshTotal]);

  // Globe texture, only when someone asks for it
  const texture = useStitchedTexture(
    { variable, date, depth, colourmap, reverse, rangeMin, rangeMax, box, refreshKey: cacheBust, showBorders, showLabels, transparentLand },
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

  // Loading state for the flat map and the texture
  const [mapLoading, setMapLoading] = useState(false);
  const isLoading = mapLoading || texture.loading || depth_.loading;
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

      map.on("click", (e: Leaflet.LeafletMouseEvent) => callbacks.current.onPick?.(e.latlng.lat, e.latlng.lng));
      mapRef.current = map;
      setReady(true);
    })();

    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
      zoomRef.current = null;
      layers.current = {};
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
    problems.current.delete("ocean data (Copernicus)");

    // Ignore half-typed or out-of-range dates instead of requesting empty tiles
    const { min, max } = getDateLimits();
    if (!date || date < min || date > max) {
      report(`Pick a date between ${min} and ${max}.`);
      return;
    }
    if (boxProblem({ latMin, latMax, lonMin, lonMax })) return;

    const info = VARIABLES[variable];
    let style = `cmap:${colourmap}`;
    if (reverse) style += ",inverse";
    if (rangeMin !== undefined && rangeMax !== undefined && Number.isFinite(rangeMin) && Number.isFinite(rangeMax)) {
      style += `,range=${rangeMin}/${rangeMax}`;
    }

    let url =
      "https://wmts.marine.copernicus.eu/teroWmts/" +
      "?service=WMTS&version=1.0.0&request=GetTile&format=image/png" +
      `&layer=${PRODUCT}/${info.dataset}/${variable}` +
      "&tilematrixset=EPSG:3857&tilematrix={z}&tilerow={y}&tilecol={x}" +
      `&time=${date}` +
      `&style=${encodeURIComponent(style)}`;
    if (info.hasDepth) url += `&elevation=${-Math.abs(depth)}`;
    if (cacheBust) url += `&_cb=${cacheBust}`;

    callbacks.current.onTestTileUrl?.(url.replace("{z}", "1").replace("{y}", "0").replace("{x}", "1"));

    report(`Loading ${info.label}...`);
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
    );
    layer.on("loading", () => setMapLoading(true));
    layer.on("load", () => {
      setMapLoading(false);
      if (problems.current.size === 0) report(`${info.label} | ${date}`);
    });
    setMapLoading(true);
    layer.addTo(map);
    layers.current.data = layer;
  }, [ready, latMin, latMax, lonMin, lonMax, variable, date, depth, colourmap, reverse, rangeMin, rangeMax, cacheBust]);

  return (
    <div
      ref={wrapRef}
      style={{ position: "relative", width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}
    >
      <div ref={mapElRef} style={{ background: "#e8edf2" }} />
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
