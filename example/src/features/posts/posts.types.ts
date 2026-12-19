import type { UpdatePostRequestDto } from '@/api/dtos/posts.dto'

export interface PostListFilters {
  page: number
}

export type UpdatePostVariables = UpdatePostRequestDto & { id: number }
