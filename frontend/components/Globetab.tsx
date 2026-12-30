"use client"
import OceanGlobe from "./UI/Globe";
import { Buttonbar } from "./Volumetab";

export default function Globetab(){
    return<>
    <div className=" flex flex-col md:flex-row h-[60vh] p-5 gap-3">
        <div className=" md:w-[27vw] w-full h-[100vw] md:h-[27vw] z-5 aspect-square">
    <OceanGlobe/></div>
    <Buttonbar link="/globe"/>
    <div className=" md:h-full bg-white">
        hello
    </div>
    </div>
    </>
}