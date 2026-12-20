"use client";
import { Suspense } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, useTexture } from "@react-three/drei";
import { useOceanDepthTexture, useOceanTexture, useOceanOverlayTexture } from "@/components/OceanMap";
import { useForm } from "@/context/FormContext";
import Link from "next/link";

const RELIEF = 0.8;
const ZOOM = 3; // all three textures must use the same zoom to stay aligned

function Globe({ dataUrl, depthUrl, overlayUrl }: { dataUrl: string; depthUrl: string; overlayUrl: string }) {
  const [dataMap, depthMap, overlayMap] = useTexture([dataUrl, depthUrl, overlayUrl]);
  dataMap.colorSpace = THREE.SRGBColorSpace;
  overlayMap.colorSpace = THREE.SRGBColorSpace;

  const radius = 2.08 + RELIEF + 0.01;

  return (
    <>
      {/* data */}
      <mesh>
        <sphereGeometry args={[radius+0.011, 124, 124]} />
        <meshStandardMaterial
          map={dataMap}
          displacementMap={depthMap}
          displacementScale={0.3}
          roughness={0}
          metalness={0.1}
          alphaTest={0.02}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* borders and labels: same displacement as the data, slightly larger radius */}
      <mesh>
        <sphereGeometry args={[radius + 0.3, 64, 64]} />
        <meshStandardMaterial
          map={overlayMap}
          emissiveMap={overlayMap}
         
          emissiveIntensity={0.6}
         
          transparent
          
          roughness={1}
          metalness={0}
        />
      </mesh>

      {/* seabed */}
      <mesh>
        <sphereGeometry args={[2 + RELIEF + 0.01, 128, 128]} />
        <meshStandardMaterial
          map={depthMap}
          displacementMap={depthMap}
          displacementScale={0.4}
          roughness={0.7}
          metalness={0.1}
          side={THREE.DoubleSide}
        />
      </mesh>
    </>
  );
}

export default function OceanGlobe() {
  const { form } = useForm();

  const depth = useOceanDepthTexture(form, ZOOM, { grayscale: true });
  const data = useOceanTexture(form, ZOOM, { showLabels: false, showBorders: false, transparentLand: true });
  const overlay = useOceanOverlayTexture(form, ZOOM); // uses form.borders and form.label

  const loading = data.loading || depth.loading || overlay.loading;
  const error = data.error || depth.error;

  return (
    <div className="relative flex h-full w-full bg-radial from-gray-700 to-black rounded-xl ">
      <Canvas camera={{ position: [0, 0, 7] }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[5, 5, 5]} intensity={1} />
        <OrbitControls />
        {data.url && depth.url && overlay.url && (
          <Suspense fallback={null}>
            <Globe
              key={`${data.url}|${overlay.url}`}
              dataUrl={data.url}
              depthUrl={depth.url}
              overlayUrl={overlay.url}
            />
          </Suspense>
        )}
      </Canvas>
      {loading && (
        <p className="absolute left-0 top-0 m-6 hover:bg-gray-400 transition ease hover:rounded-2xl rounded-md bg-gray-500 p-5 text-[16px]">
          Loading map...
        </p>
      )}
      {error && !loading && (
        <p className="absolute hover:bg-gray-400 left-0 top-0 m-6 hover:rounded-2xl rounded-md transition ease bg-gray-500 p-3">{error}</p>
      )}
        </div>
  );
}