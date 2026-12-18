"use client";
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Suspense } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, useTexture } from "@react-three/drei";
import { useOceanDepthTexture, useOceanTexture } from "@/components/OceanMap";
import { useForm } from "@/context/FormContext";

const RELIEF = 0.4; // how far the seabed is pushed out

function Globe({ dataUrl, depthUrl }: { dataUrl: string; depthUrl: string }) {
  const [dataMap, depthMap] = useTexture([dataUrl, depthUrl]);
  const ocean =useRef<THREE.Mesh>(null);
   useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const o = ocean.current!;
                   // slow spin
    o.rotation.x = Math.cos(t * 0.9) * 0.05; // tilt wobble
    o.rotation.z = Math.sin(t * 1.2) * 0.05;
    o.scale.setScalar(1 + Math.sin(t * 2) * 0.015); // slight pulse
  });
dataMap.colorSpace = THREE.SRGBColorSpace;

  return (
    <>
      {/* seabed */}
      <mesh>
        <sphereGeometry args={[2.18, 256, 256]} />
        <meshStandardMaterial
          map={depthMap}
          displacementMap={depthMap}
          displacementScale={RELIEF}
          displacementBias={0}
          roughness={0.7}
          metalness={0.1}
        />
      </mesh>

      {/* ocean surface */}
      <mesh ref={ocean}>
        <sphereGeometry args={[2 + RELIEF + 0.01, 64, 64]} />
        <meshStandardMaterial map={dataMap}  transparent
    alphaTest={0.02}       
    side={THREE.DoubleSide}  />
      </mesh>
    </>
  );
}

export default function OceanGlobe() {
  const { form } = useForm();

  const depth = useOceanDepthTexture(form, 2, { grayscale: true });
  const data = useOceanTexture(form, 2, {
    showLabels: form.label,
    showBorders: form.label, // you tied borders to the label switch; change if unintended
    transparentLand: false
    ,
  });

  const loading = data.loading || depth.loading;
  const error = data.error || depth.error;

  return (
    <div className="relative flex h-full w-full bg-gray-600 text-center">
      {loading && (
        <p className="absolute left-0 top-0 m-5 h-10 rounded-md bg-gray-700 p-5 text-[16px]">
          Loading map...
        </p>
      )}
      {error && !loading && (
        <p className="absolute left-0 top-0 m-5 rounded-md bg-gray-700 p-3">{error}</p>
      )}

      <Canvas camera={{ position: [0, 0, 7] }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[5, 5, 5]} intensity={1} />
        <OrbitControls />
        {data.url && depth.url && (
          <Suspense fallback={null}>
            <Globe dataUrl={data.url} depthUrl={depth.url} />
          </Suspense>
        )}
      </Canvas>
    </div>
  );
}