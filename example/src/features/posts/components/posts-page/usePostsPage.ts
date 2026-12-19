import { getRouteApi } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { usePosts } from './hooks/usePosts'
import { capitalize } from './utilities/capitalize'

const route = getRouteApi('/posts')

export function usePostsPage() {
  const { t } = useTranslation('posts')
  const { page } = route.useSearch()
  const { data } = usePosts({ page })
  const posts = data.map((post) => ({ ...post, title: capitalize(post.title) }))

  return {
    posts,
    nextPage: page + 1,
    // Picks count_one, count_few, count_many or count_other for the language
    countLabel: t('list.count', { count: posts.length }),
    nextPageLabel: t('list.nextPage'),
  }
}
