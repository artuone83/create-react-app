import { z } from 'zod'

// Response DTOs: what the API sends back
export const postDtoSchema = z.object({
  id: z.number(),
  userId: z.number(),
  title: z.string(),
  body: z.string(),
})
export const postListDtoSchema = z.array(postDtoSchema)

// Request DTOs: what we send to the API
export const createPostRequestDtoSchema = postDtoSchema.pick({
  userId: true,
  title: true,
  body: true,
})
export const updatePostRequestDtoSchema = postDtoSchema.pick({ title: true })

export type PostDto = z.infer<typeof postDtoSchema>
export type CreatePostRequestDto = z.infer<typeof createPostRequestDtoSchema>
export type UpdatePostRequestDto = z.infer<typeof updatePostRequestDtoSchema>
