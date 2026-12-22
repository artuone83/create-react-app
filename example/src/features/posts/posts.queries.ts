import { queryOptions } from '@tanstack/react-query'
import { api } from '@/api/client'
import { postDtoSchema, postListDtoSchema } from '@/api/dtos/posts.dto'
import { API_ROUTES } from '@/api/routes'
import { POST_SORT_PARAMS, POSTS_PAGE_SIZE } from './posts.constants'
import type { PostListFilters } from './posts.types'

export const postQueries = {
  all: () => ['posts'] as const,
  lists: () => [...postQueries.all(), 'list'] as const,
  list: (filters: PostListFilters) =>
    queryOptions({
      queryKey: [...postQueries.lists(), filters] as const,
      queryFn: async ({ signal }) =>
        postListDtoSchema.parse(
          await api
            .get(API_ROUTES.posts.list(), {
              searchParams: {
                _page: filters.page,
                _limit: POSTS_PAGE_SIZE,
                ...POST_SORT_PARAMS[filters.sort],
                // json-server's full-text search; left out when empty
                ...(filters.q && { q: filters.q }),
              },
              signal,
            })
            .json(),
        ),
    }),
  details: () => [...postQueries.all(), 'detail'] as const,
  detail: (id: number) =>
    queryOptions({
      queryKey: [...postQueries.details(), id] as const,
      queryFn: async ({ signal }) =>
        postDtoSchema.parse(
          await api.get(API_ROUTES.posts.detail(id), { signal }).json(),
        ),
    }),
}
