import type { ComponentProps } from 'react'
export function Button(props: ComponentProps<'button'>) {
  return <button className="rounded-md border px-3 py-2" {...props} />
}
