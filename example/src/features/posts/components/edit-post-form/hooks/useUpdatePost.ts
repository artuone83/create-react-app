import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { postMutations } from '@/features/posts/posts.mutations'
import type { UpdatePostVariables } from '@/features/posts/posts.types'

export function useUpdatePost() {
  const navigate = useNavigate()
  // Cache updates come from the factory
  const mutation = useMutation(postMutations.update())

  const updatePost = async (variables: UpdatePostVariables) => {
    const updated = await mutation.mutateAsync(variables)
    // UI side effects belong here: redirect, toast, analytics
    await navigate({ to: '/posts' })
    return updated
  }

  return { updatePost, isPending: mutation.isPending, error: mutation.error }
}
