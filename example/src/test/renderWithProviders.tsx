import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement, ReactNode } from 'react'

// A fresh client per test: no shared cache, no retries, failures show up at once
export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
}

export function createWrapper(queryClient = createTestQueryClient()) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  }
}

export function renderWithProviders(ui: ReactElement) {
  const queryClient = createTestQueryClient()
  return {
    user: userEvent.setup(),
    queryClient,
    ...render(ui, { wrapper: createWrapper(queryClient) }),
  }
}
