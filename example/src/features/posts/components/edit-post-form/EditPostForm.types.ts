import type { z } from 'zod'
import type { PostDto } from '@/api/dtos/posts.dto'
import type { createEditPostFormSchema } from './EditPostForm.schemas'

export type EditPostFormValues = z.infer<
  ReturnType<typeof createEditPostFormSchema>
>

export interface EditPostFormProps {
  post: PostDto
}
