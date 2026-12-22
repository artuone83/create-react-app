import { useToaster } from './useToaster'

export function Toaster() {
  const { toasts, dismiss, dismissLabel } = useToaster()

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-4 flex flex-col gap-2"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="flex items-center gap-4 rounded-md border bg-white p-3 shadow"
        >
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => dismiss(toast.id)}
            className="text-sm underline"
          >
            {dismissLabel}
          </button>
        </div>
      ))}
    </div>
  )
}
