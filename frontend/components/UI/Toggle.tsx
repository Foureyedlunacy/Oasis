'use client'

type ToggleProps = {
  checked: boolean
  onChange: (checked: boolean) => void
  id?: string
}

export default function Toggle({ checked, onChange, id }: ToggleProps) {
  return (
    <button
      type="button"
      id={id}
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 rounded-full transition-colors border-2 border-sky-600 ${
        checked ? 'bg-sky-500' : 'bg-gray-400'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 aspect-square w-[16px] rounded-full bg-white transition-transform ${checked ? 'translate-x-5 ' : 'translate-x-0 '}`}
      />
    </button>
  )
}