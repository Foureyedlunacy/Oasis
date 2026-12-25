"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { Line, OrbitControls } from "@react-three/drei";
import { LEVELS, getVariable } from "@/components/OceanMap";
import { useForm } from "@/context/FormContext";
import { useVolumeTextures } from "@/context/VolumeTextureContext";

const INNER_RADIUS = 3; // radius of the deepest layer
const PAD = 0.02; // grid sits this far outside the top layer
const OPACITY = 1;
const GRID_STEP = 30; // degrees

type Point = [number, number, number];

/** Same mapping as three's SphereGeometry, so the grid lines up with the texture. */
function toPoint(lat: number, lon: number, r: number): Point {
  const phi = THREE.MathUtils.degToRad(lon + 180);
  const la = THREE.MathUtils.degToRad(lat);
  return [-r * Math.cos(phi) * Math.cos(la), r * Math.sin(la), r * Math.sin(phi) * Math.cos(la)];
}

function GridSphere({ radius }: { radius: number }) {
  const points = useMemo(() => {
    const out: Point[] = [];
    const seg = 3; // degrees per line piece
    for (let lat = -90 + GRID_STEP; lat < 90; lat += GRID_STEP) {
      for (let lon = -180; lon < 180; lon += seg) out.push(toPoint(lat, lon, radius), toPoint(lat, lon + seg, radius));
    }
    for (let lon = -180; lon < 180; lon += GRID_STEP) {
      for (let lat = -90; lat < 90; lat += seg) out.push(toPoint(lat, lon, radius), toPoint(lat + seg, lon, radius));
    }
    return out;
  }, [radius]);

  return <Line points={points} segments color="#94a3b8" lineWidth={1} transparent opacity={0.6} />;
}

export default function VolumeGlobe() {
  const { form } = useForm();
  const { textures, done, total, error } = useVolumeTextures();

  const hasDepth = getVariable(form.group, form.data)?.hasDepth;
  const min = form.depth_min === "" ? 0 : Number(form.depth_min);
  const max = form.depth_max === "" ? Infinity : Number(form.depth_max);
  const depths = hasDepth ? LEVELS.filter((d) => d >= min && d <= max) : [LEVELS[0]];
  const gap = Number(form.depth_gap) > 0 ? Number(form.depth_gap) : 0.06;
  const outer = INNER_RADIUS + Math.max(depths.length - 1, 0) * gap;

  return (
    <div className="relative flex h-full w-full rounded-xl bg-radial aspect-square from-gray-700 to-black">
      <Canvas camera={{ position: [0, 5, 14] }}>
        <OrbitControls />
        {depths.map((depth, i) =>
          textures[depth] ? (
            // Deeper layers are smaller and drawn first
            <mesh key={depth} renderOrder={depths.length - i}>
              <sphereGeometry args={[outer - i * gap, 96, 64]} />
              <meshBasicMaterial
                map={textures[depth]}
                transparent
                opacity={OPACITY}
                alphaTest={0.01}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          ) : null,
        )}
        {form.grid && <GridSphere radius={outer + PAD} />}
      </Canvas>
      {(total === 0 || done < total) && (
        <p className="absolute left-0 top-0 m-6 rounded-md bg-gray-500 p-3">
          {total === 0 ? "Waiting for values to settle..." : `Building layers ${done}/${total}`}
        </p>
      )}
      {error && <p className="absolute bottom-0 left-0 m-6 rounded-md bg-gray-500 p-3">{error}</p>}
    </div>
  );
}
