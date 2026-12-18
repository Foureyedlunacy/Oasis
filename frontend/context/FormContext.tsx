'use client'


import { createContext, useContext, useState, ReactNode } from 'react'
import { LEVELS, COLOURMAPS, VARIABLES } from '@/components/OceanMap'
import type { Colourmap, VariableKey } from '@/components/OceanMap'

export type FormState = {
   data: VariableKey      // was: string
  color: Colourmap 
  depth: string
  date: string
  max_lat: string
  min_lat: string
  max_long: string
  min_long: string
  label:boolean
}

type FormContextType = {
  form: FormState
  setForm: React.Dispatch<React.SetStateAction<FormState>>
}

const FormContext = createContext<FormContextType | null>(null)

export function FormProvider({ children }: { children: ReactNode }) {
  const [form, setForm] = useState<FormState>({
    data: 'thetao',
    color: 'thermal',
    depth: String(LEVELS[0]),
    date: '',
    max_lat: '85',
    min_lat: '-85',
    max_long: '180',
    min_long: '-180',
    label:true
  })

  return (
    <FormContext.Provider value={{ form, setForm }}>
      {children}
    </FormContext.Provider>
  )
}

// custom hook so you don't repeat useContext everywhere
export function useForm() {
  const ctx = useContext(FormContext)
  if (!ctx) throw new Error('useForm must be used inside <FormProvider>')
  return ctx
}