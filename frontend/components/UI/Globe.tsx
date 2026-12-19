"use client";
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Suspense } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, useTexture } from "@react-three/drei";
import { useOceanDepthTexture, useOceanTexture } from "@/components/OceanMap";
import { useForm } from "@/context/FormContext";
import Link from "next/link";


const RELIEF = 0.8; // how far the seabed is pushed out

function Globe({ dataUrl, depthUrl }: { dataUrl: string; depthUrl: string }) {
  const [dataMap, depthMap] = useTexture([dataUrl, depthUrl]);
 
dataMap.colorSpace = THREE.SRGBColorSpace;

  return (
    <><mesh >
        <sphereGeometry args={[2.08 + RELIEF + 0.01, 64*2, 64*2]} />
        <meshStandardMaterial map={dataMap} displacementMap={depthMap} displacementScale={0.3}
          displacementBias={0}
        
          roughness={0}
          metalness={0.1} 
    alphaTest={0.02}       
    side={THREE.DoubleSide}  />
      </mesh>
      

      {/* ocean surface */}
      <mesh >
        <sphereGeometry args={[2 + RELIEF + 0.01, 64*2, 64*2]} />
        <meshStandardMaterial map={depthMap} displacementMap={depthMap} displacementScale={0.4}
          displacementBias={0}
          roughness={0.7}
          metalness={0.1} 
         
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
    transparentLand: true
    ,
  });

  const loading = data.loading || depth.loading;
  const error = data.error || depth.error;

  return (
    <div className="relative flex h-full w-full bg-gray-600 ">
      <Canvas  camera={{ position: [0, 0, 7] }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[5, 5, 5]} intensity={1} />
        <OrbitControls />
        {data.url && depth.url && (
          <Suspense fallback={null}>
            <Globe dataUrl={data.url} depthUrl={depth.url} />
          </Suspense>
        )}
      </Canvas>
      {loading && (
        <p className="absolute left-0 top-0 m-6 hover:bg-gray-400 transition ease hover:rounded-2xl rounded-md bg-gray-500 p-5 text-[16px]">
          Loading map...
        </p>
      )}
      {error && !loading && (
        <p className="absolute hover:bg-gray-400 left-0 top-0 m-6 hover:rounded-2xl  rounded-md transition ease bg-gray-500 p-3">{error}</p>
      )}
<Link className="absolute w-10 aspect-square m-6 right-0 bottom-0  p-2 rounded-2xl hover:rounded-full transition ease-in-out bg-sky-600 text-white" href="/globe">O</Link>
      
     
    </div>
  );
}