import { create } from 'zustand'

// How long a toast stays on screen
const TOAST_DURATION_MS = 4000

interface Toast {
  id: number
  message: string
}

interface ToastStore {
  toasts: Toast[]
  // Actions sit in their own object: they never change, so a component that
  // only shows toasts never re-renders because of them
  actions: {
    show: (message: string) => void
    dismiss: (id: number) => void
  }
}

let nextId = 1

// Not a user choice and not worth a link, so not URL state; pushed from code
// (a mutation hook) that shares no React parent with where toasts render
export const useToastStore = create<ToastStore>()((set, get) => ({
  toasts: [],
  actions: {
    show: (message) => {
      const id = nextId++
      set((state) => ({ toasts: [...state.toasts, { id, message }] }))
      setTimeout(() => get().actions.dismiss(id), TOAST_DURATION_MS)
    },
    dismiss: (id) =>
      set((state) => ({
        toasts: state.toasts.filter((toast) => toast.id !== id),
      })),
  },
}))
