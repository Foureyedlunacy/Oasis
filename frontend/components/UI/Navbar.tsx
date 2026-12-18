'use client'

import { useGSAP } from '@gsap/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const links = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
]

export default function Navbar() {
  useGSAP()

  return (
    <nav className="bg-blue-700 h-16 flex flex-row items-center justify-center fixed top-0 left-0 right-0 z-50
   ">
        <h1 className='font-bold font-heading text-4xl pt-5 text-sky-200'>Oasis</h1>
     
    </nav>
  )
}