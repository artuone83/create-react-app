import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { useMutation } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { apiUrl } from '@/test/apiUrl'
import {
  createTestQueryClient,
  createWrapper,
} from '@/test/renderWithProviders'
import { server } from '@/test/server'
import { postMutations } from './posts.mutations'
import { postQueries } from './posts.queries'

describe('postMutations.deleteMany', () => {
  it('deletes every post and drops their cached details', async () => {
    const deleted: string[] = []
    server.use(
      http.delete(apiUrl('posts/:id'), ({ params }) => {
        deleted.push(String(params.id))
        return HttpResponse.json({})
      }),
    )
    const queryClient = createTestQueryClient()
    queryClient.setQueryData(postQueries.detail(1).queryKey, {
      userId: 1,
      id: 1,
      title: 'first post',
      body: 'Hello',
    })

    const { result } = renderHook(
      () => useMutation(postMutations.deleteMany()),
      { wrapper: createWrapper(queryClient) },
    )

    act(() => result.current.mutate([1, 2]))

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(deleted.toSorted()).toEqual(['1', '2'])
    expect(
      queryClient.getQueryData(postQueries.detail(1).queryKey),
    ).toBeUndefined()
  })
})
