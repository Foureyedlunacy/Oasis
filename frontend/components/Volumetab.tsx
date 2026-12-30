
"use client"
import Link from "next/link";
import Volume from "./UI/Volume";
import { useForm } from "@/context/FormContext";

export function Buttonbar({link}:{link:string}){
    const {form,setForm}=useForm()
    return<div className="bg-gray-300 rounded-xl flex flex-row md:flex-col gap-4 p-4 w-full md:w-18 md:h-[27vw] ">
        <Link
        className=" aspect-square w-10 rounded-2xl active:bg-sky-400 font-bold active:text-sky-60 bg-sky-600 p-2 text-white transition ease-in-out hover:rounded-full"
        href={link}
      >
        O
      </Link>
       <button
        className=" aspect-square w-10 rounded-2xl active:bg-sky-400 font-bold active:text-sky-600 bg-sky-600 p-2 text-white transition ease-in-out hover:rounded-full"
        onClick={()=>{setForm({...form})}}
      >
        O
      </button>

    </div>
}

export default function Volumetab() {
  return<div className=" flex flex-col md:flex-row  h-[60vh] p-5 gap-3">
          <div className=" md:w-[27vw]  w-full h-[100vw] md:h-[27vw] aspect-square z-5">
      <Volume/>
      
   
      </div>
     <div className="   ">
     <Buttonbar link="/volume" /></div>
      <div className=" md:h-full bg-white">
          hello
      </div>
      
      </div>

  }