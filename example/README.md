# Example project: developer guide

The app built in the [five-part article](../README.md), and the rules for changing it. This guide is for people and AI agents alike: follow it for every change, and cite rules by number in reviews ("breaks C2").

Each rule says what catches a violation:

- **lint**: `npm run lint` fails.
- **types**: `npm run build` fails.
- **test**: `npm run test:run` fails.
- **i18n**: `npm run i18n:check` fails.
- **review**: no tool catches it. Check it yourself.

## Start the app

You need Node 22.22.2 or later in the 22 line, 24.15 or later in the 24 line, or 26 and up (jsdom, which runs the tests, sets the limit).

```bash
cd example
npm install
npm run dev          # http://localhost:5173
```

The API is [JSONPlaceholder](https://jsonplaceholder.typicode.com/), set as `VITE_API_URL` in `.env`. It accepts writes but doesn't save them, so a deleted post comes back after a refetch. `.env` is committed and `VITE_` values end up in the browser bundle, so never put a secret there. Put local overrides in `.env.local`, which Git ignores.

| Command                             | What it does                                                           |
| ----------------------------------- | ---------------------------------------------------------------------- |
| `npm run dev`                       | Dev server; also regenerates `src/routeTree.gen.ts` when routes change |
| `npm run build`                     | Type-check, then build to `dist/`                                      |
| `npm run preview`                   | Serve the build                                                        |
| `npm run lint`                      | ESLint, then a check for untranslated text                             |
| `npm run test` / `npm run test:run` | Tests in watch mode / once                                             |
| `npm run test:coverage`             | Tests with a coverage report                                           |
| `npm run i18n:extract`              | Add new translation keys, remove unused ones, regenerate types         |
| `npm run i18n:types`                | Regenerate the translation types only                                  |
| `npm run i18n:check`                | Fail if translations or their types are out of date                    |
| `npx prettier --write .`            | Format everything                                                      |

## Before you finish

There is no CI yet, so run all five. Every one must pass:

```bash
npm run lint
npm run build
npm run test:run
npm run i18n:check
npx prettier --check .
```

Then read your diff against the **review** rules. Fix the code, not the check: don't disable a lint rule, skip a test or loosen a type to get a pass. If a rule has to change, change this file and the article part in the same commit.

## Stack

Use what is here before adding a dependency.

| Job                      | Tool                                                                   |
| ------------------------ | ---------------------------------------------------------------------- |
| Build, language          | Vite, TypeScript, React 19 with React Compiler                         |
| Routing and URL state    | TanStack Router                                                        |
| Server state             | TanStack Query                                                         |
| HTTP and validation      | ky, Zod 4                                                              |
| Forms                    | TanStack Form (`react-hook-form` is installed but unused)              |
| Styling                  | Tailwind CSS v4; `components/ui/` holds simple stand-ins for shadcn/ui |
| Translations             | i18next, react-i18next, i18next-cli                                    |
| Client state, rare cases | Zustand                                                                |
| Tests                    | Vitest, Testing Library, MSW                                           |

## Folder map

```text
__mocks__/zustand.ts     resets every store between tests
src/
├─ api/                  the server: client.ts, routes.ts, dtos/<resource>.dto.ts
├─ components/           components shared by features
│  ├─ layout/            the app shell
│  └─ ui/                shadcn/ui-style primitives
├─ features/<feature>/   components/, hooks/ and <feature>.<kind>.ts files
├─ hooks/                hooks shared by features
├─ i18n/                 i18next setup and types
├─ locales/<language>/   one JSON file per namespace
├─ routes/               file-based routes, kept thin
├─ stores/               Zustand stores
└─ test/                 test setup, render helpers, MSW handlers
```

- **F1.** Never edit `src/routeTree.gen.ts` or `src/i18n/resources.d.ts`. Tools generate them. _(review)_
- **F2.** Code lives at the lowest level all its callers can reach: the component folder, then the feature, then `src/`. Move it up when a second component or feature needs it, not before. _(review)_
- **F3.** Import with the `@/` alias across folders and with relative paths inside a component folder. _(review)_
- **F4.** Routes connect the URL, loaders and a page component. Markup and logic belong in the feature. _(review)_

## Naming

A file is named after what it exports.

| What                      | Convention                               | Example                                     |
| ------------------------- | ---------------------------------------- | ------------------------------------------- |
| Folder                    | kebab-case                               | `edit-post-form/`                           |
| Component file            | PascalCase                               | `EditPostForm.tsx`                          |
| Hook file                 | camelCase, starts with `use`             | `usePosts.ts`                               |
| Utility file              | camelCase, one function, in `utilities/` | `utilities/capitalize.ts`                   |
| Support file              | `<Component or feature>.<kind>.ts`       | `EditPostForm.types.ts`, `posts.queries.ts` |
| Test file                 | the tested file's name + `.test`         | `usePosts.test.ts`                          |
| Exported constant         | CONSTANT_CASE                            | `POSTS_PAGE_SIZE`                           |
| Query or mutation factory | camelCase                                | `postQueries`, `postMutations`              |
| Reducer action            | what happened                            | `toggled`, `cleared`                        |

| Kind            | Holds                                                                     |
| --------------- | ------------------------------------------------------------------------- |
| `.constants.ts` | Values that never change at runtime                                       |
| `.schemas.ts`   | Zod schemas for the UI: forms and search params                           |
| `.types.ts`     | Types that aren't part of the API: props, filters, variables              |
| `.dto.ts`       | API request and response schemas and their types, only in `src/api/dtos/` |
| `.queries.ts`   | `queryOptions` factories: everything a feature reads                      |
| `.mutations.ts` | `mutationOptions` factories: everything a feature writes                  |
| `.reducer.ts`   | A pure reducer                                                            |
| `.context.ts`   | React contexts                                                            |
| `.store.ts`     | A Zustand store                                                           |

- **N1.** Folder and file names follow the first table. `routes/` follows TanStack Router and `components/ui/` follows shadcn/ui instead. _(lint)_
- **N2.** Top-level constants in `*.constants.ts` and `src/api/routes.ts` are CONSTANT_CASE. _(lint)_
- **N3.** Exported constants go in a `*.constants.ts` file. A constant used by one file may stay there, unexported, like `TOAST_DURATION_MS`. _(review)_
- **N4.** CONSTANT_CASE is for data, camelCase is for behavior. That's why it's `API_ROUTES` but `postQueries`. _(review)_

## Components

Every component has its own folder with at least three files:

```text
edit-post-form/
├─ EditPostForm.tsx       renders: calls useEditPostForm, returns JSX
├─ useEditPostForm.ts     decides: data, state, handlers, translated labels
├─ index.ts               export { EditPostForm } from './EditPostForm'
├─ EditPostForm.types.ts  (and other kinds, only when needed)
├─ hooks/                 hooks that useEditPostForm calls
└─ utilities/             plain functions it calls
```

- **C1.** Every component has its own hook, `use` + its name, even a pure layout one. Only `components/ui/` is exempt. _(review)_
- **C2.** A component calls that hook and no other: no `useState`, `useTranslation`, `useNavigate` or shared hooks. _(review; lint catches only React Query, `createContext`, Zustand and store imports)_
- **C3.** The hook returns data and functions, never JSX. _(review)_
- **C4.** `index.ts` is one line that exports only the component. Import a component through it from outside the folder, never from inside. _(review)_
- **C5.** Don't write `useMemo` or `useCallback`. React Compiler does it. _(review)_

More: [Part 2: Architecture](../02-architecture.md).

## API and data

A request goes through these layers: `API_ROUTES` → DTO schema → factory → thin hook in `hooks/` → component hook.

- **D1.** Paths live in `src/api/routes.ts`, without a leading slash. Requests go through `api` from `src/api/client.ts`. _(review)_
- **D2.** Parse every response body with a DTO schema in `queryFn` or `mutationFn`, and parse request bodies before sending them. _(review)_
- **D3.** Only `*.queries.ts` and `*.mutations.ts` call `queryOptions` and `mutationOptions`. Only hooks in a `hooks/` folder call `useSuspenseQuery`, `useQuery` or `useMutation`. _(lint bans all of them everywhere except factories, `routes/` and `hooks/`; review the rest)_
- **D4.** Cache updates go in the mutation factory. Toasts and redirects go in the hook that wraps it. _(review)_
- **D5.** A query key contains everything the request depends on, and nothing else. _(review)_
- **D6.** Route loaders warm the cache with `ensureQueryData` and the same factory the hook uses. `loaderDeps` lists only what the query needs. _(review)_
- **D7.** Handle a rejected `mutateAsync` where the UI starts it, with `.catch(() => undefined)` if the error is already on screen. _(review)_

More: [Part 2: The API layer](../02-architecture.md#the-api-layer).

## State

Go down the table and stop at the first row that fits:

| State                                                         | Where it lives           | Example                                      |
| ------------------------------------------------------------- | ------------------------ | -------------------------------------------- |
| Server data                                                   | TanStack Query           | the posts list                               |
| Form input                                                    | TanStack Form            | the edit post form                           |
| Anything the user chose: filters, sorting, paging, UI toggles | URL search params        | `q`, `sort`, `expanded`, `density`           |
| Temporary, one component                                      | `useState` in its hook   | the search text while typing                 |
| Temporary, several related actions                            | `useReducer` in its hook | the post selection                           |
| Shared by a subtree                                           | Context                  | the selection, read by the bar and each item |
| App-wide, not a user choice, pushed from code                 | Zustand                  | the toast queue                              |

- **S1.** If the user chose it, it goes in the URL. Validate it with a schema that has `.default()` and `.catch()`, or `.optional().catch(undefined)`, and strip defaults from the URL. _(review)_
- **S2.** UI toggles navigate with `replace: true`, so Back skips them. Changing a filter or sort resets `page` to 1. _(review)_
- **S3.** Never copy server data into `useState`, context or a store. _(review)_
- **S4.** Create contexts only in `*.context.ts`. _(lint)_ Split state from dispatch, and read each through a hook that throws outside the provider. _(review)_
- **S5.** Import Zustand only in `*.store.ts`, and read a store only through hooks in `hooks/`. _(lint)_ Group actions in one `actions` object. _(review)_
- **S6.** Zustand is the last resort. Say in the pull request why no row above it fits. _(review)_

More: [Part 5: State management](../05-state-management.md).

## Forms and translations

- **T1.** No text in JSX. The component hook calls `useTranslation` and returns finished strings. _(lint catches hardcoded text; review the rest)_
- **T2.** Keys nest at most three levels, use camelCase words without numbers or filler (`text`, `msg`), and don't repeat the namespace: `editForm.errors.titleTooShort`. _(test)_
- **T3.** Keys name the purpose, not the wording, and each place gets its own key. Only truly shared words go in `common`. _(review)_
- **T4.** Write keys as literals in `t()`, never as built strings. If a constant holds the key, as `NAV_LINKS` does, add it to `preservePatterns` in `i18next.config.ts`. _(review)_
- **T5.** Every key exists in every language. Use `count` for plurals. _(i18n)_ A wrong key or placeholder is a type error. _(types)_
- **T6.** A schema with messages is a factory, `create<Component>Schema(t)`, built by `hooks/use<Component>Schema.ts`. _(review)_ Schema files never import the `i18n` instance. _(lint)_
- **T7.** Outside schemas, use the `i18n` instance only where hooks can't run, such as route loaders and pending or error components. _(review)_

`EditPostForm` is the model for a form. No route shows it yet; its tests render it.

More: [Part 4: Multi-language](../04-multi-language.md).

## Testing

- **Q1.** A test sits next to the file it tests. No `__tests__` folders. _(review)_
- **Q2.** Put most tests on hooks, with `renderHook`. Use `renderWithProviders` for a component and `renderRoute('/posts?q=x')` when the URL or a loader matters. _(review)_
- **Q3.** Fake the network with MSW, not by mocking `api`. A request without a handler fails the test. _(test)_
- **Q4.** Shared handlers go in `src/test/handlers/<resource>.handlers.ts`. Use `server.use()` for one test's special case, such as a 500. _(review)_
- **Q5.** Find elements by role or label and act through `user`. _(lint covers part of this)_
- **Q6.** A bug fix comes with a test that failed before it. _(review)_

More: [Part 3: Testing](../03-testing.md).

## Recipes

**Add a component**

1. Create `components/<name>/` with the component, its hook and `index.ts`.
2. Put its text in the hook with `t()`, then follow "Add a text".
3. Test the hook or the component.

**Add an endpoint**

1. Add the path to `API_ROUTES` and the schemas to `src/api/dtos/<resource>.dto.ts`.
2. Add it to the feature's `*.queries.ts` or `*.mutations.ts`.
3. Wrap it in a hook in the `hooks/` folder of the component that uses it.
4. Add an MSW handler. Register a new handler file in `src/test/server.ts`.

**Add a feature with a page**

1. Create `src/features/<feature>/components/<feature>-page/`.
2. Add `src/routes/<path>.tsx`, then run `npm run dev` once: the build type-checks before it regenerates the route tree, so a new route fails without this.
3. If the page has search params, add a schema and defaults, as in `posts.schemas.ts`.
4. Add the page to `NAV_LINKS` if it belongs in the menu.
5. For a new namespace, load it in the route's loader and add it to `loadNamespaces` in `src/test/setup.ts`.

**Add a text**

1. Write `t('list.empty', 'No posts yet')` in the hook.
2. Run `npm run i18n:extract`, then fill in the empty values in the other languages.

**Add a language**

1. Add its code to `SUPPORTED_LANGUAGES` and its name to `LANGUAGE_NAMES` in `src/i18n/i18n.constants.ts`.
2. Add the code to `locales` in `i18next.config.ts`.
3. Run `npm run i18n:extract` and translate the new files.

## Never do this

- Call `useState`, `useTranslation` or a shared hook in a `.tsx` component (C2).
- Keep a filter, sort order or toggle in `useState` or Zustand (S1).
- Copy query data into state (S3).
- Export a second thing from a component's `index.ts` (C4).
- Update the cache in a component hook, or show a toast from a factory (D4).
- Edit a generated file (F1).
- Turn off a check to make it pass.
