import ky from 'ky'

export const api = ky.create({
  baseUrl: import.meta.env.VITE_API_URL,
  timeout: 10_000,
  // TanStack Query already retries failed queries, so don't retry twice
  retry: 0,
  hooks: {
    beforeRequest: [
      ({ request }) => {
        const token = localStorage.getItem('token')
        if (token) request.headers.set('Authorization', `Bearer ${token}`)
      },
    ],
  },
})
