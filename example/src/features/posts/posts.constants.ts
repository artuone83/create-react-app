export const POSTS_PAGE_SIZE = 10

export const POST_SORT_OPTIONS = ['newest', 'oldest', 'title'] as const

// How each sort option maps to JSONPlaceholder's json-server parameters
export const POST_SORT_PARAMS = {
  newest: { _sort: 'id', _order: 'desc' },
  oldest: { _sort: 'id', _order: 'asc' },
  title: { _sort: 'title', _order: 'asc' },
} as const

// Values left out of the URL: /posts instead of /posts?page=1&q=&sort=newest
export const POSTS_SEARCH_DEFAULTS = {
  page: 1,
  q: '',
  sort: 'newest',
} as const

// Wait this long after the last keystroke before writing the search to the URL
export const SEARCH_DEBOUNCE_MS = 300
