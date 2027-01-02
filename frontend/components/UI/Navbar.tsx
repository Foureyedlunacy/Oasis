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
    <section className="bg-sky-600 flex h-16  items-center justify-center fixed top-0 left-0 right-0 z-1000
   ">
        <Link href="/" className='font-bold font-heading text-4xl pt-5 text-sky-200'>Oasis</Link>
     
    </section>
  )
}