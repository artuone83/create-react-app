import { useEffect, useState, type ChangeEvent } from 'react'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import {
  POST_SORT_OPTIONS,
  SEARCH_DEBOUNCE_MS,
} from '@/features/posts/posts.constants'
import type { PostSort } from '@/features/posts/posts.types'

const route = getRouteApi('/posts')

export function usePostsToolbar() {
  const { t } = useTranslation('posts')
  const { q, sort } = route.useSearch()
  const navigate = useNavigate({ from: '/posts' })

  // The URL holds the search; useState holds only what is being typed, so
  // the URL (and the query) doesn't change on every keystroke
  const [draft, setDraft] = useState(q)

  // When the URL changes from outside (Back, a link), adopt its value.
  // Adjusting state during render, as the React docs recommend, not an effect
  const [previousQ, setPreviousQ] = useState(q)
  if (q !== previousQ) {
    setPreviousQ(q)
    setDraft(q)
  }

  // Syncing with an external system (the URL) after a pause is a job for an effect
  useEffect(() => {
    if (draft.trim() === q) return
    const timeout = setTimeout(() => {
      void navigate({
        search: (prev) => ({ ...prev, q: draft, page: 1 }),
        replace: true,
      })
    }, SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timeout)
  }, [draft, q, navigate])

  const sortLabels: Record<PostSort, string> = {
    newest: t('toolbar.sortOptions.newest'),
    oldest: t('toolbar.sortOptions.oldest'),
    title: t('toolbar.sortOptions.title'),
  }

  const handleSortChange = (e: ChangeEvent<HTMLSelectElement>) => {
    void navigate({
      search: (prev) => ({
        ...prev,
        sort: e.target.value as PostSort,
        page: 1,
      }),
    })
  }

  return {
    draft,
    handleDraftChange: (e: ChangeEvent<HTMLInputElement>) =>
      setDraft(e.target.value),
    sort,
    sortOptions: POST_SORT_OPTIONS.map((value) => ({
      value,
      label: sortLabels[value],
    })),
    handleSortChange,
    labels: {
      search: t('toolbar.searchLabel'),
      sort: t('toolbar.sortLabel'),
    },
  }
}
