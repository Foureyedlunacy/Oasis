"use client"
import OceanGlobe from "./UI/Globe";

export default function Globetab(){
    return<>
    <div className=" grid grid-cols-1 md:grid-cols-2 h-[60vh] p-5 gap-3">
        <div className=" md:w-[27vw] aspect-square">
    <OceanGlobe/></div>
    <div className=" md:h-full bg-white">
        hello
    </div>
    </div>
    </>
}