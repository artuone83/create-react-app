import { http, HttpResponse } from 'msw'
import type { PostDto } from '@/api/dtos/posts.dto'
import { API_ROUTES } from '@/api/routes'
import { apiUrl } from '../apiUrl'

export const POSTS: PostDto[] = [
  { id: 1, userId: 1, title: 'first post', body: 'Hello' },
  { id: 2, userId: 1, title: 'second post', body: 'World' },
]

export const postsHandlers = [
  http.get(apiUrl(API_ROUTES.posts.list()), () => HttpResponse.json(POSTS)),
  http.get(apiUrl('posts/:id'), ({ params }) => {
    const post = POSTS.find((p) => p.id === Number(params.id))
    return post
      ? HttpResponse.json(post)
      : new HttpResponse(null, { status: 404 })
  }),
  http.patch(apiUrl('posts/:id'), async ({ params, request }) => {
    const post = POSTS.find((p) => p.id === Number(params.id))
    if (!post) return new HttpResponse(null, { status: 404 })
    const changes = (await request.json()) as Partial<PostDto>
    return HttpResponse.json({ ...post, ...changes })
  }),
]
