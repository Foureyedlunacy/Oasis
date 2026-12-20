"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { LEVELS, useOceanTexture, type OceanFormValues } from "@/components/OceanMap";
import { useForm } from "@/context/FormContext";
import Link from "next/link";

const SLICE_SPACING = 0.06; // tighter vertical spacing between stacked layers
const SLICE_OPACITY = 0.5;
const TTL_MS = 30 * 60 * 1000; // 30 minutes
const DEPTH_SLICES = LEVELS.filter((_, idx) => idx % 3 === 0);

interface CachedTextureEntry {
  key: string;
  dateKey: string;
  createdAt: number;
  texture: THREE.CanvasTexture;
}

/**
 * Module-scoped (session-lifetime) GPU texture cache:
 * - Automatically gone on full page refresh or tab close (in-memory only).
 * - Expires and disposes entries after 30 minutes.
 * - Evicts/disposes older entries when a new date/period/dataset/variable arrives.
 */
class VolumeTextureSessionCache {
  private entries = new Map<string, CachedTextureEntry>();
  private activeDateKey: string | null = null;
  private sweepTimer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    if (typeof window !== "undefined") {
      this.sweepTimer = setInterval(() => this.pruneExpired(), 60_000);
      window.addEventListener("pagehide", this.handleUnload);
      window.addEventListener("beforeunload", this.handleUnload);
    }
  }

  private handleUnload = () => {
    this.clearAll();
  };

  private makeDateKey(form: OceanFormValues) {
    return `${form.period}|${form.date}|${form.group}|${form.data}|${form.color}`;
  }

  private makeEntryKey(form: OceanFormValues, depthVal: number) {
    return `${this.makeDateKey(form)}|slice|${depthVal}`;
  }

  /** Explicit session check: returns cached CanvasTexture if present and not expired, else null. */
  public hasValidSessionTexture(form: OceanFormValues, depthVal: number, now = Date.now()): THREE.CanvasTexture | null {
    const key = this.makeEntryKey(form, depthVal);
    const existing = this.entries.get(key);
    if (!existing) return null;
    if (now - existing.createdAt >= TTL_MS) {
      existing.texture.dispose();
      this.entries.delete(key);
      return null;
    }
    return existing.texture;
  }

  public syncDateScope(form: OceanFormValues) {
    const nextDateKey = this.makeDateKey(form);
    if (this.activeDateKey && this.activeDateKey !== nextDateKey) {
      for (const [key, entry] of this.entries.entries()) {
        if (entry.dateKey !== nextDateKey) {
          entry.texture.dispose();
          this.entries.delete(key);
        }
      }
    }
    this.activeDateKey = nextDateKey;
    this.pruneExpired();
  }

  public pruneExpired(now = Date.now()) {
    for (const [key, entry] of this.entries.entries()) {
      if (now - entry.createdAt >= TTL_MS) {
        entry.texture.dispose();
        this.entries.delete(key);
      }
    }
  }

  public getOrCreateFromUrl(
    form: OceanFormValues,
    depthVal: number,
    url: string,
    onReady: (tex: THREE.CanvasTexture) => void,
  ) {
    this.syncDateScope(form);
    const cached = this.hasValidSessionTexture(form, depthVal);
    if (cached) {
      onReady(cached);
      return;
    }

    const key = this.makeEntryKey(form, depthVal);
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      // Re-check right before creating in case another callback already cached it
      const raceCached = this.hasValidSessionTexture(form, depthVal);
      if (raceCached) {
        onReady(raceCached);
        return;
      }

      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || img.width || 1;
      canvas.height = img.naturalHeight || img.height || 1;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.ClampToEdgeWrapping;
      texture.wrapT = THREE.ClampToEdgeWrapping;
      texture.needsUpdate = true;

      const prev = this.entries.get(key);
      if (prev && prev.texture !== texture) prev.texture.dispose();

      this.entries.set(key, {
        key,
        dateKey: this.makeDateKey(form),
        createdAt: Date.now(),
        texture,
      });
      onReady(texture);
    };
    img.src = url;

    return () => {
      cancelled = true;
    };
  }

  public clearAll() {
    for (const entry of this.entries.values()) {
      entry.texture.dispose();
    }
    this.entries.clear();
    this.activeDateKey = null;
  }
}

const sessionCache = new VolumeTextureSessionCache();

interface ReadySlice {
  depth: number;
  index: number;
  texture: THREE.CanvasTexture;
}

function Block({ slices }: { slices: ReadySlice[] }) {
  return (
    <>
      {slices.map((slice) => (
        <mesh
          key={slice.depth}
          position={[0, -slice.index * SLICE_SPACING, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[12, 9, 64, 64]} />
          <meshStandardMaterial
            map={slice.texture}
            
            
            transparent
            opacity={SLICE_OPACITY}
            alphaTest={0.02}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
    </>
  );
}

function useDepthSliceUrls(form: OceanFormValues) {
  const opts = { showLabels: false, showBorders: false, transparentLand: true } as const;

  // Every 3rd index of LEVELS (0, 3, 6, ..., 48 -> 17 slices)
  const s0 = useOceanTexture({ ...form, depth: String(DEPTH_SLICES[0]) }, 2, opts);
  const s1 = useOceanTexture({ ...form, depth: String(DEPTH_SLICES[1]) }, 2, opts);
  const s2 = useOceanTexture({ ...form, depth: String(DEPTH_SLICES[2]) }, 2, opts);
  const s3 = useOceanTexture({ ...form, depth: String(DEPTH_SLICES[3]) }, 2, opts);
  const s4 = useOceanTexture({ ...form, depth: String(DEPTH_SLICES[4]) }, 2, opts);
  const s5 = useOceanTexture({ ...form, depth: String(DEPTH_SLICES[5]) }, 2, opts);
  const s6 = useOceanTexture({ ...form, depth: String(DEPTH_SLICES[6]) }, 2, opts);
  const s7 = useOceanTexture({ ...form, depth: String(DEPTH_SLICES[7]) }, 2, opts);
  const s8 = useOceanTexture({ ...form, depth: String(DEPTH_SLICES[8]) }, 2, opts);
  const s9 = useOceanTexture({ ...form, depth: String(DEPTH_SLICES[9]) }, 2, opts);
  const s10 = useOceanTexture({ ...form, depth: String(DEPTH_SLICES[10]) }, 2, opts);
  const s11 = useOceanTexture({ ...form, depth: String(DEPTH_SLICES[11]) }, 2, opts);
  const s12 = useOceanTexture({ ...form, depth: String(DEPTH_SLICES[12]) }, 2, opts);
  const s13 = useOceanTexture({ ...form, depth: String(DEPTH_SLICES[13]) }, 2, opts);
  const s14 = useOceanTexture({ ...form, depth: String(DEPTH_SLICES[14]) }, 2, opts);
  const s15 = useOceanTexture({ ...form, depth: String(DEPTH_SLICES[15]) }, 2, opts);
  const s16 = useOceanTexture({ ...form, depth: String(DEPTH_SLICES[16]) }, 2, opts);

  const entries = [s0, s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15, s16];
  const urls = useMemo(
    () => entries.map((e) => e.url ?? null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    entries.map((e) => e.url),
  );

  return {
    urls,
    loading: entries.some((e) => e.loading),
    error: entries.find((e) => e.error)?.error ?? null,
  };
}

export default function Volume() {
  const { form } = useForm();
  const { urls, loading, error } = useDepthSliceUrls(form);

  const [sliceTextures, setSliceTextures] = useState<Record<number, THREE.CanvasTexture>>({});
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    const ttlInterval = setInterval(() => {
      sessionCache.pruneExpired();
    }, 60_000);

    return () => {
      mountedRef.current = false;
      clearInterval(ttlInterval);
    };
  }, []);

  useEffect(() => {
    sessionCache.syncDateScope(form);

    // Seed from existing session cache immediately so already-cached slices aren't recreated
    const initialCached: Record<number, THREE.CanvasTexture> = {};
    DEPTH_SLICES.forEach((depthVal, index) => {
      const existing = sessionCache.hasValidSessionTexture(form, depthVal);
      if (existing) initialCached[index] = existing;
    });
    setSliceTextures(initialCached);

    const cleanups: Array<() => void> = [];
    DEPTH_SLICES.forEach((depthVal, index) => {
      if (initialCached[index]) return;
      const url = urls[index];
      if (!url) return;
      const cleanup = sessionCache.getOrCreateFromUrl(form, depthVal, url, (tex) => {
        if (!mountedRef.current) return;
        setSliceTextures((prev) => (prev[index] === tex ? prev : { ...prev, [index]: tex }));
      });
      if (cleanup) cleanups.push(cleanup);
    });

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, [form.period, form.date, form.group, form.data, form.color, urls]);

  const readySlices = useMemo<ReadySlice[]>(
    () =>
      DEPTH_SLICES.map((depthVal, index) => {
        const tex = sliceTextures[index];
        return tex ? { depth: depthVal, index, texture: tex } : null;
      }).filter((item): item is ReadySlice => item !== null),
    [sliceTextures],
  );

  return (
    <div className="relative flex h-full w-full bg-radial from-gray-700 to-black rounded-xl">
      <Canvas camera={{ position: [0, 5, 10] }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[5, 8, 5]} intensity={1} />
        <OrbitControls />
        {readySlices.length > 0 && <Block slices={readySlices} />}
      </Canvas>
      {loading && (
        <p className="absolute left-0 top-0 m-6 rounded-md bg-gray-500 p-5 text-[16px] transition ease hover:rounded-2xl hover:bg-gray-400">
          Loading map...
        </p>
      )}
      {error && !loading && (
        <p className="absolute left-0 top-0 m-6 rounded-md bg-gray-500 p-3 transition ease hover:rounded-2xl hover:bg-gray-400">
          {error}
        </p>
      )}
      </div>
  );
}