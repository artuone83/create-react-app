import { useSuspenseQuery } from '@tanstack/react-query'
import { postQueries } from '@/features/posts/posts.queries'
import type { PostListFilters } from '@/features/posts/posts.types'

export function usePosts(filters: PostListFilters) {
  return useSuspenseQuery(postQueries.list(filters))
}
