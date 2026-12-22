// Labels are translation keys in the layout namespace, translated in useRootLayout
export const NAV_LINKS = [
  { to: '/', labelKey: 'nav.home' },
  { to: '/posts', labelKey: 'nav.posts' },
] as const

export const DENSITY_OPTIONS = ['comfortable', 'compact'] as const

export const ROOT_SEARCH_DEFAULTS = {
  density: 'comfortable',
} as const
