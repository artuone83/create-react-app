import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { postQueries } from '@/features/posts/posts.queries'
import {
  createTestQueryClient,
  createWrapper,
} from '@/test/renderWithProviders'
import { useUpdatePost } from './useUpdatePost'

const navigate = vi.hoisted(() => vi.fn())
vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-router')>()),
  useNavigate: () => navigate,
}))

describe('useUpdatePost', () => {
  beforeEach(() => navigate.mockClear())

  it('updates the cached post, then redirects to the list', async () => {
    const queryClient = createTestQueryClient()
    const { result } = renderHook(() => useUpdatePost(), {
      wrapper: createWrapper(queryClient),
    })

    act(() => result.current.updatePost({ id: 1, title: 'Renamed' }))

    // mutate returns nothing: wait for the redirect, which comes after the
    // factory has updated the cache
    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: '/posts' }))
    expect(
      queryClient.getQueryData(postQueries.detail(1).queryKey)?.title,
    ).toBe('Renamed')
  })
})
