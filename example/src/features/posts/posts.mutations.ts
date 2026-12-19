import { mutationOptions } from '@tanstack/react-query'
import { api } from '@/api/client'
import {
  createPostRequestDtoSchema,
  postDtoSchema,
  updatePostRequestDtoSchema,
  type CreatePostRequestDto,
} from '@/api/dtos/posts.dto'
import { API_ROUTES } from '@/api/routes'
import { postQueries } from './posts.queries'
import type { UpdatePostVariables } from './posts.types'

export const postMutations = {
  create: () =>
    mutationOptions({
      mutationKey: ['posts', 'create'],
      mutationFn: async (body: CreatePostRequestDto) =>
        postDtoSchema.parse(
          await api
            .post(API_ROUTES.posts.list(), {
              json: createPostRequestDtoSchema.parse(body),
            })
            .json(),
        ),
      onSuccess: (_created, _vars, _ctx, { client }) =>
        client.invalidateQueries({ queryKey: postQueries.lists() }),
    }),
  update: () =>
    mutationOptions({
      mutationKey: ['posts', 'update'],
      mutationFn: async ({ id, ...changes }: UpdatePostVariables) =>
        postDtoSchema.parse(
          await api
            .patch(API_ROUTES.posts.detail(id), {
              json: updatePostRequestDtoSchema.parse(changes),
            })
            .json(),
        ),
      onSuccess: (updated, _vars, _ctx, { client }) => {
        client.setQueryData(postQueries.detail(updated.id).queryKey, updated)
        return client.invalidateQueries({ queryKey: postQueries.lists() })
      },
    }),
  delete: () =>
    mutationOptions({
      mutationKey: ['posts', 'delete'],
      mutationFn: async (id: number) => {
        await api.delete(API_ROUTES.posts.detail(id))
        return id
      },
      onSuccess: (id, _vars, _ctx, { client }) => {
        client.removeQueries({ queryKey: postQueries.detail(id).queryKey })
        return client.invalidateQueries({ queryKey: postQueries.lists() })
      },
    }),
}
