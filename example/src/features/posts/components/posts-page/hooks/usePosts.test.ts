import { renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { POSTS } from '@/test/handlers/posts.handlers'
import { createWrapper } from '@/test/renderWithProviders'
import { usePosts } from './usePosts'

describe('usePosts', () => {
  it('returns the parsed posts for a page', async () => {
    const { result } = renderHook(() => usePosts({ page: 1 }), {
      wrapper: createWrapper(),
    })

    await waitFor(() => expect(result.current.data).toEqual(POSTS))
  })
})
