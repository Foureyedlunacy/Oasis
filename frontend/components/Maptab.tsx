'use client'

import { useForm } from "@/context/FormContext"
import OceanMap from "./OceanMap"
import Link from "next/link"
import { BiZoomOut } from "react-icons/bi"
import { Buttonbar } from "./Volumetab";

export default function Maptab(){
    const {form}=useForm()
    return<>

     <div className="flex flex-col md:flex-row h-[60vh] p-5 gap-3">
        
            <div className=" md:w-[27vw] w-full h-[100vw] md:h-[27vw] z-5 aspect-square rounded-xl">
              
         <OceanMap 
                    variable={form.data}
                    colourmap={form.color}
                    date={form.date}
                    depth={Number(form.depth)}
                    box={{
                        latMin: Number(form.min_lat),
                        latMax: Number(form.max_lat),
                        lonMin: Number(form.min_long),
                        lonMax: Number(form.max_long)
                        ,
                    }}
                     showZoomControl={false}
                      showBorders={form.label}
                     />
                      
        </div>
<Buttonbar link="map"/>
        
        <div className=" md:h-full bg-white">
            hello
        </div>
        </div>
    
    
    </>
}