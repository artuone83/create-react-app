import { useDensitySwitch } from './useDensitySwitch'

export function DensitySwitch() {
  const { isCompact, toggle, label } = useDensitySwitch()

  return (
    <button
      type="button"
      aria-pressed={isCompact}
      onClick={toggle}
      className="rounded-md border px-2 py-1 aria-pressed:bg-gray-200"
    >
      {label}
    </button>
  )
}
