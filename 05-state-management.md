# Part 5: State management

This part builds on [Part 2: Architecture](02-architecture.md) (features, factories, component hooks), [Part 3: Testing](03-testing.md) (tests) and [Part 4: Multi-language](04-multi-language.md) (translations). It answers the question every React codebase eventually argues about: where does this piece of state live? The answer is a short decision table, a few strict rules, and very little Zustand.

## Where does this state live?

Go down the table and stop at the first row that fits:

| State | Where it lives | Example in the app |
| --- | --- | --- |
| Server data | TanStack Query (Part 2) | the posts list |
| Form input | TanStack Form (Part 2) | the edit post form |
| Anything the user chose: filters, sorting, paging, UI toggles | The URL, as typed search params | `page`, `q`, `sort`, `expanded`, `density` |
| Temporary, owned by one component | `useState` | the search text while you’re still typing |
| Temporary, one component, several related actions | `useReducer` | selecting posts: toggle, select all, clear |
| Shared by a subtree | Context (usually with a reducer) | the selection, shared by the selection bar and every list item |
| App-wide, not a user choice, pushed from outside React’s tree | Zustand | the toast queue |

Three rules follow from the table:

1. **If the user chose it, it goes in the URL.** A filter, a sort order, an open panel, a view mode: the user expects it to survive a reload, to work with Back and Forward, and to come along when they share a link. The URL does all three for free, and TanStack Router makes it typed.
2. **Never copy server data into client state.** No `useState(data)`, no store that mirrors a query. TanStack Query already caches, refetches and shares it; a copy only goes stale.
3. **Zustand is the exception, not the default.** Most “global state” is either server data or a user choice, and both already have a home. What is left is small, and usually transient.

## URL state: the default for user choices

Part 2 already kept `page` in the URL. Now everything the user picks on the posts page joins it. The schema moves out of the route file into the feature, next to the other schemas:

```ts
// src/features/posts/posts.schemas.ts (changes)
import { z } from 'zod'
import { POST_SORT_OPTIONS, POSTS_SEARCH_DEFAULTS } from './posts.constants'

// Everything the user picks on the posts page lives in the URL
export const postsSearchSchema = z.object({
  page: z
    .number()
    .int()
    .positive()
    .default(POSTS_SEARCH_DEFAULTS.page)
    .catch(POSTS_SEARCH_DEFAULTS.page),
  q: z
    .string()
    .trim()
    .default(POSTS_SEARCH_DEFAULTS.q)
    .catch(POSTS_SEARCH_DEFAULTS.q),
  sort: z
    .enum(POST_SORT_OPTIONS)
    .default(POSTS_SEARCH_DEFAULTS.sort)
    .catch(POSTS_SEARCH_DEFAULTS.sort),
  // A UI toggle: which post shows its body
  expanded: z.number().int().positive().optional().catch(undefined),
})
```

The defaults and the sort options are data, so they live in `posts.constants.ts`:

```ts
// src/features/posts/posts.constants.ts
export const POSTS_PAGE_SIZE = 10

export const POST_SORT_OPTIONS = ['newest', 'oldest', 'title'] as const

// How each sort option maps to JSONPlaceholder's json-server parameters
export const POST_SORT_PARAMS = {
  newest: { _sort: 'id', _order: 'desc' },
  oldest: { _sort: 'id', _order: 'asc' },
  title: { _sort: 'title', _order: 'asc' },
} as const

// Values left out of the URL: /posts instead of /posts?page=1&q=&sort=newest
export const POSTS_SEARCH_DEFAULTS = {
  page: 1,
  q: '',
  sort: 'newest',
} as const

// Wait this long after the last keystroke before writing the search to the URL
export const SEARCH_DEBOUNCE_MS = 300
```

`.default()` fills in a missing param and `.catch()` repairs a broken one, so `/posts?sort=banana` simply shows the newest posts. Each `PostSort` maps to JSONPlaceholder’s json-server parameters in `posts.queries.ts`:

```ts
// src/features/posts/posts.queries.ts (changes)
searchParams: {
  _page: filters.page,
  _limit: POSTS_PAGE_SIZE,
  ...POST_SORT_PARAMS[filters.sort],
  // json-server's full-text search; left out when empty
  ...(filters.q && { q: filters.q }),
},
```

The route wires it up. Two details matter:

```tsx
// src/routes/posts.tsx (changes)
import { createFileRoute, stripSearchParams } from '@tanstack/react-router'
import { POSTS_SEARCH_DEFAULTS } from '@/features/posts/posts.constants'
import { postsSearchSchema } from '@/features/posts/posts.schemas'

export const Route = createFileRoute('/posts')({
  validateSearch: postsSearchSchema,
  // Keep default values out of the URL
  search: { middlewares: [stripSearchParams(POSTS_SEARCH_DEFAULTS)] },
  // Only what the query depends on: toggling `expanded` doesn't re-run the loader
  loaderDeps: ({ search: { page, q, sort } }) => ({ page, q, sort }),
  // … loader, pendingComponent and errorComponent as before
})
```

- `stripSearchParams` keeps URLs clean: the default view is plain `/posts`, not `/posts?page=1&q=&sort=newest`.
- `loaderDeps` lists only what the data depends on. Opening a post’s body changes the URL but must not refetch the list, so `expanded` stays out, and out of `PostListFilters` too:

```ts
// src/features/posts/posts.types.ts
import type { z } from 'zod'
import type { UpdatePostRequestDto } from '@/api/dtos/posts.dto'
import type { POST_SORT_OPTIONS } from './posts.constants'
import type { postsSearchSchema } from './posts.schemas'

export type PostSort = (typeof POST_SORT_OPTIONS)[number]

export type PostsSearch = z.infer<typeof postsSearchSchema>

// What the list query depends on. `expanded` is left out on purpose:
// opening a post must not refetch the list
export type PostListFilters = Pick<PostsSearch, 'page' | 'q' | 'sort'>

export type UpdatePostVariables = UpdatePostRequestDto & { id: number }
```

### A global search param

Density (comfortable or compact) is a choice that applies to the whole app, so it belongs to the root route. `retainSearchParams` carries it across every navigation, so the nav links don’t have to know about it:

```tsx
// src/routes/__root.tsx
import type { QueryClient } from '@tanstack/react-query'
import {
  createRootRouteWithContext,
  retainSearchParams,
  stripSearchParams,
} from '@tanstack/react-router'
import { RootLayout } from '@/components/layout/root-layout'
import { ROOT_SEARCH_DEFAULTS } from '@/components/layout/root-layout/RootLayout.constants'
import { rootSearchSchema } from '@/components/layout/root-layout/RootLayout.schemas'

interface RouterContext {
  queryClient: QueryClient
}

export const Route = createRootRouteWithContext<RouterContext>()({
  validateSearch: rootSearchSchema,
  search: {
    middlewares: [
      // Every link keeps the density the user picked…
      retainSearchParams(['density']),
      // …unless it's the default, which stays out of the URL
      stripSearchParams(ROOT_SEARCH_DEFAULTS),
    ],
  },
  component: RootLayout,
})
```

```ts
// src/components/layout/root-layout/RootLayout.schemas.ts
import { z } from 'zod'
import { DENSITY_OPTIONS, ROOT_SEARCH_DEFAULTS } from './RootLayout.constants'

// App-wide UI choices: valid on every route, kept in the URL
export const rootSearchSchema = z.object({
  density: z
    .enum(DENSITY_OPTIONS)
    .default(ROOT_SEARCH_DEFAULTS.density)
    .catch(ROOT_SEARCH_DEFAULTS.density),
})
```

`DENSITY_OPTIONS` and `ROOT_SEARCH_DEFAULTS` join `NAV_LINKS` in `RootLayout.constants.ts`. Any component reads the value through one small hook, and the switch writes it:

```ts
// src/hooks/useDensity.ts
import { getRouteApi } from '@tanstack/react-router'

const rootRoute = getRouteApi('__root__')

export function useDensity() {
  return rootRoute.useSearch({ select: (search) => search.density })
}
```

```ts
// src/components/density-switch/useDensitySwitch.ts
import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { useDensity } from '@/hooks/useDensity'

export function useDensitySwitch() {
  const { t } = useTranslation('layout')
  const navigate = useNavigate()
  const density = useDensity()
  const isCompact = density === 'compact'

  // Same page, one search param changed; replace, so Back skips UI toggles
  const toggle = () =>
    void navigate({
      to: '.',
      search: (prev) => ({
        ...prev,
        density: isCompact ? 'comfortable' : 'compact',
      }),
      replace: true,
    })

  return { isCompact, toggle, label: t('densitySwitch.compact') }
}
```

`replace: true` matters for toggles: Back should leave the page, not undo every click on a view switch.

### Toggles in the URL

Opening a post’s body is a UI toggle, so it is `?expanded=2`, not `useState`. A reload keeps the post open, and a link can point straight at it. The list item reads it with a selector, so each item re-renders only when its own answer changes:

```ts
// src/features/posts/components/post-list-item/usePostListItem.ts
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
```

## `useState`: temporary state in one component

With the URL holding every choice, `useState` is left with state that is genuinely temporary. The search box is the clearest case: the URL holds the search, but writing it on every keystroke would refetch on every keystroke and fill the history. So the toolbar hook keeps the text being typed in `useState` and writes it to the URL after a pause:

```ts
// src/features/posts/components/posts-toolbar/usePostsToolbar.ts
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
```

Two React patterns meet here:

- **Adjusting state when a value changes** happens during render, not in an effect. When the URL’s `q` changes from outside (Back, a link), the draft adopts it on the same render. The React docs describe exactly this pattern in “You Might Not Need an Effect”.
- **The debounce is an effect**, because it synchronizes with something outside React: the URL. That is what effects are for.

The sort `<select>` writes to the URL straight away: one click is one choice, so there is nothing to debounce.

## `useReducer`: one component, several related actions

Selecting posts for a bulk delete has three actions: toggle one, select all on the page, clear. With `useState` each would be a separate setter call spread across handlers. A reducer puts every transition in one pure function, named after what happened rather than what to set:

```ts
// src/features/posts/components/post-selection-provider/postSelection.types.ts
export type PostSelectionState = readonly number[]

export type PostSelectionAction =
  | { type: 'toggled'; id: number }
  | { type: 'allSelected'; ids: readonly number[] }
  | { type: 'cleared' }
```

```ts
// src/features/posts/components/post-selection-provider/postSelection.reducer.ts
import type {
  PostSelectionAction,
  PostSelectionState,
} from './postSelection.types'

// A plain function: every way the selection can change, in one place, and
// testable without React. Actions describe what happened, not what to set
export function postSelectionReducer(
  state: PostSelectionState,
  action: PostSelectionAction,
): PostSelectionState {
  switch (action.type) {
    case 'toggled':
      return state.includes(action.id)
        ? state.filter((id) => id !== action.id)
        : [...state, action.id]
    case 'allSelected':
      return [...action.ids]
    case 'cleared':
      return []
  }
}
```

The reducer lives in its own `postSelection.reducer.ts` file, beside the types. It imports nothing from React, so its test is three plain function calls:

```ts
// src/features/posts/components/post-selection-provider/postSelection.reducer.test.ts
import { describe, expect, it } from 'vitest'
import { postSelectionReducer } from './postSelection.reducer'

describe('postSelectionReducer', () => {
  it('toggles a post in and out of the selection', () => {
    const selected = postSelectionReducer([], { type: 'toggled', id: 1 })
    expect(selected).toEqual([1])

    expect(postSelectionReducer(selected, { type: 'toggled', id: 1 })).toEqual(
      [],
    )
  })

  it('selects all given posts, replacing the selection', () => {
    expect(
      postSelectionReducer([3], { type: 'allSelected', ids: [1, 2] }),
    ).toEqual([1, 2])
  })

  it('clears the selection', () => {
    expect(postSelectionReducer([1, 2], { type: 'cleared' })).toEqual([])
  })
})
```

Why isn’t the selection in the URL? It isn’t a choice about what to see. It’s a temporary working set for one action, and it should reset when the list changes or you leave the page. A link that preselects posts for deletion would be a surprise, not a feature.

## Context: state shared by a subtree

The selection bar needs the whole selection, and every list item needs to know whether it is selected and to toggle itself. Passing `selectedIds` and `dispatch` through `PostsPage` into every `PostListItem` is prop drilling. The React docs’ answer is a reducer plus context, and with our conventions it is a handful of small files:

```text
features/posts/
├─ components/post-selection-provider/
│  ├─ PostSelectionProvider.tsx       # renders the two providers
│  ├─ usePostSelectionProvider.ts     # owns the reducer
│  ├─ postSelection.context.ts        # createContext, twice
│  ├─ postSelection.reducer.ts
│  ├─ postSelection.types.ts
│  └─ index.ts                        # export { PostSelectionProvider }
└─ hooks/
   ├─ usePostSelection.ts             # read the selection
   └─ usePostSelectionDispatch.ts     # change it
```

```ts
// src/features/posts/components/post-selection-provider/postSelection.context.ts
import { createContext, type ActionDispatch } from 'react'
import type {
  PostSelectionAction,
  PostSelectionState,
} from './postSelection.types'

// Two contexts: a component that only dispatches (a "Clear" button) doesn't
// re-render when the selection changes. `null` means "no provider above"
export const PostSelectionStateContext =
  createContext<PostSelectionState | null>(null)

export const PostSelectionDispatchContext = createContext<ActionDispatch<
  [PostSelectionAction]
> | null>(null)
```

State and dispatch get separate contexts. `dispatch` never changes, so a component that only clears or toggles doesn’t re-render when the selection does.

The provider is a component, so it follows the component + hook pattern like every other one:

```ts
// src/features/posts/components/post-selection-provider/usePostSelectionProvider.ts
import { useReducer } from 'react'
import { postSelectionReducer } from './postSelection.reducer'

export function usePostSelectionProvider() {
  const [selectedIds, dispatch] = useReducer(postSelectionReducer, [])

  return { selectedIds, dispatch }
}
```

```tsx
// src/features/posts/components/post-selection-provider/PostSelectionProvider.tsx
import type { ReactNode } from 'react'
import {
  PostSelectionDispatchContext,
  PostSelectionStateContext,
} from './postSelection.context'
import { usePostSelectionProvider } from './usePostSelectionProvider'

export function PostSelectionProvider({ children }: { children: ReactNode }) {
  const { selectedIds, dispatch } = usePostSelectionProvider()

  return (
    <PostSelectionStateContext value={selectedIds}>
      <PostSelectionDispatchContext value={dispatch}>
        {children}
      </PostSelectionDispatchContext>
    </PostSelectionStateContext>
  )
}
```

React 19 renders a context directly as its provider, and `use(Context)` reads it. The consumer hooks live in the feature’s `hooks/` folder, because components across the feature use them. Each one throws outside the provider, so a missing provider fails loudly instead of quietly returning an empty selection:

```ts
// src/features/posts/hooks/usePostSelection.ts
import { use } from 'react'
import { PostSelectionStateContext } from '@/features/posts/components/post-selection-provider/postSelection.context'

// Fails loudly instead of returning a silent default outside the provider
export function usePostSelection() {
  const selectedIds = use(PostSelectionStateContext)
  if (selectedIds === null) {
    throw new Error(
      'usePostSelection must be used inside PostSelectionProvider',
    )
  }

  return selectedIds
}
```

`usePostSelectionDispatch.ts` is the same shape for the dispatch context. The page puts the provider around the part of the tree that shares the selection, and gives it a `key`:

```tsx
// src/features/posts/components/posts-page/PostsPage.tsx
import { Link } from '@tanstack/react-router'
import { PostListItem } from '@/features/posts/components/post-list-item'
import { PostSelectionBar } from '@/features/posts/components/post-selection-bar'
import { PostSelectionProvider } from '@/features/posts/components/post-selection-provider'
import { PostsToolbar } from '@/features/posts/components/posts-toolbar'
import { usePostsPage } from './usePostsPage'

export function PostsPage() {
  const {
    posts,
    selectionKey,
    visibleIds,
    nextPage,
    countLabel,
    emptyLabel,
    nextPageLabel,
  } = usePostsPage()

  return (
    <>
      <PostsToolbar />
      <p className="mb-2 text-sm text-gray-600">{countLabel}</p>
      <PostSelectionProvider key={selectionKey}>
        <PostSelectionBar visibleIds={visibleIds} />
        {posts.length === 0 ? (
          <p>{emptyLabel}</p>
        ) : (
          <ul className="space-y-2">
            {posts.map((post) => (
              <PostListItem key={post.id} post={post} />
            ))}
          </ul>
        )}
      </PostSelectionProvider>
      <Link
        to="/posts"
        search={(prev) => ({ ...prev, page: nextPage })}
        className="underline"
      >
        {nextPageLabel}
      </Link>
    </>
  )
}
```

`usePostsPage` returns `selectionKey: JSON.stringify(filters)`. When the page, search or sort changes, the key changes, React remounts the provider, and the reducer starts empty again. A selection of posts that are no longer on screen would be a trap, and a key resets it without a single effect.

The selection bar composes the context with a mutation hook. Deleting is server state, so it goes through a factory as in Part 2. JSONPlaceholder has no bulk endpoint, so `postMutations.deleteMany()` sends the deletes together and refreshes the list once, instead of once per post:

```ts
// src/features/posts/posts.mutations.ts (addition)
// JSONPlaceholder has no bulk endpoint: send the deletes together, then
// refresh the lists once instead of once per post
deleteMany: () =>
  mutationOptions({
    mutationKey: ['posts', 'deleteMany'],
    mutationFn: async (ids: readonly number[]) => {
      await Promise.all(
        ids.map((id) => api.delete(API_ROUTES.posts.detail(id))),
      )
      return ids
    },
    onSuccess: (ids, _vars, _ctx, { client }) => {
      for (const id of ids) {
        client.removeQueries({ queryKey: postQueries.detail(id).queryKey })
      }
      return client.invalidateQueries({ queryKey: postQueries.lists() })
    },
  }),
```

The thin hook calls `mutate`, as Part 2’s rule says, and lets its caller react to success:

```ts
// src/features/posts/components/post-selection-bar/hooks/useDeletePosts.ts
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
```

```ts
// src/features/posts/components/post-selection-bar/usePostSelectionBar.ts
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

  // Clear only after a successful delete: if it fails, the posts stay
  // selected so the user can try again
  const handleDelete = () =>
    deletePosts(selectedIds, {
      onDeleted: () => dispatch({ type: 'cleared' }),
    })

  return {
    hasSelection: selectedIds.length > 0,
    isPending,
    selectAll: () => dispatch({ type: 'allSelected', ids: visibleIds }),
    clear: () => dispatch({ type: 'cleared' }),
    handleDelete,
    labels: {
      count: t('selection.count', { count: selectedIds.length }),
      selectAll: t('selection.selectAll'),
      clear: t('selection.clear'),
      delete: t('selection.deleteSelected'),
    },
  }
}
```

A test checks both sides of the consumer hook, inside and outside the provider:

```tsx
// src/features/posts/hooks/usePostSelection.test.tsx
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PostSelectionProvider } from '@/features/posts/components/post-selection-provider'
import { usePostSelection } from './usePostSelection'
import { usePostSelectionDispatch } from './usePostSelectionDispatch'

describe('usePostSelection', () => {
  it('reads and changes the selection inside the provider', () => {
    const { result } = renderHook(
      () => ({
        selectedIds: usePostSelection(),
        dispatch: usePostSelectionDispatch(),
      }),
      { wrapper: PostSelectionProvider },
    )

    act(() => result.current.dispatch({ type: 'toggled', id: 7 }))

    expect(result.current.selectedIds).toEqual([7])
  })

  it('throws outside the provider', () => {
    expect(() => renderHook(() => usePostSelection())).toThrow(
      'usePostSelection must be used inside PostSelectionProvider',
    )
  })
})
```

Context is not a state manager. It passes a value down a tree. When that value changes, every consumer re-renders, which is fine for a page-sized subtree and wrong for app-wide state that changes often. That is where the last row of the table comes in.

## Zustand: the niche case

After the URL, `useState`, reducers and context, very little is left. The example has one case: **toasts**. “Post saved” is pushed by `useUpdatePost` after a save and “2 posts deleted” by `useDeletePosts`, while the toasts render in the root layout. They have no shared parent worth a context, they aren’t a user choice, and nobody wants them in a link. That is a fit for a small store.

Use Zustand only when **all** of these hold:

- It isn’t server data (TanStack Query) and it isn’t a form (TanStack Form).
- It isn’t something the user chose. Otherwise it belongs in the URL.
- More than one distant part of the app reads or writes it, so a context would wrap the whole app.
- It may be written from outside React’s tree, such as a mutation callback or a WebSocket handler. Zustand’s `getState()` works anywhere.

```bash
npm install zustand
```

```ts
// src/stores/toast.store.ts
import { create } from 'zustand'

// How long a toast stays on screen
const TOAST_DURATION_MS = 4000

interface Toast {
  id: number
  message: string
}

interface ToastStore {
  toasts: Toast[]
  // Actions sit in their own object: they never change, so a component that
  // only shows toasts never re-renders because of them
  actions: {
    show: (message: string) => void
    dismiss: (id: number) => void
  }
}

let nextId = 1

// Not a user choice and not worth a link, so not URL state; pushed from code
// (a mutation hook) that shares no React parent with where toasts render
export const useToastStore = create<ToastStore>()((set, get) => ({
  toasts: [],
  actions: {
    show: (message) => {
      const id = nextId++
      set((state) => ({ toasts: [...state.toasts, { id, message }] }))
      setTimeout(() => get().actions.dismiss(id), TOAST_DURATION_MS)
    },
    dismiss: (id) =>
      set((state) => ({
        toasts: state.toasts.filter((toast) => toast.id !== id),
      })),
  },
}))
```

The store follows TkDodo’s “Working with Zustand”: actions live in their own `actions` object and are modelled as events (`show`, `dismiss`), and consumers only get custom hooks with atomic selectors. TkDodo keeps the store unexported; here a lint rule (below) gives the same guarantee, and the hooks live in `hooks/` like every other hook:

```ts
// src/hooks/useToasts.ts
import { useToastStore } from '@/stores/toast.store'

// One selector per hook: components re-render only when this slice changes
export function useToasts() {
  return useToastStore((state) => state.toasts)
}
```

```ts
// src/hooks/useToastActions.ts
import { useToastStore } from '@/stores/toast.store'

export function useToastActions() {
  return useToastStore((state) => state.actions)
}
```

Because the actions object never changes, `useToastActions()` never causes a re-render. The mutation hook shows a toast as one of its UI side effects, exactly where Part 2 put the redirect:

```ts
// src/features/posts/components/edit-post-form/hooks/useUpdatePost.ts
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
```

The `Toaster` component (with its `useToaster` hook) renders the queue inside `role="status"` with `aria-live="polite"`, so screen readers announce each message. There is no `persist` middleware: toasts are meant to disappear.

## Enforcing the boundaries

Three new suffixes join the naming rule from Part 2: `.reducer.ts`, `.context.ts` and `.store.ts`.

```js
// eslint.config.js, in the check-file block (changes)
'src/**/*.@(constants|schemas|types|queries|mutations|dto|reducer|context|store).ts':
  '[a-zA-Z]*([a-zA-Z0-9])',
'src/**/!(*.constants|*.schemas|*.types|*.queries|*.mutations|*.dto|*.reducer|*.context|*.store).ts':
  'CAMEL_CASE',
```

The import rules grow to five restrictions. In flat config, the last block that matches a file decides a rule’s options, so instead of piling blocks on top of each other, each kind of file gets one block with its complete list:

```js
// eslint.config.js (changes)
const REACT_QUERY_HOOKS = {
  name: '@tanstack/react-query',
  importNames: [
    'useQuery',
    'useSuspenseQuery',
    'useMutation',
    'queryOptions',
    'mutationOptions',
  ],
  message:
    'Use a *.queries.ts / *.mutations.ts factory through a hook in hooks/.',
}
const ZUSTAND = {
  name: 'zustand',
  message: 'Zustand belongs in *.store.ts files only.',
}
const CREATE_CONTEXT = {
  name: 'react',
  importNames: ['createContext'],
  message: 'Create contexts in *.context.ts files.',
}
const I18N_INSTANCE = {
  name: '@/i18n/i18n',
  message:
    'Take `t` as a parameter and build the schema in a use<Component>Schema hook.',
}
const STORE_FILES = {
  group: ['**/*.store'],
  message: 'Read a store through its hooks in hooks/.',
}

function restrictImports(files, { paths = [], patterns = [] }, ignores = []) {
  return {
    files,
    ignores,
    rules: { 'no-restricted-imports': ['error', { paths, patterns }] },
  }
}

// Inside defineConfig([...]), after the naming and test blocks:
// Components and everything else: no data hooks, no Zustand, no contexts,
// no stores
restrictImports(
  ['src/**/*.{ts,tsx}'],
  {
    paths: [REACT_QUERY_HOOKS, ZUSTAND, CREATE_CONTEXT],
    patterns: [STORE_FILES],
  },
  ['src/main.tsx', 'src/**/*.test.{ts,tsx}', 'src/test/**'],
),
// Hooks are where data, stores and contexts meet the UI
restrictImports(['src/**/hooks/**'], { paths: [ZUSTAND, CREATE_CONTEXT] }),
restrictImports(
  ['src/**/*.queries.ts', 'src/**/*.mutations.ts', 'src/routes/**'],
  { paths: [ZUSTAND, CREATE_CONTEXT], patterns: [STORE_FILES] },
),
restrictImports(['src/**/*.store.ts'], {
  paths: [REACT_QUERY_HOOKS, CREATE_CONTEXT],
}),
restrictImports(['src/**/*.context.ts'], {
  paths: [REACT_QUERY_HOOKS, ZUSTAND],
  patterns: [STORE_FILES],
}),
restrictImports(['src/**/*.schemas.ts'], {
  paths: [REACT_QUERY_HOOKS, ZUSTAND, CREATE_CONTEXT, I18N_INSTANCE],
  patterns: [STORE_FILES],
}),
```

Now `npm run lint` fails when:

- a component imports `zustand`, `createContext` or a `*.store` file,
- a hook creates a context,
- a store uses TanStack Query hooks,
- a schema reaches for the global i18n instance (Part 4).

Each rule was checked against a file that breaks it.

## Testing state

Reducers are plain functions (above). Context hooks get a provider as the `wrapper` (above). Two kinds of tests are new.

**Stores reset between tests.** A Zustand store is a module-level singleton, so state leaks from one test to the next. The Zustand testing guide’s fix is a mock that records every store’s initial state and resets them all after each test. It lives at `__mocks__/zustand.ts` in the project root (add `"__mocks__"` to `include` in `tsconfig.app.json` so it is type-checked and linted), and the setup file turns it on:

```ts
// src/test/setup.ts (changes)
// Use __mocks__/zustand.ts: every store resets after each test
vi.mock('zustand')
```

The mock is copied from the guide (the Vitest variant). With it in place, a store test can use fake timers for the auto-dismiss and trust that the next test starts empty:

```ts
// src/stores/toast.store.test.ts
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useToastActions } from '@/hooks/useToastActions'
import { useToasts } from '@/hooks/useToasts'

describe('toast store', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('shows a toast and dismisses it after a few seconds', () => {
    const { result } = renderHook(() => ({
      toasts: useToasts(),
      actions: useToastActions(),
    }))

    act(() => result.current.actions.show('Post saved'))
    expect(result.current.toasts).toMatchObject([{ message: 'Post saved' }])

    act(() => {
      vi.advanceTimersByTime(4000)
    })
    expect(result.current.toasts).toEqual([])
  })

  it('starts every test with an empty store', () => {
    const { result } = renderHook(() => useToasts())

    expect(result.current).toEqual([])
  })
})
```

**URL state is tested through the real router.** A small helper renders the real route tree at a given URL:

```tsx
// src/test/renderRoute.tsx
import { QueryClientProvider } from '@tanstack/react-query'
import {
  RouterProvider,
  createMemoryHistory,
  createRouter,
} from '@tanstack/react-router'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { routeTree } from '@/routeTree.gen'
import { createTestQueryClient } from './renderWithProviders'

// The real route tree at a given URL: search params, loaders and all
export function renderRoute(url: string) {
  const queryClient = createTestQueryClient()
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: [url] }),
  })

  return {
    user: userEvent.setup(),
    router,
    ...render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  }
}
```

The MSW handler for the list learns to search and sort like json-server, so the tests exercise the same parameters the app sends:

```ts
// src/test/handlers/posts.handlers.ts (changes)
// Mimics json-server: `q` searches, `_sort` and `_order` sort
http.get(apiUrl(API_ROUTES.posts.list()), ({ request }) => {
  const params = new URL(request.url).searchParams
  const q = params.get('q')?.toLowerCase() ?? ''
  const key = (params.get('_sort') ?? 'id') as 'id' | 'title'
  const direction = params.get('_order') === 'desc' ? -1 : 1
  const posts = POSTS.filter((post) =>
    `${post.title} ${post.body}`.toLowerCase().includes(q),
  ).toSorted((a, b) => (a[key] > b[key] ? 1 : -1) * direction)
  return HttpResponse.json(posts)
}),
http.delete(apiUrl('posts/:id'), () => HttpResponse.json({})),
```

```tsx
// src/features/posts/components/posts-page/PostsPage.test.tsx
import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '@/test/renderRoute'

describe('PostsPage', () => {
  it('filters the list by the search in the URL', async () => {
    renderRoute('/posts?q=second')

    expect(await screen.findByText('Second post')).toBeInTheDocument()
    expect(screen.queryByText('First post')).not.toBeInTheDocument()
  })

  it('writes the search to the URL after the user stops typing', async () => {
    const { user, router } = renderRoute('/posts')

    await user.type(await screen.findByLabelText('Search posts'), 'first')

    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({ q: 'first' }),
    )
    expect(await screen.findByText('First post')).toBeInTheDocument()
    expect(screen.queryByText('Second post')).not.toBeInTheDocument()
  })

  it('keeps an opened post in the URL', async () => {
    const { user, router } = renderRoute('/posts')

    // Newest first: post 2 leads the list
    const [newest] = await screen.findAllByRole('listitem')
    await user.click(within(newest).getByRole('button', { name: 'Show post' }))

    expect(await within(newest).findByText('World')).toBeInTheDocument()
    expect(router.state.location.search).toMatchObject({ expanded: 2 })
  })

  it('deletes the selected posts and shows a toast', async () => {
    const { user } = renderRoute('/posts')

    await user.click(
      await screen.findByRole('button', { name: 'Select all on this page' }),
    )
    expect(screen.getByText('2 posts selected')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Delete selected' }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      '2 posts deleted',
    )
    expect(screen.getByText('0 posts selected')).toBeInTheDocument()
  })
})
```

These four tests cover every row of the table: a URL that filters, a draft that becomes a URL, a toggle in the URL, and a reducer + context selection that ends in a mutation and a toast.

## Translations

Every new text goes through i18next with keys that follow the Part 4 rules: `toolbar.sortOptions.newest`, `selection.count`, `toasts.postsDeleted`, `densitySwitch.compact`. Polish gets four plural forms for `selection.count` and `toasts.postsDeleted`. The sort labels are written as three explicit `t()` calls in a `Record<PostSort, string>` rather than a template-literal key: TypeScript then checks that every option has a label, and the extractor sees every key.

## Wrap-up

The new and changed files:

```text
__mocks__/zustand.ts                      # resets stores between tests
src/
├─ components/
│  ├─ density-switch/                     # DensitySwitch, useDensitySwitch, index
│  ├─ toaster/                            # Toaster, useToaster, index
│  └─ layout/root-layout/
│     ├─ RootLayout.constants.ts          # + DENSITY_OPTIONS, ROOT_SEARCH_DEFAULTS
│     └─ RootLayout.schemas.ts            # rootSearchSchema
├─ hooks/                                 # app-wide hooks
│  ├─ useDensity.ts
│  ├─ useToastActions.ts
│  └─ useToasts.ts
├─ stores/
│  ├─ toast.store.ts                      # the one Zustand store
│  └─ toast.store.test.ts
├─ features/posts/
│  ├─ components/
│  │  ├─ post-list-item/                  # URL toggle + context consumer
│  │  ├─ post-selection-bar/              # context + hooks/useDeletePosts.ts
│  │  ├─ post-selection-provider/         # reducer + context
│  │  ├─ posts-toolbar/                   # useState draft + URL
│  │  └─ posts-page/PostsPage.test.tsx
│  ├─ hooks/
│  │  ├─ usePostSelection.ts
│  │  └─ usePostSelectionDispatch.ts
│  ├─ posts.constants.ts                  # + sort options, URL defaults, debounce
│  ├─ posts.schemas.ts                    # postsSearchSchema
│  └─ posts.types.ts                      # + PostSort, PostsSearch
├─ routes/__root.tsx                      # density, retained across links
├─ routes/posts.tsx                       # q, sort, expanded
└─ test/renderRoute.tsx                   # real router at a URL
```

The rules this part adds:

- Go down the table: server data, form, URL, `useState`, `useReducer`, context, and Zustand last.
- If the user chose it, it goes in the URL. Defaults are stripped, global params are retained, toggles use `replace`.
- `useState` and `useReducer` live in the component hook. Reducers live in `*.reducer.ts` and are pure.
- Contexts live in `*.context.ts`, split into state and dispatch, read through hooks that throw outside the provider. A `key` resets them.
- A Zustand store lives in `*.store.ts`, is read only through hooks in `hooks/`, groups its actions, and is reset between tests.

## Sources

- React: [Choosing the State Structure](https://react.dev/learn/choosing-the-state-structure), [Extracting State Logic into a Reducer](https://react.dev/learn/extracting-state-logic-into-a-reducer), [Scaling Up with Reducer and Context](https://react.dev/learn/scaling-up-with-reducer-and-context), [You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect) (adjusting state when a prop changes), [use](https://react.dev/reference/react/use)
- TanStack Router: [Search params guide](https://tanstack.com/router/latest/docs/guide/search-params), [retainSearchParams](https://tanstack.com/router/latest/docs/api/router/retainSearchParamsFunction), [stripSearchParams](https://tanstack.com/router/latest/docs/api/router/stripSearchParamsFunction)
- Zustand: [Documentation](https://zustand.docs.pmnd.rs/), [Testing guide](https://zustand.docs.pmnd.rs/learn/guides/testing) (the store-reset mock)
- TkDodo: [Working with Zustand](https://tkdodo.eu/blog/working-with-zustand), [React Query as a State Manager](https://tkdodo.eu/blog/react-query-as-a-state-manager)
- JSONPlaceholder: [guide](https://jsonplaceholder.typicode.com/guide/) (the `q`, `_sort` and `_order` parameters come from json-server; the test environment can’t reach the live API, so the MSW handler mimics them)
- TanStack Query: [Mutations guide](https://tanstack.com/query/latest/docs/framework/react/guides/mutations) (callbacks on `mutate` skip unmounted components); TkDodo: [Mastering Mutations in React Query](https://tkdodo.eu/blog/mastering-mutations-in-react-query) (`mutate` by default, toasts and redirects in its callbacks)

*Verified on December 22, 2026 in the example project with Zustand 5.1, TanStack Router 1.171 and React 19.3: `tsc`, ESLint (including deliberate violations of every new rule), `i18next-cli lint`, Prettier, the build, `i18n:check` and 35 tests pass.*
