import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { API_ROUTES } from '@/api/routes'
import { apiUrl } from '@/test/apiUrl'
import { createTestQueryClient } from '@/test/renderWithProviders'
import { server } from '@/test/server'
import { POSTS_SEARCH_DEFAULTS } from './posts.constants'
import { postQueries } from './posts.queries'

describe('postQueries.list', () => {
  it('rejects a response that breaks the DTO', async () => {
    server.use(
      http.get(apiUrl(API_ROUTES.posts.list()), () =>
        HttpResponse.json([{ id: 'not-a-number' }]),
      ),
    )
    const queryClient = createTestQueryClient()

    await expect(
      queryClient.fetchQuery(postQueries.list(POSTS_SEARCH_DEFAULTS)),
    ).rejects.toThrow()
  })
})
