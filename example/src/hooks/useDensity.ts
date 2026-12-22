import { getRouteApi } from '@tanstack/react-router'

const rootRoute = getRouteApi('__root__')

export function useDensity() {
  return rootRoute.useSearch({ select: (search) => search.density })
}
