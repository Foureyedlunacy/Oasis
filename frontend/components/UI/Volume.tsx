"use client";

import { Suspense, useEffect, useMemo } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { Billboard, Line, OrbitControls, Text } from "@react-three/drei";
import { LEVELS, formToProps, getVariable, type Box } from "@/components/OceanMap";
import { useForm } from "@/context/FormContext";
import { useVolumeTextures } from "@/context/VolumeTextureContext";

const SIZE = 12; // longest horizontal side, scene units
const PAD = 0.02; // space above the top layer and below the bottom layer
const OPACITY = 1;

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

interface SceneProps {
  box: Box;
  depths: number[];
  gap: number;
  showGrid: boolean;
  textures: Record<number, THREE.CanvasTexture>;
}

function Scene({ box, depths, gap, showGrid, textures }: SceneProps) {
  const { latMin, latMax, lonMin, lonMax } = box;
  const scale = SIZE / Math.max(lonMax - lonMin, latMax - latMin);
  const width = (lonMax - lonMin) * scale;
  const length = (latMax - latMin) * scale;
  const geometry = useBoxPlane(box, width, length);

  const height = Math.max(depths.length - 1, 0) * gap;
  const top = height / 2;
  const yMin = -height / 2 - PAD;
  const yMax = top + PAD;
  const right = width / 2;
  const front = length / 2;

  // West is left, south is at the front
  const x = (lon: number) => (lon - (lonMin + lonMax) / 2) * scale;
  const z = (lat: number) => ((latMin + latMax) / 2 - lat) * scale;

  const lons = ticks(lonMin, lonMax);
  const lats = ticks(latMin, latMax);
  const every = Math.max(1, Math.ceil(0.3 / gap)); // keeps depth labels from overlapping

  const grid: Point[] = [
    ...lons.flatMap((v): Point[] => [[x(v), yMin, -front], [x(v), yMin, front]]),
    ...lats.flatMap((v): Point[] => [[-right, yMin, z(v)], [right, yMin, z(v)]]),
  ];

  return (
    <>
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
        <OrbitControls />
        {validBox && <Scene box={box} depths={depths} gap={gap} showGrid={form.grid} textures={textures} />}
      </Canvas>
      {(total === 0 || done < total) && (
        <p className="absolute left-0 top-0 m-6 rounded-md bg-gray-500 p-3">
          {total === 0 ? "Waiting for values to settle..." : `Building layers ${done}/${total}`}
        </p>
      )}
      {error && (
        <p className="absolute bottom-0 left-0 m-6 rounded-md bg-gray-500 p-3">{error}</p>
      )}
    </div>
  );
}
