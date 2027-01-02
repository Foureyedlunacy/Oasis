"use client"

import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useGSAP } from "@gsap/react";
import { useEffect, useRef, useState } from "react"
import Map2dtab from "../Maptab";
import Maptab from "../Maptab";
import Globetab from "../Globetab";
import Volumetab from "../Volumetab";
import Docs from "../Docs";
import Volumesphrtab from "../Volumesphrtab";
import { Welcome } from "./Welcome";


export default function Changetab(){
    
    const tabs=["wel","globe","map","docs","vol","vols"]
    const[show,setshow]=useState("wel");
    const video=useRef<HTMLVideoElement>(null)

    const playwhale=()=>{
        const v=video.current;
        if(v&&(v.paused || v.ended)){
            v.currentTime=0;
            v.play();
        }
    }
   
     
       
    return<div className="h-full bg-white w-full no-scrollbar transition ease-in-out z-40">
   <div className="h-2 bg-sky-300 w-full"></div>
    <div className="h-16 w-full flex flex-row bg-sky-300 border-l-8  border-sky-300 transition no-scrollbar ease-in-out  overflow-x-scroll ">
        <button
            id="wel"
            onClick={()=>{setshow("wel");}}
            className={` navbar sm:hidden md:flex justify-center items-center   ${show==="wel"?'bg-sky-950 text-sky-300':"bg-sky-300 text-sky-950"}`}
            >Welcome</button>
            <button
            id="map"
            onClick={()=>{setshow("map");}}
            className={` navbar  ${show==="map"?'bg-sky-950 text-sky-300':"bg-sky-300 text-sky-950"}`}
           >Map</button>
            <button
            id="globe"
            onClick={()=>{setshow("globe");}}
            className={` navbar  ${show==="globe"?'bg-sky-950 text-sky-300':"bg-sky-300 text-sky-950"}`}
              >Globe</button>
            <button
            id="vol"
            onClick={()=>{setshow("vol");}}
           className={` navbar  ${show==="vol"?'bg-sky-950 text-sky-300':"bg-sky-300 text-sky-950"}`}
             >Volume</button>
            <button
            id="vols"
            onClick={()=>{setshow("vols");}}
           className={` navbar  ${show==="vols"?'bg-sky-950 text-sky-300':"bg-sky-300 text-sky-950"}`}
             >Volume Globe</button>

<img className="whale flex-2 " src={'/images/Navbar.png'} alt="logo" />
{/*<video ref={video} className="whale flex-2 object-contain h-full" src="/videos/whale.mp4" muted playsInline/>*/}
    </div>
    <div className="md:h-4 h-2 bg-sky-950 w-full"></div>
        {show=="wel"&&(
            <Welcome/>
          )}
          {show=="map"&&<Maptab/>}
          {show=="globe"&&<Globetab/>}
          {show=="vol"&&<Volumetab/>}
          {show=="vols"&&<Volumesphrtab/>}
          {show=="docs"&&<Docs/>}
    </div>
}