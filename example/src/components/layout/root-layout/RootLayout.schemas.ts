import { z } from 'zod'
import { DENSITY_OPTIONS, ROOT_SEARCH_DEFAULTS } from './RootLayout.constants'

// App-wide UI choices: valid on every route, kept in the URL
export const rootSearchSchema = z.object({
  density: z
    .enum(DENSITY_OPTIONS)
    .default(ROOT_SEARCH_DEFAULTS.density)
    .catch(ROOT_SEARCH_DEFAULTS.density),
})
