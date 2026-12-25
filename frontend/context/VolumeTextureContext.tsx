"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import * as THREE from "three";
import { LEVELS, buildDepthTexture, getVariable } from "@/components/OceanMap";
import type { OceanFormValues } from "@/components/OceanMap";

const SETTLE_MS = 3000;
const TTL_MS = 30 * 60 * 1000;
const ZOOM = 1; // 1024x512 per layer (about 2 MB). 2 needs about 8 MB per layer
const PARALLEL = 3;

interface VolumeState {
  key: string;
  textures: Record<number, THREE.CanvasTexture>; // keyed by depth
  done: number;
  total: number;
  error: string | null;
}

const EMPTY: VolumeState = { key: "", textures: {}, done: 0, total: 0, error: null };
const Ctx = createContext<VolumeState>(EMPTY);
export const useVolumeTextures = () => useContext(Ctx);

export function VolumeTextureProvider({ form, children }: { form: OceanFormValues; children: ReactNode }) {
  const [state, setState] = useState<VolumeState>(EMPTY);
  const [generation, setGeneration] = useState(0);

  // Only values that change the pixels. Depth range, gap and grid never rebuild.
  const box = form.ocean === "custom" ? [form.min_lat, form.max_lat, form.min_long, form.max_long] : [form.ocean];
  const key = [form.group, form.data, form.color, form.period, form.date, ...box].join("|");

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const made: THREE.CanvasTexture[] = [];
    let expiry: ReturnType<typeof setTimeout> | undefined;
    setState(EMPTY);

    const timer = setTimeout(async () => {
      const depths = getVariable(form.group, form.data)?.hasDepth ? LEVELS : [LEVELS[0]];
      setState({ ...EMPTY, key, total: depths.length });
      let next = 0;

      const worker = async () => {
        while (next < depths.length && !signal.aborted) {
          const depth = depths[next++];
          try {
            const canvas = await buildDepthTexture(form, depth, ZOOM, signal);
            if (signal.aborted) return;
            let texture: THREE.CanvasTexture | null = null;
            if (canvas) {
              texture = new THREE.CanvasTexture(canvas);
              texture.colorSpace = THREE.SRGBColorSpace;
              texture.generateMipmaps = false;
              texture.minFilter = THREE.LinearFilter;
              made.push(texture);
            }
            setState((s) => ({
              ...s,
              done: s.done + 1,
              textures: texture ? { ...s.textures, [depth]: texture } : s.textures,
            }));
          } catch (e) {
            if (signal.aborted) return;
            setState((s) => ({ ...s, done: s.done + 1, error: e instanceof Error ? e.message : String(e) }));
          }
        }
      };

      await Promise.all(Array.from({ length: PARALLEL }, worker));
      if (!signal.aborted) expiry = setTimeout(() => setGeneration((g) => g + 1), TTL_MS);
    }, SETTLE_MS);

    return () => {
      clearTimeout(timer);
      clearTimeout(expiry);
      controller.abort();
      made.forEach((t) => t.dispose());
    };
    // `key` covers every form field used above
  }, [key, generation]);

  // Never hand out textures that belong to older values
  return <Ctx.Provider value={state.key === key ? state : EMPTY}>{children}</Ctx.Provider>;
}
