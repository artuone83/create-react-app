import { renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { POSTS_SEARCH_DEFAULTS } from '@/features/posts/posts.constants'
import { POSTS } from '@/test/handlers/posts.handlers'
import { createWrapper } from '@/test/renderWithProviders'
import { usePosts } from './usePosts'

describe('usePosts', () => {
  it('returns the parsed posts for a page, newest first', async () => {
    const { result } = renderHook(() => usePosts(POSTS_SEARCH_DEFAULTS), {
      wrapper: createWrapper(),
    })

    await waitFor(() => expect(result.current.data).toEqual(POSTS.toReversed()))
  })
})
