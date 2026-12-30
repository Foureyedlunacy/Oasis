"use client"

import Volume from "@/components/UI/Volume";
import Link from "next/link";
import Inputtab from '@/components/Inputtab';
import VolumeGlobe from "@/components/UI/VolumeGlobe";
export default function Home(){
   
    return<>
    <div className="md:h-screen aspect-square md:aspect-auto w-screen  bg-black pt-16 ">
     <VolumeGlobe/>
 <Link
        className="absolute active:bg-sky-400 font-bold active:text-sky-60 bottom-0 right-0 m-6 aspect-square w-10 rounded-2xl bg-sky-600 p-2 text-white transition ease-in-out hover:rounded-full"
        href="/"
      >
        O
      </Link>
   
    </div>
      <section className='md:fixed transition ease-out  md:mt-26 md:left-0 md:h-fit md:min-w-fit md:max-w-[20vw] md:py-4 md:rounded-r-3xl  h-[92vh] w-full bg-black md:hover:opacity-50 text-white md:opacity-0 z-10'> 
                        <Inputtab />
                    </section>
    </>
}