"use client";


import Docs from '@/components/Docs';
import Globetab from '@/components/Globetab';
import Inputtab from '@/components/Inputtab';
import Maptab from '@/components/Maptab';
import Changetab from '@/components/UI/Changetab';

import { Responsebox } from '@/components/UI/Responsebox';
import { Wave } from '@/components/UI/Wave';
import volumetab from '@/components/Volumetab';
import { useMediaQuery } from '@/hooks/useMediaQuery'


import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

export default function Home(){
     const isDesktop = useMediaQuery('(min-width: 768px)')
    return<div className='no-scrollbar  md:fixed md:right-0 md:top-0 md:w-[80vw] overflow-y-auto md:h-screen snap-y snap-mandatory scroll-pt-16
      w-full'>
    <div className='flex  flex-col md:h-screen no-scrollbar  snap-start'>
        <section className='z-30 relative h-screen h-32 w-full bg-amber-800 md:flex-1 md:mt-16'>
          <div className='w-30 absolute bottom-0 left-25'>
          <Wave /></div> 
          <div className='w-30 absolute bottom-0  left-0  '>
          <Wave /></div>
      
       
       
       
       
       
        </section>
        <section className='text-sky-300 z-50 md:fixed md:left-0 md:h-full md:min-w-fit md:max-w-[20vw] md:pt-16  h-fit w-full bg-cyan-950'> 
            <Inputtab />
        </section>
        <section className='h-fit md:flex-3 w-full bg-amber-500 '>
        <Changetab/>
        </section>
      
       
    </div>  
    <section className='h-[200vh] bg-amber-300 w-full snap-start'>
           
        </section>
        </div>
}