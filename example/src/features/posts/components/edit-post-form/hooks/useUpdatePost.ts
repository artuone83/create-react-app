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

  const updatePost = async (variables: UpdatePostVariables) => {
    const updated = await mutation.mutateAsync(variables)
    // UI side effects belong here: redirect, toast, analytics
    show(t('toasts.postSaved'))
    await navigate({ to: '/posts' })
    return updated
  }

  return { updatePost, isPending: mutation.isPending, error: mutation.error }
}
