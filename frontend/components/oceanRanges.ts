/*
  Typical colour range for each variable. The form uses it to fill range_min
  and range_max when the variable changes, and the legend uses it when no range
  is given. These are my estimates of sensible global ranges, so change them to
  suit your data. Units: °C, psu, m/s and m.

  This file imports nothing, so anything can use it.
*/
export const VARIABLE_RANGES: Partial<Record<string, { min: number; max: number }>> = {
  thetao: { min: -2, max: 32 },
  so: { min: 30, max: 40 },
  uo: { min: -1.5, max: 1.5 },
  vo: { min: -1.5, max: 1.5 },
  wo: { min: -0.001, max: 0.001 },
  zos: { min: -1.5, max: 1.5 },
  mlotst: { min: 0, max: 500 },
  tob: { min: -2, max: 30 },
  sob: { min: 30, max: 40 },
}
