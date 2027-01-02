"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { Billboard, Line, OrbitControls, Text } from "@react-three/drei";
import { LEVELS, formToProps, getVariable, type Box } from "@/components/OceanMap";
import { useForm } from "@/context/FormContext";
import { useVolumeTextures } from "@/context/VolumeTextureContext";

const SIZE = 12; // longest horizontal side, scene units
const PAD = 0.02; // space above the top layer and below the bottom layer
const OPACITY = 1;

// Landmass relief
const TERRAIN_CELLS = 220; // cells along the longer side of the box
const ALPHA_MIN = 8; // a texel counts as water when its alpha (0 to 255) is above this
const LAND_COLOUR = new THREE.Color("#a89a72");
const SHALLOW_COLOUR = new THREE.Color("#7fb5c4");
const DEEP_COLOUR = new THREE.Color("#0f2235");

/** How far land stands above the top layer. The grid sits above it. */
const landRiseFor = (gap: number) => Math.max(0.12, gap * 2);

type Point = [number, number, number];

/** Round tick values between min and max. */
function ticks(min: number, max: number, count = 6) {
  const raw = (max - min) / count;
  const base = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * base).find((s) => s >= raw)!;
  const out: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) out.push(Number(v.toFixed(6)));
  return out;
}

const latText = (v: number) => `${Math.abs(v)}°${v > 0 ? "N" : v < 0 ? "S" : ""}`;
const lonText = (v: number) => `${Math.abs(v)}°${v > 0 && v < 180 ? "E" : v < 0 && v > -180 ? "W" : ""}`;

function Label({ position, children }: { position: Point; children: string }) {
  return (
    <Billboard position={position}>
      {/* Own Suspense, so loading the font does not blank the whole scene */}
      <Suspense fallback={null}>
        <Text fontSize={0.28} color="white" anchorX="center" anchorY="middle">
          {children}
        </Text>
      </Suspense>
    </Billboard>
  );
}

/** Plane covering only the selected box of the whole-world texture. */
function useBoxPlane(box: Box, width: number, length: number) {
  const { latMin, latMax, lonMin, lonMax } = box;
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(width, length);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(
        i,
        (lonMin + 180 + uv.getX(i) * (lonMax - lonMin)) / 360,
        (latMin + 90 + uv.getY(i) * (latMax - latMin)) / 180,
      );
    }
    return g;
  }, [latMin, latMax, lonMin, lonMax, width, length]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return geometry;
}

interface TerrainInput {
  box: Box;
  depths: number[];
  gap: number;
  top: number;
  width: number;
  length: number;
  textures: Record<number, THREE.CanvasTexture>;
}

/**
 * Relief of the sea floor and the land, made from the layers themselves. A
 * layer is see-through wherever there is no water at that depth, so for every
 * spot the deepest layer that still has water gives the sea floor depth, and a
 * spot with no water in any layer is land.
 *
 * Height is measured up from the bottom of the volume: the shallower the sea
 * floor, the higher it stands. Land is a flat block above the top layer (the
 * layers hold no land height).
 */
function buildTerrain({ box, depths, gap, top, width, length, textures }: TerrainInput): THREE.BufferGeometry {
  const { latMin, latMax, lonMin, lonMax } = box;
  const n = depths.length;
  const long = Math.max(width, length);
  const cols = Math.max(2, Math.round((width / long) * TERRAIN_CELLS));
  const rows = Math.max(2, Math.round((length / long) * TERRAIN_CELLS));

  // 1. For every cell, the deepest layer that has water (-1 means land)
  const level = new Int16Array(cols * rows).fill(-1);
  const probe = document.createElement("canvas");
  probe.width = cols;
  probe.height = rows;
  const ctx = probe.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Could not read the layers to build the landmass.");
  ctx.imageSmoothingEnabled = false;

  for (let i = 0; i < n; i++) {
    const image = textures[depths[i]].image as HTMLCanvasElement;
    const W = image.width;
    const H = image.height;
    // The layer is a whole-world picture. Take only the selected box from it.
    const sx = ((lonMin + 180) / 360) * W;
    const sw = ((lonMax - lonMin) / 360) * W;
    const sy = ((90 - latMax) / 180) * H;
    const sh = ((latMax - latMin) / 180) * H;

    ctx.clearRect(0, 0, cols, rows);
    ctx.drawImage(image, sx, sy, sw, sh, 0, 0, cols, rows);
    let alpha: Uint8ClampedArray;
    try {
      alpha = ctx.getImageData(0, 0, cols, rows).data;
    } catch {
      throw new Error("The browser blocked reading the layer pixels, so the landmass cannot be built. Load the tiles through the proxy route.");
    }
    for (let p = 0; p < cols * rows; p++) if (alpha[p * 4 + 3] > ALPHA_MIN) level[p] = i;
  }

  // 2. Flat grid, north at the back (-z) like the layers, then lift each point
  const geometry = new THREE.PlaneGeometry(width, length, cols - 1, rows - 1);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.getAttribute("position") as THREE.BufferAttribute;
  const colours = new Float32Array(position.count * 3);

  const bottom = top - (n - 1) * gap; // height of the lowest layer
  const landY = top + landRiseFor(gap);
  const shades = Array.from({ length: n }, (_, k) => SHALLOW_COLOUR.clone().lerp(DEEP_COLOUR, n > 1 ? k / (n - 1) : 0));

  for (let p = 0; p < position.count; p++) {
    const k = level[p];
    const colour = k < 0 ? LAND_COLOUR : shades[k];
    // Sea floor sits half a step below the deepest layer that has water
    position.setY(p, k < 0 ? landY : bottom + (n - 1 - k - 0.5) * gap);
    colours[p * 3] = colour.r;
    colours[p * 3 + 1] = colour.g;
    colours[p * 3 + 2] = colour.b;
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  return geometry;
}

interface TerrainProps extends TerrainInput {
  built: number; // layers built so far, so the relief refreshes when they change
  onError: (message: string | null) => void;
}

function Terrain({ built, onError, ...input }: TerrainProps) {
  const { box, depths, gap, top, width, length, textures } = input;
  const { latMin, latMax, lonMin, lonMax } = box;
  const depthKey = depths.join(",");
  const ready = depths.length > 0 && depths.every((d) => textures[d]);

  // Built only once every layer exists, so the sea floor does not jump around
  const result = useMemo(() => {
    if (!ready) return null;
    try {
      return { geometry: buildTerrain({ box, depths, gap, top, width, length, textures }), error: null };
    } catch (e) {
      return { geometry: null, error: e instanceof Error ? e.message : String(e) };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, textures, built, depthKey, latMin, latMax, lonMin, lonMax, gap, top, width, length]);

  useEffect(() => onError(result?.error ?? null), [result, onError]);
  useEffect(() => () => result?.geometry?.dispose(), [result]);

  if (!result?.geometry) return null;
  return (
    <mesh geometry={result.geometry}>
      <meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={0.9} metalness={0} />
    </mesh>
  );
}

interface SceneProps {
  box: Box;
  depths: number[];
  gap: number;
  showGrid: boolean;
  showLand: boolean;
  built: number;
  onTerrainError: (message: string | null) => void;
  textures: Record<number, THREE.CanvasTexture>;
}

function Scene({ box, depths, gap, showGrid, showLand, built, onTerrainError, textures }: SceneProps) {
  const { latMin, latMax, lonMin, lonMax } = box;
  const scale = SIZE / Math.max(lonMax - lonMin, latMax - latMin);
  const width = (lonMax - lonMin) * scale;
  const length = (latMax - latMin) * scale;
  const geometry = useBoxPlane(box, width, length);

  const height = Math.max(depths.length - 1, 0) * gap;
  const top = height / 2;
  const yMin = -height / 2 - PAD;
  const yMax = top + PAD;
  // The grid sits on top of the volume, above the land when the land is shown
  const gridY = yMax + (showLand ? landRiseFor(gap) : 0);
  const right = width / 2;
  const front = length / 2;

  // West is left, south is at the front
  const x = (lon: number) => (lon - (lonMin + lonMax) / 2) * scale;
  const z = (lat: number) => ((latMin + latMax) / 2 - lat) * scale;

  const lons = ticks(lonMin, lonMax);
  const lats = ticks(latMin, latMax);
  const every = Math.max(1, Math.ceil(0.3 / gap)); // keeps depth labels from overlapping

  const grid: Point[] = [
    ...lons.flatMap((v): Point[] => [[x(v), gridY, -front], [x(v), gridY, front]]),
    ...lats.flatMap((v): Point[] => [[-right, gridY, z(v)], [right, gridY, z(v)]]),
  ];

  return (
    <>
      {showLand && (
        <Terrain
          box={box}
          depths={depths}
          gap={gap}
          top={top}
          width={width}
          length={length}
          textures={textures}
          built={built}
          onError={onTerrainError}
        />
      )}

      {depths.map((depth, i) =>
        textures[depth] ? (
          <mesh key={depth} geometry={geometry} position={[0, top - i * gap, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <meshBasicMaterial
              map={textures[depth]}
              transparent
              opacity={OPACITY}
              alphaTest={0.01}
              depthWrite={false}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>
        ) : null,
      )}

      {showGrid && grid.length > 0 && <Line points={grid} segments color="#94a3b8" lineWidth={1} />}

      {/* Axes start at the front bottom right corner */}
      <Line points={[[right, yMin, front], [-right, yMin, front]]} color="#f87171" lineWidth={2} />
      <Line points={[[right, yMin, front], [right, yMin, -front]]} color="#4ade80" lineWidth={2} />
      <Line points={[[right, yMin, front], [right, yMax, front]]} color="#60a5fa" lineWidth={2} />

      {lons.map((v) => (
        <Label key={`lon${v}`} position={[x(v), yMin, front + 0.4]}>{lonText(v)}</Label>
      ))}
      {lats.map((v) => (
        <Label key={`lat${v}`} position={[right + 0.5, yMin, z(v)]}>{latText(v)}</Label>
      ))}
      {depths.map((depth, i) =>
        i % every === 0 ? (
          <Label key={`d${depth}`} position={[right + 0.6, top - i * gap, front + 0.3]}>{`${depth} m`}</Label>
        ) : null,
      )}

      <Label position={[0, yMin, front + 1]}>Longitude</Label>
      <Label position={[right + 1.6, yMin, 0]}>Latitude</Label>
      <Label position={[right + 0.6, yMax + 0.4, front + 0.3]}>Depth (m)</Label>
    </>
  );
}

export default function Volume() {
  const { form } = useForm();
  const { textures, done, total, error } = useVolumeTextures();
  const [terrainError, setTerrainError] = useState<string | null>(null);
  const { box } = formToProps(form);
  const { latMin, latMax, lonMin, lonMax } = box;
  const validBox = latMin < latMax && lonMin < lonMax;

  const hasDepth = getVariable(form.group, form.data)?.hasDepth;
  const min = form.depth_min === "" ? 0 : Number(form.depth_min);
  const max = form.depth_max === "" ? Infinity : Number(form.depth_max);
  const depths = hasDepth ? LEVELS.filter((d) => d >= min && d <= max) : [LEVELS[0]];
  const gap = Number(form.depth_gap) > 0 ? Number(form.depth_gap) : 0.06;

  return (
    <div className="relative flex h-full w-full rounded-xl  aspect-square bg-radial from-gray-700 to-black">
      <Canvas camera={{ position: [4, 6, 13] }}>
        {/* Light for the landmass. The layers ignore it. */}
        <ambientLight intensity={1.1} />
        <directionalLight position={[6, 10, 6]} intensity={1.6} />
        <OrbitControls />
        {validBox && (
          <Scene
            box={box}
            depths={depths}
            gap={gap}
            showGrid={form.grid}
            showLand={form.landmass}
            built={done}
            onTerrainError={setTerrainError}
            textures={textures}
          />
        )}
      </Canvas>
      {(total === 0 || done < total) && (
        <p className="absolute left-0 top-0 m-6 rounded-md bg-gray-500 p-3">
          {total === 0 ? "Waiting for values to settle..." : `Building layers ${done}/${total}`}
        </p>
      )}
      {(error || terrainError) && (
        <p className="absolute bottom-0 left-0 m-6 rounded-md bg-gray-500 p-3">{error ?? terrainError}</p>
      )}
    </div>
  );
}
