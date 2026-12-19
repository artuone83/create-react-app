import { z } from 'zod'

export const todoDtoSchema = z.object({
  id: z.number(),
  userId: z.number(),
  title: z.string(),
  completed: z.boolean(),
})
export const todoListDtoSchema = z.array(todoDtoSchema)

export type TodoDto = z.infer<typeof todoDtoSchema>
