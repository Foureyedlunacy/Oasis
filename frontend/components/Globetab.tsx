"use client"
import OceanLegend from "./OceanLegend";
import OceanGlobe from "./UI/Globe";
import { Buttonbar } from "./Volumetab";
import { useForm } from "@/context/FormContext";
export default function Globetab(){
    const {form}=useForm()
    return<>
    <div className=" flex flex-col md:flex-row md:h-[60vh] p-5 gap-3">
        <div className=" md:w-[27vw] w-full h-[100vw] md:h-[27vw] z-5 aspect-square">
    <OceanGlobe/></div>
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
    <Buttonbar link="/globe"/>
    <div className=" md:h-full bg-white">
        hello
    </div>
    </div>
    </>
}