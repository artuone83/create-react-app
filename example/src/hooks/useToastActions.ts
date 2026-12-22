import { useToastStore } from '@/stores/toast.store'

export function useToastActions() {
  return useToastStore((state) => state.actions)
}
