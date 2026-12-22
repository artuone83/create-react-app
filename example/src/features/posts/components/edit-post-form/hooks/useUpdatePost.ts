import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { postMutations } from '@/features/posts/posts.mutations'
import type { UpdatePostVariables } from '@/features/posts/posts.types'
import { useToastActions } from '@/hooks/useToastActions'

export function useUpdatePost() {
  const { t } = useTranslation('posts')
  const navigate = useNavigate()
  const { show } = useToastActions()
  // Cache updates come from the factory
  const mutation = useMutation(postMutations.update())

  // mutate, not mutateAsync: React Query handles a failed save (it shows up
  // through `error`), and these callbacks are skipped if the form is gone
  const updatePost = (variables: UpdatePostVariables) =>
    mutation.mutate(variables, {
      // UI side effects belong here: they run after the factory's onSuccess,
      // so the cache is already fresh when the list opens
      onSuccess: () => {
        show(t('toasts.postSaved'))
        void navigate({ to: '/posts' })
      },
    })

  return { updatePost, isPending: mutation.isPending, error: mutation.error }
}
