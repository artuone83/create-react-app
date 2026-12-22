import type { QueryClient } from '@tanstack/react-query'
import {
  createRootRouteWithContext,
  retainSearchParams,
  stripSearchParams,
} from '@tanstack/react-router'
import { RootLayout } from '@/components/layout/root-layout'
import { ROOT_SEARCH_DEFAULTS } from '@/components/layout/root-layout/RootLayout.constants'
import { rootSearchSchema } from '@/components/layout/root-layout/RootLayout.schemas'

interface RouterContext {
  queryClient: QueryClient
}

export const Route = createRootRouteWithContext<RouterContext>()({
  validateSearch: rootSearchSchema,
  search: {
    middlewares: [
      // Every link keeps the density the user picked…
      retainSearchParams(['density']),
      // …unless it's the default, which stays out of the URL
      stripSearchParams(ROOT_SEARCH_DEFAULTS),
    ],
  },
  component: RootLayout,
})
