'use client'

import { createContext, useCallback, useContext, useState, ReactNode } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { LEVELS } from '@/components/OceanMap'
import type { OceanFormValues } from '@/components/OceanMap'
import { VARIABLE_RANGES } from '@/components/oceanRanges'
import { MarkerProvider } from '@/context/MarkerContext'
import { VolumeTextureProvider } from '@/context/VolumeTextureContext'

// range_min and range_max are the colour range (what the legend and map use).
// depth_min and depth_max are the depth limits for the volume, a different thing.
export type FormState = OceanFormValues & {
  range_min: string
  range_max: string
  /** Show the relief of the sea floor and the land in the volume view. */
  landmass: boolean
}

type FormContextType = {
  form: FormState
  setForm: Dispatch<SetStateAction<FormState>>
}

const FormContext = createContext<FormContextType | null>(null)

/**
 * The usual colour range for a variable, as strings for the form.
 * Edit the numbers in VARIABLE_RANGES (components/oceanRanges.ts).
 * A variable with no entry there gets empty strings.
 */
export function defaultRangeFor(data: string): { range_min: string; range_max: string } {
  const r = VARIABLE_RANGES[data]
  return r ? { range_min: String(r.min), range_max: String(r.max) } : { range_min: '', range_max: '' }
}

export function FormProvider({ children }: { children: ReactNode }) {
  const [form, setFormState] = useState<FormState>({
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
    depth_gap: '0.03',
    grid: true,
    landmass: true,
    ...defaultRangeFor('thetao'),
  })

  // Works like a normal setForm, with one addition: when the variable (data)
  // changes, the colour range switches to that variable's usual range. If the
  // same update also sets the range itself, that range is kept. You can still
  // type your own range afterwards, and it stays until the variable changes.
  const setForm = useCallback<Dispatch<SetStateAction<FormState>>>((action) => {
    setFormState((prev) => {
      const next = typeof action === 'function' ? (action as (s: FormState) => FormState)(prev) : action
      const variableChanged = next.data !== prev.data
      const rangeUntouched = next.range_min === prev.range_min && next.range_max === prev.range_max
      return variableChanged && rangeUntouched ? { ...next, ...defaultRangeFor(next.data) } : next
    })
  }, [])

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
