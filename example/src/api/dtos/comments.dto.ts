import { z } from 'zod'

export const commentDtoSchema = z.object({
  id: z.number(),
  postId: z.number(),
  name: z.string(),
  email: z.string(),
  body: z.string(),
})
export const commentListDtoSchema = z.array(commentDtoSchema)

export type CommentDto = z.infer<typeof commentDtoSchema>
