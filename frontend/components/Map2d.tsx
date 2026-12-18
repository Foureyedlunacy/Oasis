'use client'

import { useForm } from "@/context/FormContext"
import OceanMap from "./OceanMap"

export default function Map2d(){
    const {form}=useForm()
    return<>
    <div className="w-full h-full bg-green-300 font-bold text-8xl text-center flex items-center justify-center">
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
    </>
}