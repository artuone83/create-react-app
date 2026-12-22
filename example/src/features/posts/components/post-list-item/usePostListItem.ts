import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { usePostSelection } from '@/features/posts/hooks/usePostSelection'
import { usePostSelectionDispatch } from '@/features/posts/hooks/usePostSelectionDispatch'
import { useDensity } from '@/hooks/useDensity'
import type { PostListItemProps } from './PostListItem.types'

const route = getRouteApi('/posts')

export function usePostListItem({ post }: PostListItemProps) {
  const { t } = useTranslation('posts')
  const navigate = useNavigate({ from: '/posts' })
  const isExpanded = route.useSearch({
    select: (search) => search.expanded === post.id,
  })
  const isCompact = useDensity() === 'compact'
  // Context: the selection belongs to the page, not to this item
  const isSelected = usePostSelection().includes(post.id)
  const dispatch = usePostSelectionDispatch()

  const toggleExpanded = () =>
    void navigate({
      search: (prev) => ({
        ...prev,
        expanded: isExpanded ? undefined : post.id,
      }),
      replace: true,
      resetScroll: false,
    })

  return {
    title: post.title,
    body: post.body,
    isExpanded,
    isCompact,
    isSelected,
    toggleExpanded,
    toggleSelected: () => dispatch({ type: 'toggled', id: post.id }),
    labels: {
      select: t('list.selectPost', { title: post.title }),
      toggle: isExpanded ? t('list.hideBody') : t('list.showBody'),
    },
  }
}
