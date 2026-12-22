import { createFileRoute, stripSearchParams } from '@tanstack/react-router'
import { PostsPage } from '@/features/posts/components/posts-page'
import { POSTS_SEARCH_DEFAULTS } from '@/features/posts/posts.constants'
import { postQueries } from '@/features/posts/posts.queries'
import { postsSearchSchema } from '@/features/posts/posts.schemas'
import { i18n } from '@/i18n/i18n'

export const Route = createFileRoute('/posts')({
  validateSearch: postsSearchSchema,
  // Keep default values out of the URL
  search: { middlewares: [stripSearchParams(POSTS_SEARCH_DEFAULTS)] },
  // Only what the query depends on: toggling `expanded` doesn't re-run the loader
  loaderDeps: ({ search: { page, q, sort } }) => ({ page, q, sort }),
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
