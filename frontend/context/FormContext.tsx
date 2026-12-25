'use client'

import { createContext, useContext, useState, ReactNode } from 'react'
import { LEVELS } from '@/components/OceanMap'
import type { OceanFormValues } from '@/components/OceanMap'
import { MarkerProvider } from '@/context/MarkerContext'
import { VolumeTextureProvider } from '@/context/VolumeTextureContext'

export type FormState = OceanFormValues

type FormContextType = {
  form: FormState
  setForm: React.Dispatch<React.SetStateAction<FormState>>
}

const FormContext = createContext<FormContextType | null>(null)

export function FormProvider({ children }: { children: ReactNode }) {
  const [form, setForm] = useState<FormState>({
    group: 'physics',
    data: 'thetao',
    color: 'thermal',
    depth: String(LEVELS[0]),
    period: 'day',
    date: '2008-2-11',
    ocean: 'global',
    max_lat: '85',
    min_lat: '-80',
    max_long: '180',
    min_long: '-180',
    label: true,
    borders: true,
    markers: true,
    vectors: false,
    depth_min: '0',
    depth_max: '6000',
    depth_gap: '0.06',
    grid: true,
  })

  // MarkerProvider sits here so every map and the marker list share one marker store.
  // VolumeTextureProvider sits here so layers build before the volume view is opened.
  return (
    <FormContext.Provider value={{ form, setForm }}>
      <VolumeTextureProvider form={form}>
        <MarkerProvider>{children}</MarkerProvider>
      </VolumeTextureProvider>
    </FormContext.Provider>
  )
}

// custom hook so you don't repeat useContext everywhere
export function useForm() {
  const ctx = useContext(FormContext)
  if (!ctx) throw new Error('useForm must be used inside <FormProvider>')
  return ctx
}
