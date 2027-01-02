'use client'
import { sendComplaint } from '@/hooks/EmailActions'
import { useActionState, useState } from 'react'
import { BiCross, BiCut, BiX } from 'react-icons/bi'


export function Responsebox() {
  const [checked, setChecked] = useState(false)
  const [status, action, pending] = useActionState(sendComplaint, '')

  return (
    <div className=" md:w-sm bg-sky-800 relative ">
    <form action={action} className="flex flex-col gap-2 p-4 w-full">
      <input className="inputfeild text-left w-full text-white text-semibold " name="name" placeholder="Name" required />
      <input className="inputfeild text-left w-full text-white text-semibold " name="email" type="email" placeholder="Email" required />
      <textarea className="focus:bg-sky-600 rounded-md p-2 bg-sky-900 outline-none focus:outline-2 focus:outline-sky-800 text-white text-semibold   " name="message" placeholder="Message" maxLength={5000} required />
      <button onClick={() => setChecked(!checked)} className='bg-sky-600 text-bold text-white ml-70 p-2 rounded-md active:rounded-lg ' disabled={pending}>{pending ? 'Sending...' : 'Send'}</button>
      <div className={checked ? 'shadow-md shadow-black  w-70 absolute top-[50%] left-[50%] transform -translate-x-1/2 -translate-y-1/2 bg-sky-300  pt-10 gap-3 flex flex-col rounded-lg' : 'hidden'}>
      <button className=' text-2xl absolute top-0 right-0   ' onClick={() => setChecked(!checked)}><BiX/></button>
      <p className='px-10 text-center text-sky-800 '>{pending ? 'Sending...' : status} </p>
      <div className='w-full pt-3 bg-sky-700 rounded-b-lg'>
      <img className="whale   flex-2" src={'/images/Navbar.png'} alt="logo" />
      </div></div>
    </form></div>
  )
}
