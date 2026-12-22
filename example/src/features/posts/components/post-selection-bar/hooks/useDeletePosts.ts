import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { postMutations } from '@/features/posts/posts.mutations'
import { useToastActions } from '@/hooks/useToastActions'

interface DeletePostsOptions {
  onDeleted?: () => void
}

export function useDeletePosts() {
  const { t } = useTranslation('posts')
  const { show } = useToastActions()
  // One mutation for the whole selection; cache updates come from the factory
  const mutation = useMutation(postMutations.deleteMany())

  const deletePosts = (
    ids: readonly number[],
    { onDeleted }: DeletePostsOptions = {},
  ) =>
    mutation.mutate(ids, {
      onSuccess: () => {
        // UI side effects belong in the hook
        show(t('toasts.postsDeleted', { count: ids.length }))
        onDeleted?.()
      },
    })

  return { deletePosts, isPending: mutation.isPending }
}
