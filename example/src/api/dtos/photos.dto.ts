import { z } from 'zod'

export const photoDtoSchema = z.object({
  id: z.number(),
  albumId: z.number(),
  title: z.string(),
  url: z.string(),
  thumbnailUrl: z.string(),
})
export const photoListDtoSchema = z.array(photoDtoSchema)

export type PhotoDto = z.infer<typeof photoDtoSchema>
