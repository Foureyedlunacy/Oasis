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


export default function Changetab(){
    const ids=[
       { id:"map",label:"Map"},
       { id:"vol",label:"Volume"},
       { id:"globe",label:"Globe"},
       {id:"vols",label:"Volume globe"},
       { id:"docs",label:"Documentation"}]
    const tabs=["wel","globe","map","docs","vol","vols"]
    const[show,setshow]=useState("wel");
    const video=useRef<HTMLVideoElement>(null)
    const isDesktop = useMediaQuery('(min-width: 768px)')
    const playwhale=()=>{
        const v=video.current;
        if(v&&(v.paused || v.ended)){
            v.currentTime=0;
            v.play();
        }
    }
   
     
      useEffect(() => { 
    
    for(let i=0;i<tabs.length;i++){
      
      if(show===tabs[i]){
        document.getElementById(tabs[i])?.classList.add("bg-sky-950");
         document.getElementById(tabs[i])?.classList.remove("text-sky-950");
                document.getElementById(tabs[i])?.classList.add("text-sky-300");
      
      }else{  
      document.getElementById(tabs[i])?.classList.remove("bg-sky-950");
      document.getElementById(tabs[i])?.classList.remove("text-sky-300");
      document.getElementById(tabs[i])?.classList.add("text-sky-950");
   
  
    }}},[show])
       
    return<div className="h-full bg-white w-full no-scrollbar transition ease-in-out">
    <div className="h-16 w-full flex flex-row bg-sky-300 border-y-8 border-l-8  border-sky-300 border-b-sky-950 transition no-scrollbar ease-in-out  overflow-x-scroll ">
         {isDesktop&&<button
            id="wel"
            onClick={()=>{setshow("wel");}}
            className="  flex-1  font-semibold rounded-t-2xl transition-all ease-in-out px-5"
            >Welcome to OASIS</button>}
         {ids.map((id)=>(<button
            key={id.id}
            id={id.id}
          
            onClick={()=>{
                setshow(id.id)}
            }
            className=" flex-1 font-semibold  rounded-t-2xl transition-all ease-in-out px-2"
            >{id.label}</button>
        ))}

{isDesktop&&<img className="whale flex-2" src={'/images/Navbar.png'} alt="logo" />}
{/*<video ref={video} className="whale flex-2 object-contain h-full" src="/videos/whale.mp4" muted playsInline/>*/}
    </div>
        {show=="wel"&&(
            <div className="w-full text-sky-950 h-full bg-green-300 font-bold text-6xl flex ">
              welcome to oasis
            </div>
          )}
          {show=="map"&&<Maptab/>}
          {show=="globe"&&<Globetab/>}
          {show=="vol"&&<Volumetab/>}
          {show=="vols"&&<Volumesphrtab/>}
          {show=="docs"&&<Docs/>}
    </div>
}