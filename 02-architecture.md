# Part 2: Architecture of a modern React app

[Part 1: Setup](01-setup.md) left us with a project that builds, routes and lints. This part gives the app a shape that scales: naming conventions and the component + hook pattern first, then an API layer that describes the server, a data layer of query and mutation factories, and forms with Zod. The example talks to [JSONPlaceholder](https://jsonplaceholder.typicode.com/). [Part 3: Testing](03-testing.md) tests everything we build here.

## Naming conventions and component structure

Pick naming rules on day one and let the linter enforce them; renaming files later is noisy in every diff. Our recommendation follows one principle: **a file is named after what it exports**. Component files are PascalCase, every other file is camelCase, and kebab-case is only for multi-word folders.

| What | Convention | Example | Why |
| --- | --- | --- | --- |
| Folders | kebab-case (the only place it is used) | `features/user-settings/` | Safe on case-insensitive file systems (macOS, Windows), reads well in URLs and imports |
| Component folders | kebab-case, one folder per component | `components/edit-post-form/` | Same folder rule everywhere; the folder holds everything the component owns |
| Component files | PascalCase | `EditPostForm.tsx` | React requires component names to start with a capital letter; the file matches the export |
| Custom hook files | camelCase, starting with `use`, in `hooks/` | `hooks/usePosts.ts`, `hooks/useUpdatePost.ts` | React requires hook names to start with `use`; the file matches the export |
| Component support files | `<Component>.<kind>.ts` | `EditPostForm.schemas.ts`, `EditPostForm.types.ts` | The prefix says who owns the file, the suffix says what’s inside; they sort next to the component |
| Feature support files | `<feature>.<kind>.ts` | `posts.types.ts`, `posts.queries.ts`, `posts.mutations.ts` | Same suffixes, for code shared by several components of one feature |
| Component entry point | `index.ts` | `export { EditPostForm } from './EditPostForm'` | One import path per component; everything else stays private |
| Utility files | camelCase, one function per file, in `utilities/` | `utilities/capitalize.ts`, `utilities/formatDate.ts` | Same as hooks: the file matches the function it exports |
| Constant values | CONSTANT\_CASE, in `<Component or feature>.constants.ts` | `NAV_LINKS` in `RootLayout.constants.ts`, `POSTS_PAGE_SIZE` in `posts.constants.ts` | Values that never change at runtime stand out from ordinary variables at every call site |
| Tests | Named after the file they test, next to it | `usePosts.test.ts`, `EditPostForm.test.tsx` | The test sorts next to its subject (Part 3) |
| Other modules (API, config) | camelCase | `client.ts`, `routes.ts` | Kebab-case is for folders only; a file is camelCase unless it holds a component |
| Routes | TanStack Router’s conventions | `__root.tsx`, `posts.$postId.tsx` | The file name *is* the URL; the router plugin defines the syntax |
| shadcn/ui components | As generated (kebab-case) | `components/ui/dropdown-menu.tsx` | The CLI writes and updates these files; renaming them breaks `shadcn add` |

The suffixes have fixed meanings:

- `.constants.ts`: values that never change at runtime, exported in CONSTANT\_CASE, such as `NAV_LINKS` or `POSTS_PAGE_SIZE`.
- `.schemas.ts`: Zod schemas for the UI, such as form validation and URL search params.
- `.types.ts`: TypeScript types that are not part of the API contract: props, inferred form values, filters, mutation variables.
- `.dto.ts`: the API contract. Request and response DTOs as Zod schemas, plus their `z.infer` types. One file per API resource, in `src/api/dtos/`.
- `.queries.ts`: `queryOptions` factories, everything the feature reads. Plain objects, so route loaders can use them outside React.
- `.mutations.ts`: `mutationOptions` factories, everything the feature writes, including the cache updates that follow.

`.queries.ts` and `.mutations.ts` are siblings: open a feature folder and those two files list everything it does with the API. Components never use them directly. Thin hooks in `hooks/` wrap them (`usePosts`, `useUpdatePost`) and add UI side effects such as redirects or toasts. Cache updates belong in the factory, UI side effects in the hook.

A component creates only the files it needs. DTOs are the exception to the folder rules: they always live in `src/api/dtos/`, because they describe the server rather than any one component or feature.

`utilities/` does for plain functions what `hooks/` does for hooks. Each file holds one function and is named after it, so `utilities/capitalize.ts` exports `capitalize`. Utilities move up with the same promotion rule as hooks: `features/posts/utilities/` once two components share one, `src/utilities/` once two features do. The one exception is shadcn’s `src/lib/utils.ts`. The CLI generates it and every shadcn component imports `cn()` from it, so it keeps its name.

**CONSTANT\_CASE is for data, camelCase is for behavior.** Fixed values and lookup tables are constants: `NAV_LINKS`, `POSTS_PAGE_SIZE` and `API_ROUTES`. `API_ROUTES` holds functions, but they only build strings, so it still counts as data. The query and mutation factories are different. `postQueries` and `postMutations` create fetchers and hold cache logic, so they are closer to services than to constants and stay camelCase, as in TkDodo’s posts and the TanStack docs. The rule is easy to check: anything exported from a `*.constants.ts` file or `src/api/routes.ts` is CONSTANT\_CASE, and the lint block below enforces it.

Why not PascalCase for hooks too? Hooks are functions, not components, and `UseUpdatePost.ts` would no longer match the `useUpdatePost` it exports. camelCase keeps “file name = export name” true everywhere, which also makes files easy to find with your editor’s quick-open.

One caveat with kebab-case folders and PascalCase files: Git on macOS and Windows ignores case-only renames by default. To rename `postList.tsx` to `PostList.tsx`, use `git mv`, or enforce the rules from the first commit.

### The component + hook pattern

**Rule: every component gets its own hook. No exceptions.** The component calls exactly one hook, `use` + its own name, and renders what it returns. Anything that *decides* goes in the hook: data fetching, mutations, form state, URL state, event handlers, derived values, even static data such as nav links. Anything that *shows* stays in the component: JSX, class names, conditional rendering. The component hook composes other custom hooks; it is the only place the component’s logic is wired together.

Each component gets a folder with the same four kinds of files:

```
features/posts/
├─ components/
│  ├─ edit-post-form/
│  │  ├─ EditPostForm.tsx            # renders: calls useEditPostForm, returns JSX
│  │  ├─ useEditPostForm.ts          # decides: composes the hooks below
│  │  ├─ EditPostForm.schemas.ts     # form schema
│  │  ├─ EditPostForm.types.ts       # props, form values
│  │  ├─ index.ts                    # export { EditPostForm } from './EditPostForm'
│  │  └─ hooks/
│  │     └─ useUpdatePost.ts         # useMutation(postMutations.update()) + redirect
│  └─ posts-page/
│     ├─ PostsPage.tsx
│     ├─ usePostsPage.ts
│     ├─ index.ts
│     ├─ hooks/
│     │  └─ usePosts.ts              # useSuspenseQuery(postQueries.list())
│     └─ utilities/
│        └─ capitalize.ts            # one plain function, named after it
├─ posts.constants.ts                # POSTS_PAGE_SIZE
├─ posts.queries.ts                  # what the feature reads
├─ posts.mutations.ts                # what the feature writes
└─ posts.types.ts                    # non-API types
```

`hooks/` holds every custom hook the component hook calls: query hooks like `usePosts`, mutation hooks like `useUpdatePost`, and general ones such as `useDebouncedValue`. Everything follows one promotion rule: code lives at the lowest level that every caller can reach. When a second component needs a hook, utility, constant, schema or type, move it up to the feature (`features/posts/hooks/`, `posts.types.ts`), and when another feature needs it, to `src/`. Query and mutation factories usually start at feature level, because route loaders and several components share them.

What you get:

- **Readable components.** A component file reads like markup, so layout changes never touch logic and vice versa.
- **Testable logic.** A hook can be tested with `renderHook` from Testing Library, with no DOM to query.
- **Cheap swaps.** Changing the API client, the form library or the data source touches the hook; the component’s props and markup stay put.

Three details keep the pattern honest:

1. **The hook never returns JSX.** It returns data and functions. JSX belongs to the component.
2. **The component imports one hook: its own.** If `EditPostForm.tsx` needs `useUpdatePost`, it gets it through `useEditPostForm`, never directly.
3. **No manual memoization.** React Compiler memoizes the hook’s return values, so skip `useMemo` and `useCallback`.

The rule covers pure layout components too. `RootLayout` gets `useRootLayout`, which returns the nav links; `HomePage` gets `useHomePage`. These hooks are tiny today, but the component never changes shape when it grows: the first `useState` or query has an obvious home, and every component in the codebase reads the same way.

**Each `index.ts` has exactly one export: the main component.** It never exports the component hook, anything from `hooks/`, types or helpers. That single line is a stable import path (`@/features/posts/components/edit-post-form`) and keeps everything else in the folder private. Don’t grow it into a barrel that re-exports a whole feature, and never import a folder’s own `index.ts` from inside that folder. As TkDodo explains in [Please Stop Using Barrel Files](https://tkdodo.eu/blog/please-stop-using-barrel-files), large barrels cause circular imports and make the dev server load every module behind them.

### Enforce it with ESLint

[eslint-plugin-check-file](https://github.com/dukeluo/eslint-plugin-check-file) checks file and folder names. Install it:

```bash
npm i -D eslint-plugin-check-file
```

Add this block to `eslint.config.js`, before `eslintConfigPrettier` (and add `import checkFile from 'eslint-plugin-check-file'` at the top):

```javascript
{
  // Naming conventions. Tool-generated folders keep their own conventions.
  files: ['src/**/*.{ts,tsx}'],
  ignores: ['src/main.tsx', 'src/routes/**', 'src/components/ui/**'],
  plugins: { 'check-file': checkFile },
  rules: {
    'check-file/folder-naming-convention': [
      'error',
      { 'src/**/': 'KEBAB_CASE' },
    ],
    'check-file/filename-naming-convention': [
      'error',
      {
        'src/**/*.tsx': 'PASCAL_CASE',
        // EditPostForm.schemas.ts (component) or posts.queries.ts (feature)
        'src/**/*.@(constants|schemas|types|queries|mutations|dto).ts':
          '[a-zA-Z]*([a-zA-Z0-9])',
        // Everything else is named after its export: useRootLayout.ts, capitalize.ts
        'src/**/!(*.constants|*.schemas|*.types|*.queries|*.mutations|*.dto).ts':
          'CAMEL_CASE',
      },
      { ignoreMiddleExtensions: true },
    ],
  },
},
{
  // Constants hold CONSTANT_CASE values: NAV_LINKS, POSTS_PAGE_SIZE, API_ROUTES
  files: ['src/**/*.constants.ts', 'src/api/routes.ts'],
  rules: {
    '@typescript-eslint/naming-convention': [
      'error',
      {
        selector: 'variable',
        modifiers: ['const', 'global'],
        format: ['UPPER_CASE'],
      },
    ],
  },
},
{
  // Data access goes through *.queries.ts / *.mutations.ts and hooks/
  files: ['src/**/*.{ts,tsx}'],
  ignores: [
    'src/**/*.queries.ts',
    'src/**/*.mutations.ts',
    'src/**/hooks/**',
    'src/main.tsx',
    'src/routes/**',
  ],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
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
          },
        ],
      },
    ],
  },
},
```

The second block is the guard that keeps the data layer in shape. `useQuery`, `useMutation`, `queryOptions` and `mutationOptions` may only be imported in `*.queries.ts`, `*.mutations.ts`, `hooks/` and route files. A component hook that calls `useMutation` directly fails `npm run lint` with a message that points to the right place.

The file patterns don’t overlap, so each file is checked by exactly one rule. Files with one of the suffixes may use either a PascalCase component name or a camelCase feature name before the dot (`EditPostForm.schemas.ts`, `userSettings.queries.ts`). Every other `.ts` file, hooks, utilities and API modules alike, is camelCase, so one rule covers them all. A feature folder named `user-settings/` therefore holds `userSettings.queries.ts`: kebab-case for the folder, camelCase for the file.

The constants block uses typescript-eslint’s `naming-convention` rule on top-level `const` declarations, so `export const navLinks` in a `.constants.ts` file fails `npm run lint`.

`ignoreMiddleExtensions` lets names like `env.d.ts` or `queries.test.ts` pass by checking only the part before the first dot. `main.tsx` is excluded because it is an entry file, not a component. With this in place, `features/UserSettings/`, `editPostForm.tsx` or `use_posts.ts` all fail `npm run lint`.

## The API layer

### An API client in `src/api/client.ts`

Query functions need something to make the HTTP calls. Plain `fetch` works, but it doesn’t throw on a 404 or 500, has no base URL, and makes you repeat headers in every call. One configured client fixes all three.

We use [ky](https://github.com/sindresorhus/ky) rather than axios. ky is a thin wrapper over the browser’s native `fetch`, so it supports `AbortSignal`, streaming and `Response` objects out of the box. It ships about 600 KB unpacked against roughly 2.3 MB for axios, and it has no dependencies. Axios is still a valid choice, especially if your team already knows its interceptors. If you pick it, pin versions with a lockfile: in March 2026 an attacker took over a maintainer’s npm account and published two malicious releases ([CSA advisory](https://www.csa.gov.sg/alerts-and-advisories/advisories/ad-2026-002/)).

```bash
npm i ky
```

Create `src/api/client.ts`:

```typescript
import ky from 'ky'

export const api = ky.create({
  baseUrl: import.meta.env.VITE_API_URL,
  timeout: 10_000,
  // TanStack Query already retries failed queries, so don't retry twice
  retry: 0,
  hooks: {
    beforeRequest: [
      ({ request }) => {
        const token = localStorage.getItem('token')
        if (token) request.headers.set('Authorization', `Bearer ${token}`)
      },
    ],
  },
})
```

Setting `retry: 0` matters. ky retries failed requests by default, and so does TanStack Query (three times). Leaving both on would multiply the attempts for every failing call. The `beforeRequest` hook is the place for auth headers; replace the `localStorage` lookup with however your app stores tokens.

The base URL comes from an environment variable. Commit a template, `env.template`, that lists every variable:

```
VITE_API_URL=https://jsonplaceholder.typicode.com/
```

Keep the real files out of Git by adding them to `.gitignore`:

```
.env
.env.*
```

Each developer then copies the template once with `cp env.template .env`. Vite never loads `env.template` itself. The [version in the example](example/env.template) also explains which files Vite reads for dev and build, and which one wins. A CI build has no `.env`, so set the variable in its shell.

A build without the variable would pass and ship an app with no API address. Make `vite.config.ts` stop instead:

```ts
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode, isPreview }) => {
  // Without this, a build with no .env passes but ships an app with no API address
  const needsEnv = mode !== 'test' && !isPreview
  if (needsEnv && !loadEnv(mode, import.meta.dirname).VITE_API_URL) {
    throw new Error('VITE_API_URL is missing. Copy env.template to .env')
  }

  return {
    // plugins and resolve.alias stay as they are
  }
})
```

Then give it a type in `src/env.d.ts`, so it is typed as a string instead of `any`:

```typescript
interface ImportMetaEnv {
  readonly VITE_API_URL: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
```

### API routes in `src/api/routes.ts`

Every request also repeats a path. Keep the paths in one object next to the client, so you can see the whole API surface at a glance and renaming an endpoint is a one-line change. Paths that take params are functions, so the `id` is type-checked and nobody builds a URL by hand in a component. The object covers all six JSONPlaceholder resources (posts, comments, albums, photos, todos and users) plus the nested routes the site lists, even though the article only uses posts:

```typescript
export const API_ROUTES = {
  posts: {
    list: () => 'posts',
    detail: (id: number) => `posts/${id}`,
    comments: (id: number) => `posts/${id}/comments`,
  },
  comments: {
    list: () => 'comments',
    detail: (id: number) => `comments/${id}`,
  },
  albums: {
    list: () => 'albums',
    detail: (id: number) => `albums/${id}`,
    photos: (id: number) => `albums/${id}/photos`,
  },
  photos: {
    list: () => 'photos',
    detail: (id: number) => `photos/${id}`,
  },
  todos: {
    list: () => 'todos',
    detail: (id: number) => `todos/${id}`,
  },
  users: {
    list: () => 'users',
    detail: (id: number) => `users/${id}`,
    posts: (id: number) => `users/${id}/posts`,
    albums: (id: number) => `users/${id}/albums`,
    todos: (id: number) => `users/${id}/todos`,
  },
} as const
```

The base URL stays in the ky client, and `API_ROUTES` holds only paths. It never changes at runtime, so it is a constant and uses CONSTANT\_CASE like every other constant in the project. Note that the paths have no leading slash. ky resolves them against `baseUrl` with standard URL rules, so `'posts'` extends `https://example.com/api/` to `https://example.com/api/posts`, while `'/posts'` replaces the path and calls `https://example.com/posts`. With JSONPlaceholder both forms work, but the relative one keeps working when your API moves under a path.

One file is the clearest choice for an app this size. If it grows too long, split it by resource the way the DTOs are split below (`src/api/routes/posts.routes.ts` and so on). The naming lint from the naming section already accepts those names.

## The data layer

### Query key factories

Query keys are how TanStack Query identifies, caches and invalidates data, so they deserve structure from day one. Three rules, all from the maintainer’s own writing ([Effective React Query Keys](https://tkdodo.eu/blog/effective-react-query-keys), [The Query Options API](https://tkdodo.eu/blog/the-query-options-api)):

1. **Order keys from generic to specific:** `['posts']`, then `['posts', 'list', { page: 1 }]` or `['posts', 'detail', 42]`. Invalidating a prefix such as `['posts', 'list']` then hits every list at once, whatever its filters.
2. **Keep the key and the fetcher together.** In TkDodo’s words, “Separating QueryKey from QueryFunction was a mistake.” The key must list everything the fetcher depends on, and that is easiest to check when they sit side by side.
3. **One factory per feature, built from `queryOptions`.** Key-only entries (`all`, `lists`, `details`) build the hierarchy for invalidation; entries that return `queryOptions` can be passed straight to `useQuery`, `useSuspenseQuery`, `ensureQueryData` or `prefetchQuery`. `queryOptions` does nothing at runtime, but it tags the key with its data type, so `getQueryData` and `setQueryData` are typed without generics.

Files that belong to a whole feature, rather than to one component, use the feature name with a dot suffix (the naming section explains the convention).

**DTOs first.** DTOs (data transfer objects) describe exactly what crosses the network: the response shapes the API sends back and the request bodies we send to it. We write them as Zod schemas, so TypeScript types come from `z.infer` and the same schema validates real responses at runtime. If the backend changes a field, `parse` throws a clear error at the API boundary instead of an `undefined` deep inside a component. A DTO describes the server, not a feature, and features share them (posts need users, albums need photos). So DTOs live next to the client and the routes, in `src/api/dtos/`, one file per resource. The posts contract goes in `src/api/dtos/posts.dto.ts`:

```typescript
import { z } from 'zod'

// Response DTOs: what the API sends back
export const postDtoSchema = z.object({
  id: z.number(),
  userId: z.number(),
  title: z.string(),
  body: z.string(),
})
export const postListDtoSchema = z.array(postDtoSchema)

// Request DTOs: what we send to the API
export const createPostRequestDtoSchema = postDtoSchema.pick({
  userId: true,
  title: true,
  body: true,
})
export const updatePostRequestDtoSchema = postDtoSchema.pick({ title: true })

export type PostDto = z.infer<typeof postDtoSchema>
export type CreatePostRequestDto = z.infer<typeof createPostRequestDtoSchema>
export type UpdatePostRequestDto = z.infer<typeof updatePostRequestDtoSchema>
```

The other five JSONPlaceholder resources follow the same pattern. They need only response DTOs until a feature writes to them:

```typescript
// src/api/dtos/comments.dto.ts
export const commentDtoSchema = z.object({
  id: z.number(),
  postId: z.number(),
  name: z.string(),
  email: z.string(),
  body: z.string(),
})
export const commentListDtoSchema = z.array(commentDtoSchema)
export type CommentDto = z.infer<typeof commentDtoSchema>

// src/api/dtos/albums.dto.ts
export const albumDtoSchema = z.object({
  id: z.number(),
  userId: z.number(),
  title: z.string(),
})
export const albumListDtoSchema = z.array(albumDtoSchema)
export type AlbumDto = z.infer<typeof albumDtoSchema>

// src/api/dtos/photos.dto.ts
export const photoDtoSchema = z.object({
  id: z.number(),
  albumId: z.number(),
  title: z.string(),
  url: z.string(),
  thumbnailUrl: z.string(),
})
export const photoListDtoSchema = z.array(photoDtoSchema)
export type PhotoDto = z.infer<typeof photoDtoSchema>

// src/api/dtos/todos.dto.ts
export const todoDtoSchema = z.object({
  id: z.number(),
  userId: z.number(),
  title: z.string(),
  completed: z.boolean(),
})
export const todoListDtoSchema = z.array(todoDtoSchema)
export type TodoDto = z.infer<typeof todoDtoSchema>

// src/api/dtos/users.dto.ts
export const userDtoSchema = z.object({
  id: z.number(),
  name: z.string(),
  username: z.string(),
  email: z.string(),
  phone: z.string(),
  website: z.string(),
  address: z.object({
    street: z.string(),
    suite: z.string(),
    city: z.string(),
    zipcode: z.string(),
    geo: z.object({ lat: z.string(), lng: z.string() }),
  }),
  company: z.object({
    name: z.string(),
    catchPhrase: z.string(),
    bs: z.string(),
  }),
})
export const userListDtoSchema = z.array(userDtoSchema)
export type UserDto = z.infer<typeof userDtoSchema>
```

Each file starts with `import { z } from 'zod'`. Emails and URLs stay `z.string()` on purpose: a DTO checks the shape the server sends, and one oddly formatted email from the backend shouldn’t crash a whole list. Stricter rules such as `z.email()` belong in form schemas, where a person can fix the input.

**Where things live.** `src/api/` describes the server: the client, the paths and the DTOs. Features decide how the app uses it: which queries to run, which lists to refresh after a delete, where to go after a save. That’s why `posts.queries.ts` and `posts.mutations.ts` stay in `features/posts/`, while the DTOs they parse come from `src/api/dtos/`. Feature-Sliced Design draws the same line: the shared API client and request types sit in one shared `api` folder, and slices keep only what they alone use ([Handling API requests](https://feature-sliced.design/docs/guides/examples/api-requests)).

Types that are not part of the API contract go in `posts.types.ts`:

```typescript
import type { UpdatePostRequestDto } from '@/api/dtos/posts.dto'

export interface PostListFilters {
  page: number
}

export type UpdatePostVariables = UpdatePostRequestDto & { id: number }
```

The query factory is used by the route loader, the posts page and the edit form, so it lives at feature level too, in `src/features/posts/posts.queries.ts`. Each `queryFn` parses the raw JSON through its response DTO, so the cached data is validated and typed:

```typescript
import { queryOptions } from '@tanstack/react-query'
import { api } from '@/api/client'
import { postDtoSchema, postListDtoSchema } from '@/api/dtos/posts.dto'
import { API_ROUTES } from '@/api/routes'
import { POSTS_PAGE_SIZE } from './posts.constants'
import type { PostListFilters } from './posts.types'

export const postQueries = {
  all: () => ['posts'] as const,
  lists: () => [...postQueries.all(), 'list'] as const,
  list: (filters: PostListFilters) =>
    queryOptions({
      queryKey: [...postQueries.lists(), filters] as const,
      queryFn: async ({ signal }) =>
        postListDtoSchema.parse(
          await api
            .get(API_ROUTES.posts.list(), {
              searchParams: { _page: filters.page, _limit: POSTS_PAGE_SIZE },
              signal,
            })
            .json(),
        ),
    }),
  details: () => [...postQueries.all(), 'detail'] as const,
  detail: (id: number) =>
    queryOptions({
      queryKey: [...postQueries.details(), id] as const,
      queryFn: async ({ signal }) =>
        postDtoSchema.parse(
          await api.get(API_ROUTES.posts.detail(id), { signal }).json(),
        ),
    }),
}
```

The page size is a feature-level constant, so it lives in `src/features/posts/posts.constants.ts`:

```typescript
export const POSTS_PAGE_SIZE = 10
```

Passing `signal` to ky lets TanStack Query cancel requests nobody needs anymore, for example when the user pages quickly. Many teams also reach for the community [@lukemorales/query-key-factory](https://tanstack.com/query/latest/docs/framework/react/community/lukemorales-query-key-factory) package; the hand-written object above does the same job with no extra dependency.

Then the route, `src/routes/posts.tsx`. The page number lives in the URL as a search param validated by a [Zod](https://zod.dev) schema, `loaderDeps` hands it to the loader, and the loader warms the cache, and the component reads from it with `useSuspenseQuery`, so `data` is never `undefined`:

```typescript
import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { PostsPage } from '@/features/posts/components/posts-page'
import { postQueries } from '@/features/posts/posts.queries'

const postsSearchSchema = z.object({
  page: z.number().int().positive().default(1).catch(1),
})

export const Route = createFileRoute('/posts')({
  validateSearch: postsSearchSchema,
  loaderDeps: ({ search }) => ({ page: search.page }),
  // Start fetching before the component renders (and on link hover)
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(postQueries.list(deps)),
  pendingComponent: () => <p>Loading posts…</p>,
  errorComponent: ({ error }) => (
    <p role="alert">
      {error instanceof Error ? error.message : 'Something went wrong'}
    </p>
  ),
  component: PostsPage,
})
```

The route file only wires things together: URL validation, data loading, and which component to render. The page itself lives in the feature folder and follows the component + hook pattern from the naming section. Its hook, `src/features/posts/components/posts-page/usePostsPage.ts`, reads the URL and the cache:

```typescript
import { getRouteApi } from '@tanstack/react-router'
import { usePosts } from './hooks/usePosts'
import { capitalize } from './utilities/capitalize'

const route = getRouteApi('/posts')

export function usePostsPage() {
  const { page } = route.useSearch()
  const { data } = usePosts({ page })
  const posts = data.map((post) => ({ ...post, title: capitalize(post.title) }))

  return { posts, nextPage: page + 1 }
}
```

JSONPlaceholder titles are all lowercase, so the hook capitalizes them. `capitalize` is a plain function, not a hook, so it goes in the component’s `utilities/` folder, in a file named after it, `posts-page/utilities/capitalize.ts`:

```typescript
export function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
```

The data itself comes from a small custom hook in the component’s `hooks/` folder, `posts-page/hooks/usePosts.ts`. It wraps the shared `queryOptions` factory, which stays a plain object because the route loader calls it outside React, where hooks aren’t allowed:

```typescript
import { useSuspenseQuery } from '@tanstack/react-query'
import { postQueries } from '@/features/posts/posts.queries'
import type { PostListFilters } from '@/features/posts/posts.types'

export function usePosts(filters: PostListFilters) {
  return useSuspenseQuery(postQueries.list(filters))
}
```

[`getRouteApi`](https://tanstack.com/router/latest/docs/framework/react/guide/code-splitting) gives you the route’s typed hooks without importing the route file, so there’s no circular import. The component, `src/features/posts/components/posts-page/PostsPage.tsx`, only renders:

```typescript
import { Link } from '@tanstack/react-router'
import { usePostsPage } from './usePostsPage'

export function PostsPage() {
  const { posts, nextPage } = usePostsPage()

  return (
    <>
      <ul className="space-y-2">
        {posts.map((post) => (
          <li key={post.id} className="rounded-md border p-3">
            {post.title}
          </li>
        ))}
      </ul>
      <Link to="/posts" search={{ page: nextPage }} className="underline">
        Next page
      </Link>
    </>
  )
}
```

Its `index.ts` contains a single line, `export { PostsPage } from './PostsPage'`, which is what the route file imports.

Install Zod with `npm i zod`. Zod 4 implements [Standard Schema](https://standardschema.dev), so TanStack Router accepts the schema directly; the `@tanstack/zod-adapter` package is only needed for Zod 3. The chain `.default(1).catch(1)` does two jobs. `default` makes `page` optional, so `<Link to="/posts">` type-checks without a `search` prop and lands on page 1. `catch` quietly replaces junk such as `?page=abc` or `?page=-2` with 1 instead of showing an error screen. Inside the route, `search.page` is always a positive integer.

The `@/` import is a path alias we add in Part 1, Step 4.

### Mutations

Writes mirror reads. Next to `posts.queries.ts` sits `posts.mutations.ts`, a factory of [`mutationOptions`](https://tanstack.com/query/latest/docs/framework/react/reference/mutationOptions) objects: everything this feature can change through the API, in one file. Each entry sends a request DTO, parses the response DTO and updates the cache. `src/features/posts/posts.mutations.ts`:

```typescript
import { mutationOptions } from '@tanstack/react-query'
import { api } from '@/api/client'
import {
  createPostRequestDtoSchema,
  postDtoSchema,
  updatePostRequestDtoSchema,
  type CreatePostRequestDto,
} from '@/api/dtos/posts.dto'
import { API_ROUTES } from '@/api/routes'
import { postQueries } from './posts.queries'
import type { UpdatePostVariables } from './posts.types'

export const postMutations = {
  create: () =>
    mutationOptions({
      mutationKey: ['posts', 'create'],
      mutationFn: async (body: CreatePostRequestDto) =>
        postDtoSchema.parse(
          await api
            .post(API_ROUTES.posts.list(), {
              json: createPostRequestDtoSchema.parse(body),
            })
            .json(),
        ),
      onSuccess: (_created, _vars, _ctx, { client }) =>
        client.invalidateQueries({ queryKey: postQueries.lists() }),
    }),
  update: () =>
    mutationOptions({
      mutationKey: ['posts', 'update'],
      mutationFn: async ({ id, ...changes }: UpdatePostVariables) =>
        postDtoSchema.parse(
          await api
            .patch(API_ROUTES.posts.detail(id), {
              json: updatePostRequestDtoSchema.parse(changes),
            })
            .json(),
        ),
      onSuccess: (updated, _vars, _ctx, { client }) => {
        client.setQueryData(postQueries.detail(updated.id).queryKey, updated)
        return client.invalidateQueries({ queryKey: postQueries.lists() })
      },
    }),
  delete: () =>
    mutationOptions({
      mutationKey: ['posts', 'delete'],
      mutationFn: async (id: number) => {
        await api.delete(API_ROUTES.posts.detail(id))
        return id
      },
      onSuccess: (id, _vars, _ctx, { client }) => {
        client.removeQueries({ queryKey: postQueries.detail(id).queryKey })
        return client.invalidateQueries({ queryKey: postQueries.lists() })
      },
    }),
}
```

The last argument of `onSuccess` carries the `QueryClient` as `client`, so factories don’t need React to reach the cache. Because each `onSuccess` returns its invalidation promise, a mutation stays pending until fresh lists have arrived.

**Rule: cache updates go in the factory; UI side effects go in the hook.** Which queries to refresh after a delete is a fact about the data, so it’s written once, here. Toasts, redirects and analytics depend on the screen, so they live in the hook that wraps the factory. The edit form’s hook, `edit-post-form/hooks/useUpdatePost.ts`, redirects after a save:

```typescript
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { postMutations } from '@/features/posts/posts.mutations'
import type { UpdatePostVariables } from '@/features/posts/posts.types'

export function useUpdatePost() {
  const navigate = useNavigate()
  // Cache updates come from the factory
  const mutation = useMutation(postMutations.update())

  // mutate, not mutateAsync: React Query handles a failed save (it shows up
  // through `error`), and these callbacks are skipped if the form is gone
  const updatePost = (variables: UpdatePostVariables) =>
    mutation.mutate(variables, {
      // UI side effects belong here: redirect, toast, analytics
      onSuccess: () => void navigate({ to: '/posts' }),
    })

  return { updatePost, isPending: mutation.isPending, error: mutation.error }
}
```

`useCreatePost` and `useDeletePost` follow the same shape: `useMutation(postMutations.create())` plus whatever the screen needs afterwards. Don’t spread a factory into `useMutation` and pass your own `onSuccess`; that replaces the factory’s cache logic instead of adding to it.

Callbacks passed to `mutate` run after the factory’s `onSuccess`, and React Query waits for the promise that `onSuccess` returns. So the redirect happens once the cache is fresh.

### mutate or mutateAsync

**Rule: call `mutate`. Use `mutateAsync` only when you need the promise.** This follows the TanStack Query maintainer’s advice in [Mastering Mutations in React Query](https://tkdodo.eu/blog/mastering-mutations-in-react-query) and the [Mutations guide](https://tanstack.com/query/latest/docs/framework/react/guides/mutations):

- `mutate` returns nothing. React Query catches a failed request itself, and the failure reaches the screen through `error`.
- `mutateAsync` returns a promise that rejects when the request fails. Every caller must catch it, or the failure ends as an unhandled promise rejection.
- Callbacks passed to `mutate` don’t run if the component unmounts first. That is what you want for a redirect or a toast after the user has left the screen. Callbacks in the factory always run, which is why the cache logic lives there.

`mutateAsync` is for the cases where a promise is the point: waiting for several mutations together, or one mutation that needs another’s result. Catch the rejection where the call starts. A lint rule flags every `mutateAsync`, so each use carries a comment that says why:

```js
// eslint.config.js
{
  files: ['src/**/*.{ts,tsx}'],
  rules: {
    'no-restricted-syntax': [
      'error',
      {
        selector: "MemberExpression[property.name='mutateAsync']",
        message:
          'Use mutate with onSuccess/onError callbacks. mutateAsync only when you need the promise (several mutations awaited together, or one needs another\'s result): add `// eslint-disable-next-line no-restricted-syntax -- <why>`.',
      },
    ],
  },
},
```

If a second component needs `useUpdatePost` with the same behaviour, move the hook up to `src/features/posts/hooks/`. The factory already lives at feature level.

The component hook calls `useUpdatePost()`, as shown in the next section.

The detail cache is updated directly with the server’s response, and every list is invalidated by its shared prefix. Because the invalidation promise is returned from `onSuccess`, the mutation stays pending until fresh lists have arrived, which avoids a flash of stale content. Drop the `return` if you’d rather let the UI move on while the refetch runs in the background.

## Forms with Zod and TanStack Form

The same Zod you used for search params defines form schemas. The form’s schema lives in `edit-post-form/EditPostForm.schemas.ts`:

```typescript
import { z } from 'zod'

export const editPostFormSchema = z.object({
  title: z
    .string()
    .min(3, 'Title must be at least 3 characters')
    .max(120, 'Title must be at most 120 characters'),
})
```

Its types, including the props and the inferred form values, live in `EditPostForm.types.ts`:

```typescript
import type { z } from 'zod'
import type { PostDto } from '@/api/dtos/posts.dto'
import type { editPostFormSchema } from './EditPostForm.schemas'

export type EditPostFormValues = z.infer<typeof editPostFormSchema>

export interface EditPostFormProps {
  post: PostDto
}
```

The form schema and the request DTO are deliberately separate. The form schema carries user-facing rules and messages (“at least 3 characters”); the DTO describes only what the API accepts. They often look alike, but they change for different reasons.

For the form itself, two libraries are worth considering. [TanStack Form](https://tanstack.com/form) is our pick for this stack: it comes from the same team as the router and query, its field names and values are fully typed, and it “natively supports all libraries following the Standard Schema specification”, so the Zod schema goes straight into `validators`. [React Hook Form](https://react-hook-form.com) is the most widely used alternative and a fine choice if your team already knows it; the equivalent version is shown below.

```bash
npm i @tanstack/react-form
```

Following the component + hook pattern, the form is two files. The hook, `src/features/posts/components/edit-post-form/useEditPostForm.ts`, owns the form state, validation and submit logic:

```typescript
import type { FormEvent } from 'react'
import { useForm } from '@tanstack/react-form'
import { editPostFormSchema } from './EditPostForm.schemas'
import type { EditPostFormProps } from './EditPostForm.types'
import { useUpdatePost } from './hooks/useUpdatePost'

export function useEditPostForm({ post }: EditPostFormProps) {
  const { updatePost, isPending, error } = useUpdatePost()

  const form = useForm({
    defaultValues: { title: post.title },
    validators: { onChange: editPostFormSchema },
    // mutate returns at once, so the form's isSubmitting would end at once
    // too: the Save button follows the mutation's isPending instead
    onSubmit: ({ value }) => updatePost({ id: post.id, ...value }),
  })

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    void form.handleSubmit()
  }

  return { form, handleSubmit, isPending, error }
}
```

The component, `src/features/posts/components/edit-post-form/EditPostForm.tsx`, renders fields and messages:

```typescript
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { EditPostFormProps } from './EditPostForm.types'
import { useEditPostForm } from './useEditPostForm'

export function EditPostForm(props: EditPostFormProps) {
  const { form, handleSubmit, isPending, error } = useEditPostForm(props)

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <form.Field name="title">
        {(field) => (
          <div className="space-y-1">
            <label htmlFor={field.name}>Title</label>
            <Input
              id={field.name}
              name={field.name}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
              aria-invalid={!field.state.meta.isValid}
            />
            {!field.state.meta.isValid && (
              <p role="alert" className="text-sm text-red-600">
                {field.state.meta.errors.map((err) => err?.message).join(', ')}
              </p>
            )}
          </div>
        )}
      </form.Field>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error.message}
        </p>
      )}
      <Button type="submit" disabled={isPending}>
        Save
      </Button>
    </form>
  )
}
```

Plus `index.ts`: `export { EditPostForm } from './EditPostForm'`.

`Input` and `Button` come from shadcn/ui (`npx shadcn@latest add input button`, see Part 1, Step 4). Because `onSubmit` awaits `updatePost`, the Save button stays disabled until the mutation, the list refetch and the redirect have finished. One caveat from the TanStack Form docs: validation does not return transformed values, so keep transforms such as `.trim()` out of form schemas, or apply the schema again in `onSubmit`.

**Prefer React Hook Form?** Install `react-hook-form @hookform/resolvers`. The schema and mutation stay exactly the same; only the hook and the field markup change. The hook becomes:

```typescript
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { editPostFormSchema } from './EditPostForm.schemas'
import type { EditPostFormProps, EditPostFormValues } from './EditPostForm.types'
import { useUpdatePost } from './hooks/useUpdatePost'

export function useEditPostForm({ post }: EditPostFormProps) {
  const { updatePost, isPending, error } = useUpdatePost()
  const { register, handleSubmit, formState } = useForm<EditPostFormValues>({
    resolver: zodResolver(editPostFormSchema),
    defaultValues: { title: post.title },
  })

  const onSubmit = handleSubmit((values) =>
    updatePost({ id: post.id, ...values }),
  )

  return { register, onSubmit, formState, isPending, error }
}

// In EditPostForm.tsx:
// <form onSubmit={(e) => void onSubmit(e)}>
//   <Input id="title" {...register('title')} aria-invalid={!!formState.errors.title} />
//   {formState.errors.title && <p role="alert">{formState.errors.title.message}</p>}
//   <Button type="submit" disabled={isPending}>Save</Button>
```

The `void` wrappers around the submit handlers are there for typescript-eslint’s `no-misused-promises` rule, which flags a promise-returning function passed to `onSubmit`.

Neither hook catches anything. `updatePost` calls `mutate`, so a failed save never becomes a rejected promise: it reaches the screen through `error`, and the form stays open. The Save button reads `isPending` from the mutation rather than the form’s own submitting state, because a submit handler that calls `mutate` returns at once. An earlier version used `mutateAsync` and needed a `.catch(() => undefined)` in both hooks; the component test in Part 3 caught the unhandled rejection it caused.

## Wrap-up

Here is the project at the end of Part 2. Part 3 adds tests next to these files and a small `src/test/` folder for the shared setup.

```
my-app/
├─ src/
│  ├─ api/                               # describes the server
│  │  ├─ client.ts                       # configured ky instance
│  │  ├─ routes.ts                       # every endpoint path
│  │  └─ dtos/                           # API contract, one file per resource
│  │     ├─ albums.dto.ts
│  │     ├─ comments.dto.ts
│  │     ├─ photos.dto.ts
│  │     ├─ posts.dto.ts
│  │     ├─ todos.dto.ts
│  │     └─ users.dto.ts
│  ├─ components/
│  │  ├─ layout/root-layout/
│  │  │  ├─ RootLayout.tsx
│  │  │  ├─ useRootLayout.ts
│  │  │  ├─ RootLayout.constants.ts       # NAV_LINKS
│  │  │  └─ index.ts
│  │  └─ ui/                             # shadcn/ui (generated, kebab-case)
│  ├─ features/                          # decide how the app uses the API
│  │  ├─ home/components/home-page/
│  │  │  ├─ HomePage.tsx
│  │  │  ├─ useHomePage.ts
│  │  │  └─ index.ts
│  │  └─ posts/
│  │     ├─ components/
│  │     │  ├─ edit-post-form/
│  │     │  │  ├─ EditPostForm.tsx           # renders
│  │     │  │  ├─ useEditPostForm.ts         # decides
│  │     │  │  ├─ EditPostForm.schemas.ts    # form schema
│  │     │  │  ├─ EditPostForm.types.ts      # props, form values
│  │     │  │  ├─ index.ts                   # export { EditPostForm }
│  │     │  │  └─ hooks/useUpdatePost.ts     # mutation hook + redirect
│  │     │  └─ posts-page/
│  │     │     ├─ PostsPage.tsx
│  │     │     ├─ usePostsPage.ts
│  │     │     ├─ index.ts
│  │     │     ├─ hooks/usePosts.ts          # query hook
│  │     │     └─ utilities/capitalize.ts    # plain function
│  │     ├─ posts.constants.ts              # POSTS_PAGE_SIZE
│  │     ├─ posts.queries.ts                # reads (queryOptions)
│  │     ├─ posts.mutations.ts              # writes (mutationOptions)
│  │     └─ posts.types.ts                  # filters, variables
│  ├─ lib/utils.ts                       # cn() helper from shadcn
│  ├─ routes/                            # wiring only
│  │  ├─ __root.tsx
│  │  ├─ index.tsx                       # /
│  │  └─ posts.tsx                       # /posts
│  ├─ routeTree.gen.ts                   # generated, do not edit
│  ├─ env.d.ts                           # types for import.meta.env
│  ├─ index.css                          # Tailwind + theme variables
│  └─ main.tsx                           # QueryClient + router
├─ .env                                  # your copy of env.template, not in Git
├─ env.template                          # lists every variable, committed
├─ components.json
├─ eslint.config.js
├─ .prettierrc
└─ vite.config.ts
```

Run `npm run typecheck && npm run lint && npm run build` and you should see a clean result with separate chunks for each route.

## Sources

- [ky README](https://github.com/sindresorhus/ky); [CSA advisory on the axios npm compromise](https://www.csa.gov.sg/alerts-and-advisories/advisories/ad-2026-002/)
- [ky: the baseUrl option](https://github.com/sindresorhus/ky#baseurl); [MDN: resolving relative references](https://developer.mozilla.org/en-US/docs/Web/API/URL_API/Resolving_relative_references)
- [JSONPlaceholder: resources and routes](https://jsonplaceholder.typicode.com/); [JSONPlaceholder guide](https://jsonplaceholder.typicode.com/guide/)
- TkDodo: [React Query meets React Router](https://tkdodo.eu/blog/react-query-meets-react-router)
- TkDodo: [Effective React Query Keys](https://tkdodo.eu/blog/effective-react-query-keys), [The Query Options API](https://tkdodo.eu/blog/the-query-options-api); TanStack Query: [lukemorales/query-key-factory](https://tanstack.com/query/latest/docs/framework/react/community/lukemorales-query-key-factory)
- TanStack Router: [Search params guide](https://tanstack.com/router/latest/docs/framework/react/guide/search-params) (Zod 4 without adapter, `.default` and `.catch`)
- TanStack Form: [Validation guide](https://tanstack.com/form/latest/docs/framework/react/guides/validation) (Standard Schema support); [React Hook Form](https://react-hook-form.com) with [@hookform/resolvers](https://github.com/react-hook-form/resolvers); [Zod](https://zod.dev); [Standard Schema](https://standardschema.dev)
- Naming: React docs, [Reusing Logic with Custom Hooks](https://react.dev/learn/reusing-logic-with-custom-hooks) (components start with a capital letter, hooks with `use`); [eslint-plugin-check-file](https://github.com/dukeluo/eslint-plugin-check-file)
- Constants and utilities: typescript-eslint, [naming-convention rule](https://typescript-eslint.io/rules/naming-convention/); ESLint, [Cascading configuration objects](https://eslint.org/docs/latest/use/configure/configuration-files#cascading-configuration-objects) (later blocks override earlier rule options)
- Component + hook pattern: React docs, [Reusing Logic with Custom Hooks](https://react.dev/learn/reusing-logic-with-custom-hooks); TanStack Router, [Code splitting guide](https://tanstack.com/router/latest/docs/framework/react/guide/code-splitting) (`getRouteApi`)
- Barrel files: TkDodo, [Please Stop Using Barrel Files](https://tkdodo.eu/blog/please-stop-using-barrel-files)
- TanStack Query: [mutationOptions reference](https://tanstack.com/query/latest/docs/framework/react/reference/mutationOptions), [useMutation reference](https://tanstack.com/query/latest/docs/framework/react/reference/useMutation) (`onSuccess` context with `client`); ESLint: [no-restricted-imports](https://eslint.org/docs/latest/rules/no-restricted-imports)
- Environment variables: Vite, [Env variables and modes](https://vite.dev/guide/env-and-mode) and [Configuring Vite](https://vite.dev/config/) (`loadEnv`)
- DTO validation: Zod, [Basic usage](https://zod.dev/basics) (`parse` and `z.infer`)
- Where API code lives: Feature-Sliced Design, [Handling API requests](https://feature-sliced.design/docs/guides/examples/api-requests)
- [Mastering Mutations in React Query](https://tkdodo.eu/blog/mastering-mutations-in-react-query) (TkDodo: prefer `mutate`; which callbacks go where); [TanStack Query: Mutations guide](https://tanstack.com/query/latest/docs/framework/react/guides/mutations) (callbacks on `mutate`, `mutateAsync`)

All code in this part was built, type-checked, linted and tested in the example project on 18 December 2026. The environment variable setup was added and checked on 27 December 2026.
