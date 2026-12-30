"use client"
import OceanGlobe from "@/components/UI/Globe";
import Inputtab from '@/components/Inputtab';
import Link from "next/link";
export default function Home(){
    return<>
    <div className="md:aspect-none aspect-square md:h-screen  bg-black w-full pt-16 bg-radial from-gray-600 to-gray-900 z-0">
       
    <OceanGlobe/> 
    <Link className="absolute active:bg-sky-400 font-bold active:text-sky-60 w-10 aspect-square m-6 right-0 bottom-0 p-2 rounded-2xl hover:rounded-full transition ease-in-out bg-sky-600 text-white" href="/">O</Link>
  
    </div>
    <section className='md:fixed transition ease-out  md:mt-26 md:left-0 md:h-fit md:min-w-fit md:max-w-[20vw] md:py-4 md:rounded-r-3xl  h-[92vh] w-full bg-black md:hover:opacity-50 text-white md:opacity-0 z-10'> 
                    <Inputtab />
                </section>
    </>
}