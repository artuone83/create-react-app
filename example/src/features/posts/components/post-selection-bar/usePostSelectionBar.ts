import { useTranslation } from 'react-i18next'
import { usePostSelection } from '@/features/posts/hooks/usePostSelection'
import { usePostSelectionDispatch } from '@/features/posts/hooks/usePostSelectionDispatch'
import type { PostSelectionBarProps } from './PostSelectionBar.types'
import { useDeletePosts } from './hooks/useDeletePosts'

export function usePostSelectionBar({ visibleIds }: PostSelectionBarProps) {
  const { t } = useTranslation('posts')
  const selectedIds = usePostSelection()
  const dispatch = usePostSelectionDispatch()
  const { deletePosts, isPending } = useDeletePosts()

  const handleDelete = async () => {
    await deletePosts(selectedIds).catch(() => undefined)
    dispatch({ type: 'cleared' })
  }

  return {
    hasSelection: selectedIds.length > 0,
    isPending,
    selectAll: () => dispatch({ type: 'allSelected', ids: visibleIds }),
    clear: () => dispatch({ type: 'cleared' }),
    handleDelete: () => void handleDelete(),
    labels: {
      count: t('selection.count', { count: selectedIds.length }),
      selectAll: t('selection.selectAll'),
      clear: t('selection.clear'),
      delete: t('selection.deleteSelected'),
    },
  }
}
