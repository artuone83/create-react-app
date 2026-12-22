import type { z } from 'zod'
import type { UpdatePostRequestDto } from '@/api/dtos/posts.dto'
import type { POST_SORT_OPTIONS } from './posts.constants'
import type { postsSearchSchema } from './posts.schemas'

export type PostSort = (typeof POST_SORT_OPTIONS)[number]

export type PostsSearch = z.infer<typeof postsSearchSchema>

// What the list query depends on. `expanded` is left out on purpose:
// opening a post must not refetch the list
export type PostListFilters = Pick<PostsSearch, 'page' | 'q' | 'sort'>

export type UpdatePostVariables = UpdatePostRequestDto & { id: number }
