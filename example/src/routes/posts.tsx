import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { PostsPage } from '@/features/posts/components/posts-page'
import { postQueries } from '@/features/posts/posts.queries'
import { i18n } from '@/i18n/i18n'

const postsSearchSchema = z.object({
  page: z.number().int().positive().default(1).catch(1),
})

export const Route = createFileRoute('/posts')({
  validateSearch: postsSearchSchema,
  loaderDeps: ({ search }) => ({ page: search.page }),
  // Fetch the posts and the posts translations in parallel, before the
  // component renders (and on link hover)
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(postQueries.list(deps)),
      i18n.loadNamespaces('posts'),
    ])
  },
  // Rendered fresh each time, so i18n.t uses the current language
  pendingComponent: () => <p>{i18n.t('loading')}</p>,
  errorComponent: ({ error }) => (
    <p role="alert">
      {error instanceof Error ? error.message : i18n.t('somethingWentWrong')}
    </p>
  ),
  component: PostsPage,
})
