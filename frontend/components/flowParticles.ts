import type * as Leaflet from "leaflet";

/** Equirectangular vector field: lon -180..180 left to right, lat 90..-90 top to bottom. NaN = no data. */
export interface FlowField {
  width: number;
  height: number;
  u: Float32Array; // eastward
  v: Float32Array; // northward
  /** Magnitude that moves a particle at full speed. */
  maxMag: number;
}

export interface FlowBox {
  latMin: number;
  latMax: number;
  lonMin: number;
  lonMax: number;
}

export interface FlowOptions {
  box: FlowBox;
  color?: string;
  lineWidth?: number;
  maxAge?: number;
  /** Screen speed in pixels per frame at full magnitude. */
  speed?: number;
}

/** Draws moving particles over a Leaflet map. Returns a function that stops and removes them. */
export function startFlow(map: Leaflet.Map, field: FlowField, opts: FlowOptions): () => void {
  const { box, color = "rgba(255,255,255,0.85)", lineWidth = 1.2, maxAge = 90, speed = 1.6 } = opts;

  const container = map.getContainer();
  const canvas = document.createElement("canvas");
  Object.assign(canvas.style, {
    position: "absolute",
    left: "0",
    top: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    zIndex: "450",
  });
  container.appendChild(canvas);
  const ctx = canvas.getContext("2d")!;

  let w = 0;
  let h = 0;
  let count = 0;
  let lat = new Float32Array(0);
  let lon = new Float32Array(0);
  let age = new Float32Array(0);
  let su = 0;
  let sv = 0;
  let raf = 0;
  let running = true;

  const sample = (lo: number, la: number) => {
    const fx = ((lo + 180) / 360) * (field.width - 1);
    const fy = ((90 - la) / 180) * (field.height - 1);
    if (fx < 0 || fy < 0 || fx > field.width - 1 || fy > field.height - 1) return false;
    const i = Math.round(fy) * field.width + Math.round(fx);
    const u = field.u[i];
    const v = field.v[i];
    if (Number.isNaN(u) || Number.isNaN(v)) return false;
    su = u;
    sv = v;
    return true;
  };

  const inBox = (lo: number, la: number) => la >= box.latMin && la <= box.latMax && lo >= box.lonMin && lo <= box.lonMax;

  const respawn = (i: number) => {
    for (let tries = 0; tries < 8; tries++) {
      const ll = map.containerPointToLatLng([Math.random() * w, Math.random() * h]);
      if (inBox(ll.lng, ll.lat) && sample(ll.lng, ll.lat)) {
        lat[i] = ll.lat;
        lon[i] = ll.lng;
        age[i] = Math.random() * maxAge;
        return;
      }
    }
    lat[i] = NaN;
    age[i] = 0;
  };

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = container.clientWidth;
    h = container.clientHeight;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    count = Math.min(5000, Math.max(500, Math.round((w * h) / 300)));
    lat = new Float32Array(count);
    lon = new Float32Array(count);
    age = new Float32Array(count);
    for (let i = 0; i < count; i++) respawn(i);
  };

  const clear = () => ctx.clearRect(0, 0, w, h);
  const reseed = () => {
    clear();
    for (let i = 0; i < count; i++) respawn(i);
  };

  const frame = () => {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (!w || !h) return;

    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0,0,0,0.08)";
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;

    const degPerPx = 360 / (256 * Math.pow(2, map.getZoom()));
    const k = (speed / field.maxMag) * degPerPx;

    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const la = lat[i];
      const lo = lon[i];
      if (Number.isNaN(la) || age[i]++ > maxAge || !inBox(lo, la) || !sample(lo, la)) {
        respawn(i);
        continue;
      }
      const p0 = map.latLngToContainerPoint([la, lo]);
      const cosLat = Math.max(0.05, Math.cos((la * Math.PI) / 180));
      const nlo = lo + su * k;
      const nla = la + sv * k * cosLat;
      const p1 = map.latLngToContainerPoint([nla, nlo]);
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      lon[i] = nlo;
      lat[i] = nla;
    }
    ctx.stroke();
  };

  resize();
  map.on("move zoom", clear);
  map.on("moveend zoomend", reseed);
  map.on("resize", resize);
  raf = requestAnimationFrame(frame);

  return () => {
    running = false;
    cancelAnimationFrame(raf);
    map.off("move zoom", clear);
    map.off("moveend zoomend", reseed);
    map.off("resize", resize);
    canvas.remove();
  };
}
