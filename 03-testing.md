# Part 3: Testing a modern React app

[Part 1: Setup](01-setup.md) set the project up and [Part 2: Architecture](02-architecture.md) gave it an API layer, query and mutation factories, forms and strict conventions. This part adds the safety net: Vitest as the test runner, Testing Library for hooks and components, and MSW to fake the API at the network level. The architecture pays off here. Logic lives in hooks and plain functions, so most tests never render a component at all.

## Vitest or Jest?

We use [Vitest](https://vitest.dev). It reads the `vite.config.ts` you already have, so the `@/` alias, the plugins and `import.meta.env` work in tests with no extra config, and TypeScript and ESM work out of the box. Jest 30 is a fine runner, but on a Vite project it needs its own transform (ts-jest or SWC), a second copy of the alias settings, and a workaround for `import.meta.env`. Vitest’s API is almost the same as Jest’s (`describe`, `it`, `expect`, `vi.fn()` instead of `jest.fn()`), so nothing you know from Jest is wasted.

## Install

```bash
npm i -D vitest @vitest/coverage-v8 jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom msw
```

Versions used here: Vitest 5.1, MSW 3.0, Testing Library React 16.3, user-event 14.6, jest-dom 8.0 and jsdom 31.

## Configure Vitest

Add a `test` block to `vite.config.ts` and import `defineConfig` from `vitest/config` instead of `vite`, so the block is typed:

```ts
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'

export default defineConfig(({ mode, isPreview }) => {
  // the VITE_API_URL check from Part 2 stays as it is

  return {
    // plugins and resolve.alias stay as they are
    test: {
      environment: 'jsdom',
      // Fixed here so tests don't depend on anyone's .env
      env: { VITE_API_URL: 'https://jsonplaceholder.typicode.com/' },
      // Lets Testing Library clean up the DOM after each test by itself
      globals: true,
      setupFiles: ['./src/test/setup.ts'],
      coverage: {
        include: ['src/**/*.{ts,tsx}'],
        exclude: ['src/test/**', 'src/routeTree.gen.ts', 'src/main.tsx'],
      },
    },
  }
})
```

`globals: true` is there for one reason: Testing Library registers its automatic `cleanup` only when it finds a global `afterEach`. Our tests still import `describe`, `it` and `expect` from `vitest` explicitly, so nothing else depends on globals.

Add the scripts to `package.json`:

```json
"test": "vitest",
"test:run": "vitest run",
"test:coverage": "vitest run --coverage"
```

`npm test` watches and reruns affected tests as you save; CI runs `npm run test:run`.

## Shared test setup in `src/test/`

Everything tests share lives in one folder: the setup file, the MSW server, request handlers and a render helper.

```
src/test/
├─ setup.ts                 # jest-dom matchers + MSW lifecycle
├─ server.ts                # the MSW server with the default handlers
├─ apiUrl.ts                # resolves API paths like the ky client does
├─ renderWithProviders.tsx  # QueryClient wrapper, render helper
└─ handlers/
   └─ posts.handlers.ts     # one file per resource, like api/dtos/
```

### Mocking the API with MSW

[MSW](https://mswjs.io) intercepts requests at the network level. The app’s real ky client, `API_ROUTES`, the DTO parsing and the query factories all run in tests; only the server is fake. That is why we don’t mock `fetch` or the factories.

Handlers mirror `src/api/dtos/`: one file per resource. They reuse `API_ROUTES` for the paths, and `apiUrl` resolves a path against `VITE_API_URL` exactly as ky’s `baseUrl` does, so a handler can’t drift from the real request. The base URL comes from `test.env` in `vite.config.ts`. Git ignores `.env`, so without that value the tests would fail on a fresh clone.

```ts
// src/test/apiUrl.ts
// Resolves a path the same way the ky client does, so handlers match real requests
export function apiUrl(path: string) {
  return new URL(path, import.meta.env.VITE_API_URL).href
}
```

```ts
// src/test/handlers/posts.handlers.ts
import { http, HttpResponse } from 'msw'
import type { PostDto } from '@/api/dtos/posts.dto'
import { API_ROUTES } from '@/api/routes'
import { apiUrl } from '../apiUrl'

export const POSTS: PostDto[] = [
  { id: 1, userId: 1, title: 'first post', body: 'Hello' },
  { id: 2, userId: 1, title: 'second post', body: 'World' },
]

export const postsHandlers = [
  http.get(apiUrl(API_ROUTES.posts.list()), () => HttpResponse.json(POSTS)),
  http.get(apiUrl('posts/:id'), ({ params }) => {
    const post = POSTS.find((p) => p.id === Number(params.id))
    return post
      ? HttpResponse.json(post)
      : new HttpResponse(null, { status: 404 })
  }),
  http.patch(apiUrl('posts/:id'), async ({ params, request }) => {
    const post = POSTS.find((p) => p.id === Number(params.id))
    if (!post) return new HttpResponse(null, { status: 404 })
    const changes = (await request.json()) as Partial<PostDto>
    return HttpResponse.json({ ...post, ...changes })
  }),
]
```

The naming rules from Part 2 still hold: the fixture data is CONSTANT\_CASE (`POSTS`), the handlers are behavior and stay camelCase. Routes with params use MSW’s `:id` syntax, because `API_ROUTES.posts.detail()` only accepts a number.

```ts
// src/test/server.ts
import { setupServer } from 'msw/node'
import { postsHandlers } from './handlers/posts.handlers'

export const server = setupServer(...postsHandlers)
```

```ts
// src/test/setup.ts
import '@testing-library/jest-dom/vitest'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { server } from './server'

// Fail any test that hits an endpoint without a handler
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())
```

**Watch out for old tutorials.** MSW 3 renamed the `onUnhandledRequest` option to `onUnhandledFrame`, because it now covers WebSocket and SSE traffic too. Most guides online still show the old name, and TypeScript rejects it. `'error'` makes a test fail loudly when it calls an endpoint nobody mocked, instead of silently hitting the real API.

`resetHandlers()` after each test throws away any per-test overrides made with `server.use(...)`, so one test’s fake 500 never leaks into the next.

### A render helper for TanStack Query

Every hook and component that reads data needs a `QueryClientProvider`. The helper creates a fresh client per test, so there is no shared cache between tests, and turns off retries, so a failing request fails at once instead of after three attempts:

```tsx
// src/test/renderWithProviders.tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement, ReactNode } from 'react'

// A fresh client per test: no shared cache, no retries, failures show up at once
export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
}

export function createWrapper(queryClient = createTestQueryClient()) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  }
}

export function renderWithProviders(ui: ReactElement) {
  const queryClient = createTestQueryClient()
  return {
    user: userEvent.setup(),
    queryClient,
    ...render(ui, { wrapper: createWrapper(queryClient) }),
  }
}
```

Because the wrapper lives here, hook tests need no JSX and stay `.ts` files.

## Where tests go and what they’re called

A test sits next to the file it tests and is named after it, with `.test` before the extension: `capitalize.test.ts`, `usePosts.test.ts`, `EditPostForm.test.tsx`. It sorts right under its subject in the file tree, and moving a component folder moves its tests with it. No `__tests__` folders.

The architecture from Part 2 gives three layers to test:

| Layer | How | Example |
| --- | --- | --- |
| Utilities | Plain unit tests: call the function, check the result | `utilities/capitalize.test.ts` |
| Hooks | `renderHook` with the QueryClient wrapper and MSW | `hooks/usePosts.test.ts`, `hooks/useUpdatePost.test.ts` |
| Components | Render, act like a user with `user-event`, check what’s on screen | `EditPostForm.test.tsx` |

Most tests belong in the hook layer, because that’s where the logic is. Component tests check that the markup is wired to the hook: labels, buttons, error messages. Query and mutation factories are covered through their hooks, and when you want to test one directly you can, without React.

## Testing a utility

```ts
// posts-page/utilities/capitalize.test.ts
import { describe, expect, it } from 'vitest'
import { capitalize } from './capitalize'

describe('capitalize', () => {
  it('uppercases the first letter', () => {
    expect(capitalize('first post')).toBe('First post')
  })

  it('leaves an empty string alone', () => {
    expect(capitalize('')).toBe('')
  })
})
```

## Testing hooks

A query hook test renders the hook with the wrapper and waits for data. MSW answers with the fixture, the factory parses it through the DTO, and the hook returns it:

```ts
// posts-page/hooks/usePosts.test.ts
import { renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { POSTS } from '@/test/handlers/posts.handlers'
import { createWrapper } from '@/test/renderWithProviders'
import { usePosts } from './usePosts'

describe('usePosts', () => {
  it('returns the parsed posts for a page', async () => {
    const { result } = renderHook(() => usePosts({ page: 1 }), {
      wrapper: createWrapper(),
    })

    await waitFor(() => expect(result.current.data).toEqual(POSTS))
  })
})
```

`usePosts` uses `useSuspenseQuery`, which throws while loading and on errors, so error cases are easier to test one level down, on the factory itself. That test needs no React at all, only a `QueryClient`:

```ts
// features/posts/posts.queries.test.ts
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { API_ROUTES } from '@/api/routes'
import { apiUrl } from '@/test/apiUrl'
import { createTestQueryClient } from '@/test/renderWithProviders'
import { server } from '@/test/server'
import { postQueries } from './posts.queries'

describe('postQueries.list', () => {
  it('rejects a response that breaks the DTO', async () => {
    server.use(
      http.get(apiUrl(API_ROUTES.posts.list()), () =>
        HttpResponse.json([{ id: 'not-a-number' }]),
      ),
    )
    const queryClient = createTestQueryClient()

    await expect(
      queryClient.fetchQuery(postQueries.list({ page: 1 })),
    ).rejects.toThrow()
  })
})
```

This is the DTO from Part 2 doing its job: a backend that changes a field type fails at the API boundary, in a test, instead of deep inside a component in production.

A mutation hook test checks both halves of the rule from Part 2: the factory updates the cache, the hook does the UI side effect. The redirect comes from TanStack Router’s `useNavigate`, so the test replaces only that one hook with a spy and keeps the rest of the router module real:

```ts
// edit-post-form/hooks/useUpdatePost.test.ts
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { postQueries } from '@/features/posts/posts.queries'
import {
  createTestQueryClient,
  createWrapper,
} from '@/test/renderWithProviders'
import { useUpdatePost } from './useUpdatePost'

const navigate = vi.hoisted(() => vi.fn())
vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-router')>()),
  useNavigate: () => navigate,
}))

describe('useUpdatePost', () => {
  beforeEach(() => navigate.mockClear())

  it('updates the cached post, then redirects to the list', async () => {
    const queryClient = createTestQueryClient()
    const { result } = renderHook(() => useUpdatePost(), {
      wrapper: createWrapper(queryClient),
    })

    act(() => result.current.updatePost({ id: 1, title: 'Renamed' }))

    // mutate returns nothing: wait for the redirect, which comes after the
    // factory has updated the cache
    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: '/posts' }))
    expect(
      queryClient.getQueryData(postQueries.detail(1).queryKey)?.title,
    ).toBe('Renamed')
  })
})
```

`vi.mock` calls are hoisted to the top of the file, above the imports, so the spy has to be created with `vi.hoisted` to exist by then. `getQueryData` is fully typed because the key comes from the factory.

## Testing a component

Component tests act like a user: find elements by their label or role, type, click, and check what appears. `renderWithProviders` returns a `user` from `user-event`, which fires the full chain of browser events (focus, keydown, input, keyup) rather than a single synthetic one.

```tsx
// edit-post-form/EditPostForm.test.tsx
import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { POSTS } from '@/test/handlers/posts.handlers'
import { apiUrl } from '@/test/apiUrl'
import { renderWithProviders } from '@/test/renderWithProviders'
import { server } from '@/test/server'
import { EditPostForm } from './EditPostForm'

const navigate = vi.hoisted(() => vi.fn())
vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-router')>()),
  useNavigate: () => navigate,
}))

const post = POSTS[0]

describe('EditPostForm', () => {
  beforeEach(() => navigate.mockClear())

  it('shows a validation message for a short title', async () => {
    const { user } = renderWithProviders(<EditPostForm post={post} />)

    await user.clear(screen.getByLabelText('Title'))
    await user.type(screen.getByLabelText('Title'), 'Hi')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Title must be at least 3 characters',
    )
  })

  it('saves the post and redirects', async () => {
    const { user } = renderWithProviders(<EditPostForm post={post} />)

    await user.clear(screen.getByLabelText('Title'))
    await user.type(screen.getByLabelText('Title'), 'A better title')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await vi.waitFor(() =>
      expect(navigate).toHaveBeenCalledWith({ to: '/posts' }),
    )
  })

  it('shows the server error when saving fails', async () => {
    server.use(
      http.patch(
        apiUrl('posts/:id'),
        () => new HttpResponse(null, { status: 500 }),
      ),
    )
    const { user } = renderWithProviders(<EditPostForm post={post} />)

    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('500')
    expect(navigate).not.toHaveBeenCalled()
  })
})
```

**The test that found a bug.** When `useUpdatePost` used `mutateAsync`, this test passed but Vitest still reported an unhandled promise rejection from the failed save. `mutateAsync` rejects when the request fails, and TanStack Form doesn’t catch a rejection from `onSubmit`. The error message was on screen, so a manual check would never have noticed. The fix was to call `mutate` instead: React Query handles the failure itself and shows it through `error`, so no promise is left to reject. [Part 2: Architecture](02-architecture.md) explains the rule, and lint now flags `mutateAsync`. This is the kind of bug the MSW-plus-real-client setup is good at finding: nothing was mocked away, so the real promise chain ran.

## Lint rules for tests

Two ESLint plugins know about tests: [@vitest/eslint-plugin](https://github.com/vitest-dev/eslint-plugin-vitest) catches mistakes such as focused or empty tests, and [eslint-plugin-testing-library](https://github.com/testing-library/eslint-plugin-testing-library) enforces Testing Library’s best practices, such as awaiting `findBy` queries and preferring `screen`.

```bash
npm i -D @vitest/eslint-plugin eslint-plugin-testing-library
```

Add one block to `eslint.config.js`, after the naming block from Part 2 (and import `vitest from '@vitest/eslint-plugin'` and `testingLibrary from 'eslint-plugin-testing-library'` at the top):

```js
{
  // Tests and test helpers: Vitest and Testing Library rules. A test is named
  // after the file it tests (usePosts.test.ts, EditPostForm.test.tsx), and
  // helpers are named after their export (renderWithProviders.tsx)
  files: ['src/**/*.test.{ts,tsx}', 'src/test/**/*.{ts,tsx}'],
  extends: [vitest.configs.recommended, testingLibrary.configs['flat/react']],
  rules: {
    'check-file/filename-naming-convention': [
      'error',
      { 'src/**/*.{ts,tsx}': '[a-zA-Z]*([a-zA-Z0-9])' },
      { ignoreMiddleExtensions: true },
    ],
    'react-refresh/only-export-components': 'off',
  },
},
```

The naming override matters because the Part 2 rule wants every `.tsx` file in PascalCase, which is right for components but wrong for `renderWithProviders.tsx` or a hook test written as `useSomething.test.tsx`. Inside tests and `src/test/`, a name may be camelCase or PascalCase, matching whatever it tests or exports; `cap_bad.test.ts` still fails. The `no-restricted-imports` guard from Part 2 needs no change: tests import `QueryClient` and `QueryClientProvider`, which it allows.

With this block, the testing-library plugin also flags a manual `cleanup()` call in the setup file. It is right: with `globals: true`, cleanup already happens automatically.

## Run it

```bash
npm run test:run       # 5 files, 8 tests, about 3 seconds
npm run test:coverage  # adds a coverage table per file
```

The coverage report is most useful per layer: hooks and factories should be near the top, while route files and `main.tsx` are wiring and are excluded on purpose.

## The project after Part 3

```
src/
├─ api/ …                                  # unchanged from Part 2
├─ features/posts/
│  ├─ components/
│  │  ├─ edit-post-form/
│  │  │  ├─ EditPostForm.tsx
│  │  │  ├─ EditPostForm.test.tsx          # component test
│  │  │  ├─ useEditPostForm.ts
│  │  │  ├─ …
│  │  │  └─ hooks/
│  │  │     ├─ useUpdatePost.ts
│  │  │     └─ useUpdatePost.test.ts      # hook test
│  │  └─ posts-page/
│  │     ├─ …
│  │     ├─ hooks/
│  │     │  ├─ usePosts.ts
│  │     │  └─ usePosts.test.ts           # hook test
│  │     └─ utilities/
│  │        ├─ capitalize.ts
│  │        └─ capitalize.test.ts         # unit test
│  ├─ posts.queries.ts
│  ├─ posts.queries.test.ts                # factory test
│  └─ …
└─ test/
   ├─ setup.ts
   ├─ server.ts
   ├─ apiUrl.ts
   ├─ renderWithProviders.tsx
   └─ handlers/posts.handlers.ts
```

## Sources

- Vitest: [Getting started](https://vitest.dev/guide/), [Configuring Vitest](https://vitest.dev/config/), [Mocking modules](https://vitest.dev/guide/mocking/modules) (`vi.mock`), [vi API](https://vitest.dev/api/vi) (`vi.hoisted`), [Coverage](https://vitest.dev/guide/coverage), [Features](https://vitest.dev/guide/features) (environment variables)
- Vite docs, [Getting started](https://vite.dev/guide/) (Vitest as the Vite-native test runner)
- Testing Library: [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/), [API: renderHook and cleanup](https://testing-library.com/docs/react-testing-library/api/), [user-event](https://testing-library.com/docs/user-event/intro/), [jest-dom](https://github.com/testing-library/jest-dom) (Vitest entry point)
- MSW: [Documentation](https://mswjs.io/docs/), [Node.js integration](https://mswjs.io/docs/integrations/node); `onUnhandledFrame` checked in the msw 3.0.11 package source (`SharedOptions`)
- TanStack Query: [Testing guide](https://tanstack.com/query/latest/docs/framework/react/guides/testing) (fresh client per test, retries off)
- TkDodo: [Testing React Query](https://tkdodo.eu/blog/testing-react-query), [Mastering Mutations in React Query](https://tkdodo.eu/blog/mastering-mutations-in-react-query) (why `mutate` avoids unhandled rejections)
- ESLint: [@vitest/eslint-plugin](https://github.com/vitest-dev/eslint-plugin-vitest), [eslint-plugin-testing-library](https://github.com/testing-library/eslint-plugin-testing-library)

All code in this part was run in the example project on 18 December 2026: 8 tests in 5 files pass, and type-check, lint and build are clean.
