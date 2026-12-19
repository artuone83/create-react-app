import { z } from 'zod'

export const albumDtoSchema = z.object({
  id: z.number(),
  userId: z.number(),
  title: z.string(),
})
export const albumListDtoSchema = z.array(albumDtoSchema)

export type AlbumDto = z.infer<typeof albumDtoSchema>
