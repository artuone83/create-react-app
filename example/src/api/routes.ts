export const API_ROUTES = {
  posts: {
    list: () => 'posts',
    detail: (id: number) => `posts/${id}`,
    comments: (id: number) => `posts/${id}/comments`,
  },
  comments: {
    list: () => 'comments',
    detail: (id: number) => `comments/${id}`,
  },
  albums: {
    list: () => 'albums',
    detail: (id: number) => `albums/${id}`,
    photos: (id: number) => `albums/${id}/photos`,
  },
  photos: {
    list: () => 'photos',
    detail: (id: number) => `photos/${id}`,
  },
  todos: {
    list: () => 'todos',
    detail: (id: number) => `todos/${id}`,
  },
  users: {
    list: () => 'users',
    detail: (id: number) => `users/${id}`,
    posts: (id: number) => `users/${id}/posts`,
    albums: (id: number) => `users/${id}/albums`,
    todos: (id: number) => `users/${id}/todos`,
  },
} as const
