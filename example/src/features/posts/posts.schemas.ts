import { z } from 'zod'
import { POST_SORT_OPTIONS, POSTS_SEARCH_DEFAULTS } from './posts.constants'

// Everything the user chooses on the posts page lives in the URL: it survives
// a reload, works with Back and Forward, and can be shared as a link
export const postsSearchSchema = z.object({
  page: z
    .number()
    .int()
    .positive()
    .default(POSTS_SEARCH_DEFAULTS.page)
    .catch(POSTS_SEARCH_DEFAULTS.page),
  q: z
    .string()
    .trim()
    .default(POSTS_SEARCH_DEFAULTS.q)
    .catch(POSTS_SEARCH_DEFAULTS.q),
  sort: z
    .enum(POST_SORT_OPTIONS)
    .default(POSTS_SEARCH_DEFAULTS.sort)
    .catch(POSTS_SEARCH_DEFAULTS.sort),
  // The post whose body is open; a UI toggle, so it goes in the URL too
  expanded: z.number().int().positive().optional().catch(undefined),
})
