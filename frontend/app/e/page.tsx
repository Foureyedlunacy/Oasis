"use client"
import { useGSAP } from "@gsap/react"
import gsap from "gsap";
import { useEffect, useRef, useState } from "react"
const getRandom = (min: number , max :number) => Math.random() * (max - min) + min;
function Loop(){
    useEffect(()=>{
        const value:number = 10+ 2*getRandom(0,10)
        
        document.getElementById("#loop")?.classList.add("w-${value}")

    },[])


    return(<div id="Loop" className="aspect-square  flex justify-center  items-center  ">
        <div className=" bg-sky-800 shadow-md shadow-black p-1 flex justify-center items-center rounded-full aspect-square w-full">
<div className="bg-linear-30 from-sky-50 to-sky-400 p-1 flex justify-center items-center w-full rounded-full aspect-square ">
 <div className="bg-sky-800 p-1 flex justify-center items-center rounded-full aspect-square w-full">
<div className="bg-linear-30 from-sky-50 to-sky-300 p-1 flex justify-center items-center w-full rounded-full aspect-square ">
 <div className="bg-sky-800 p-1 flex justify-center items-center rounded-full aspect-square w-full">
<div className="bg-linear-30 from-sky-50 to-sky-300 p-1 flex justify-center items-center w-full rounded-full aspect-square ">
 <div className="bg-sky-800 p-1 flex justify-center items-center rounded-full aspect-square w-full">
<div className="bg-linear-30 from-sky-50 to-sky-300 p-1 flex justify-center items-center w-full rounded-full aspect-square ">
 <div className="bg-sky-800 p-1 flex justify-center items-center rounded-full aspect-square w-full">
<div className="bg-linear-30 from-sky-50 to-sky-300 p-1 flex justify-center items-center w-full rounded-full aspect-square ">
 <div className="bg-sky-800 p-1 flex justify-center items-center rounded-full aspect-square w-full">
<div className="bg-linear-30 from-sky-50 to-sky-300 p-1 flex justify-center items-center w-full rounded-full aspect-square ">
 <div className="bg-sky-800 p-1 flex justify-center items-center rounded-full aspect-square w-full">
<div className="bg-linear-30 from-sky-50 to-sky-300 p-1 flex justify-center items-center w-full rounded-full aspect-square ">

        </div>
        </div>
        </div>
        </div>
        </div>
        </div>
        </div>
        </div>
        </div>
        </div>
        </div>
        </div>
        </div>
        </div>
        </div>)
}


export default function home(){ 
    const box = useRef<HTMLDivElement>(null);
   
   
    useGSAP(()=>{
        if (!box.current) return;
  
        gsap.to(".loop",{
            rotation:"+=360",
            duration:5,
            repeat:-1,
            transformOrigin:"50% 50%",
         
            
        })

    },{scope:box})

    const [alongx, setAlongx] = useState(0); 
    const [alongy, setAlongy] = useState(0); 

useEffect(() => {
  if (!box.current) return;
  setAlongx(Math.ceil(box.current.offsetWidth / 160) + 1);
  setAlongy(Math.ceil(box.current.offsetHeight / 160) + 1);
}, [])
   
    return<div className="flex justify-center items-center bg-white h-screen w-screen">
    <div ref={box} className="w-[80vw]  relative h-[80vh] bg-amber-600 ">
       
    {Array.from({ length: alongy }, (_, i) => (
       <div key={i} className="flex flex-row ">
       {Array.from({ length: alongx}, (_, j) => (
        <div key={j} className="loop w-fit ">
       <Loop  /> 
        </div>))}
       </div>
       ))}
       
        </div>

  
  
    
        
        </div>
}