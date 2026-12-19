'use client'

import { useForm } from "@/context/FormContext"
import OceanMap from "./OceanMap"

export default function Maptab(){
    const {form}=useForm()
    return<>

     <div className=" grid grid-cols-1 md:grid-cols-2 h-[60vh] p-5 gap-3">
            <div className=" md:w-[27vw] aspect-square">
         <OceanMap syncGroup="hwllo"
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
         <div className=" md:w-[27vw] aspect-square">
         <OceanMap syncGroup="hwllo"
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
         <div className=" md:w-[27vw] aspect-square">
         <OceanMap
        syncGroup="hwllo"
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
        <div className=" md:h-full bg-white">
            hello
        </div>
        </div>
    
    
    </>
}