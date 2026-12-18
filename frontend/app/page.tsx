"use client";
'use client'

import Docs from '@/components/Docs';
import Globe from '@/components/Globe';
import Inputs from '@/components/Inputs';
import Map2d from '@/components/Map2d';
import Map3d from '@/components/Map3d';
import { useMediaQuery } from '@/hooks/useMediaQuery'


import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

// Leaflet needs the browser, so skip server rendering
const OceanMap = dynamic(() => import("../components/OceanMap"), { ssr: false });

export default function Page() {
  const idlist=["welcome","map2d","map3d","globe","docs"];
  const[sel,setselect]=useState("welcome");
  const [date, setDate] = useState("2026-01-01");
 const isDesktop = useMediaQuery('(min-width: 768px)')
  useEffect(() => {
    for(let i=0;i<idlist.length;i++){
      if(sel===idlist[i]){
        document.getElementById(idlist[i])?.classList.add("bg-sky-500");
      }else{  
      document.getElementById(idlist[i])?.classList.remove("bg-sky-500");
    }}

},[sel])
  return (
    <>{/* <div className="flex flex-col h-screen">
      <div className="p-2">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>

    The parent must have a height, or the map is invisible 
      <div className="flex-1 min-h-0">
        <OceanMap
          variable="thetao"
          date={date}
          depth={0.494}
          colourmap="plasma"
          box={{ south: -85, north: 85, west: -180, east: 180 }}
        />
      </div>
    </div>*/}
    <div className="flex flex-col md:flex-row font-body h-screen">
      {!isDesktop&&<div className="w-full h-screen shrink-0 md:w-sm md:h-screen bg-green-500"></div>}
    
      <div className="w-full h-screen shrink-0 md:w-sm md:h-screen md:pt-20  bg-amber-300">
        <Inputs/>
      </div>
       <div className="w-full h-screen shrink-0 md:h-screen md:flex-1 bg-red-400 flex flex-col">
        {isDesktop&&<div className="w-full h-[40vh]   bg-green-500"></div>}
        <div className="w-full h-screen md:w-full md:h-[60vh]  bg-amber-700 p-10">
          <div className='flex flex-row bg-amber-500 border-b-4 border-sky-400 shrink-0'>
            <button id="welcome" onClick={()=>{if(sel== "welcome") return; else{setselect("welcome");}}} className='flex-1 bg-sky-300 active:bg-sky-500'>welcome</button>
         
            <button id="map2d" onClick={()=>{if(sel== "map2d") return; else{setselect("map2d");}}} className='flex-1 bg-sky-300 active:bg-sky-500'>2d Map</button>
             <button id="map3d" onClick={()=>{if(sel== "map3d") return; else{setselect("map3d");}}} className='flex-1 bg-sky-300 active:bg-sky-500'>3d cake</button>
              <button id="globe" onClick={()=>{if(sel== "globe") return; else{setselect("globe");}}} className='flex-1 bg-sky-300 active:bg-sky-500'>Globe</button>
               <button id="docs" onClick={()=>{if(sel== "docs") return; else{setselect("docs");}}} className='flex-1 bg-sky-300 active:bg-sky-500'>Documentation</button>
                <button onClick={()=>{}} className='flex-1 bg-sky-300 '></button>

          </div>
          {sel==="welcome" && (
            <div className="w-full h-full bg-green-300 font-bold text-8xl flex ">
              welcome to oasis
            </div>
          )}
          {sel==="map2d" && (<Map2d/>)}
          {sel==="map3d" && (<Map3d/>)}
          {sel==="globe" && (<Globe/>)}
          {sel==="docs" && (<Docs/> )}
      

        </div>
       </div>
    </div>
    </>
      
  );
}