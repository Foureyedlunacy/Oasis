'use client'

import { useForm } from "@/context/FormContext"
import OceanMap from "./OceanMap"
import Link from "next/link"
import { BiZoomOut } from "react-icons/bi"
import { Buttonbar } from "./Volumetab";
import OceanLegend from "./OceanLegend"

export default function Maptab(){
    const {form}=useForm()
    return<>

     <div className="flex flex-col md:flex-row md:h-[60vh] p-5 gap-3">
        
            <div className=" md:w-[27vw] w-full  z-5 aspect-square rounded-xl">
              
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
                      showBorders={form.label} showVectors
                     />
                    
                      
        </div>
           <OceanLegend
                              className="md:w-[27vw] w-full md:hidden block md:h-[27vw]  rounded-xl"
                         variable={form.data}
                         colourmap={form.color}
                         
                         rangeMin={form.range_min}
                         rangeMax={form.range_max}
                         depth={Number(form.depth)}
                         date={form.date}
                         orientation="horizontal"
                          />
                           <OceanLegend
                              className="md:w-26 w-0 hidden md:block md:h-[27vw]  rounded-xl"
                         variable={form.data}
                         colourmap={form.color}
                         rangeMin={form.range_min}
                         rangeMax={form.range_max}
                         
                         depth={Number(form.depth)}
                         date={form.date}
                         orientation="vertical"
                          />
<Buttonbar link="map"/>
        
        <div className=" md:h-full bg-white">
            hello
        </div>
        </div>
    
    
    </>
}