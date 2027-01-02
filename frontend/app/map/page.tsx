"use client"

import { useForm } from "@/context/FormContext"
import OceanMap from  "@/components/OceanMap"
import Link from "next/link";
import Inputtab from "@/components/Inputtab";

export default function Home(){
    const {form}=useForm()
    return<>
    <div className="h-screen w-full pt-16 bg-black">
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
                         <Link
        className="absolute bottom-0 active:bg-sky-400 font-bold active:text-sky-60 right-0 m-6 aspect-square w-10 rounded-2xl bg-sky-600 p-2 text-white transition ease-in-out hover:rounded-full"
        href="/"
      >
        O
      </Link>
    </div>
      <section className='md:fixed transition ease-out  md:mt-26 md:left-0 md:h-fit md:min-w-fit md:max-w-[20vw] md:py-4 md:rounded-r-3xl  h-fit w-full bg-black md:hover:opacity-50 text-white md:opacity-0 z-10'> 
                        <Inputtab />
                    </section>
    </>
}