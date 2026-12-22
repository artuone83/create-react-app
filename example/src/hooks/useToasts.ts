import { useToastStore } from '@/stores/toast.store'

// One selector per hook: components re-render only when this slice changes
export function useToasts() {
  return useToastStore((state) => state.toasts)
}
