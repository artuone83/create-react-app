import { getRouteApi } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { usePosts } from './hooks/usePosts'
import { capitalize } from './utilities/capitalize'

const route = getRouteApi('/posts')

export function usePostsPage() {
  const { t } = useTranslation('posts')
  const { page, q, sort } = route.useSearch()
  const filters = { page, q, sort }
  const { data } = usePosts(filters)
  const posts = data.map((post) => ({ ...post, title: capitalize(post.title) }))

  return {
    posts,
    // A new key remounts the provider, so the selection resets whenever the
    // list shows different posts
    selectionKey: JSON.stringify(filters),
    visibleIds: posts.map((post) => post.id),
    nextPage: page + 1,
    // Picks count_one, count_few, count_many or count_other for the language
    countLabel: t('list.count', { count: posts.length }),
    emptyLabel: t('list.empty'),
    nextPageLabel: t('list.nextPage'),
  }
}
