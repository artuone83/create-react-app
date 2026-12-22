import { http, HttpResponse } from 'msw'
import type { PostDto } from '@/api/dtos/posts.dto'
import { API_ROUTES } from '@/api/routes'
import { apiUrl } from '../apiUrl'

export const POSTS: PostDto[] = [
  { id: 1, userId: 1, title: 'first post', body: 'Hello' },
  { id: 2, userId: 1, title: 'second post', body: 'World' },
]

export const postsHandlers = [
  // Mimics json-server: `q` searches, `_sort` and `_order` sort
  http.get(apiUrl(API_ROUTES.posts.list()), ({ request }) => {
    const params = new URL(request.url).searchParams
    const q = params.get('q')?.toLowerCase() ?? ''
    const key = (params.get('_sort') ?? 'id') as 'id' | 'title'
    const direction = params.get('_order') === 'desc' ? -1 : 1
    const posts = POSTS.filter((post) =>
      `${post.title} ${post.body}`.toLowerCase().includes(q),
    ).toSorted((a, b) => (a[key] > b[key] ? 1 : -1) * direction)
    return HttpResponse.json(posts)
  }),
  http.get(apiUrl('posts/:id'), ({ params }) => {
    const post = POSTS.find((p) => p.id === Number(params.id))
    return post
      ? HttpResponse.json(post)
      : new HttpResponse(null, { status: 404 })
  }),
  http.delete(apiUrl('posts/:id'), () => HttpResponse.json({})),
  http.patch(apiUrl('posts/:id'), async ({ params, request }) => {
    const post = POSTS.find((p) => p.id === Number(params.id))
    if (!post) return new HttpResponse(null, { status: 404 })
    const changes = (await request.json()) as Partial<PostDto>
    return HttpResponse.json({ ...post, ...changes })
  }),
]
