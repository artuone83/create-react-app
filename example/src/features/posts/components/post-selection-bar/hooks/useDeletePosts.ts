import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { postMutations } from '@/features/posts/posts.mutations'
import { useToastActions } from '@/hooks/useToastActions'

export function useDeletePosts() {
  const { t } = useTranslation('posts')
  const { show } = useToastActions()
  // Cache updates come from the factory
  const mutation = useMutation(postMutations.delete())

  const deletePosts = async (ids: readonly number[]) => {
    await Promise.all(ids.map((id) => mutation.mutateAsync(id)))
    // UI side effects belong in the hook
    show(t('toasts.postsDeleted', { count: ids.length }))
  }

  return { deletePosts, isPending: mutation.isPending }
}
