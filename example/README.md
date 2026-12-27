# Developer guide

The rules for building an app on this stack. This guide is for people and AI agents alike: follow it for every change, and cite rules by number in reviews ("breaks C2").

Names in angle brackets are placeholders: `<Component>`, `<feature>` and `<resource>` stand for your own. Names such as `UserCard` are only illustrations. Facts about this particular app are in [About this app](#about-this-app); to reuse the guide in another project, replace that section.

Each rule says what catches a violation:

- **lint**: `npm run lint` fails.
- **types**: `npm run build` fails.
- **test**: `npm run test:run` fails.
- **i18n**: `npm run i18n:check` fails.
- **hook**: a Git hook rejects the commit or push. `npm install` sets the hooks up.
- **review**: no tool catches it. Check it yourself.

## Start the app

You need Node 22.22.2 or later in the 22 line, 24.15 or later in the 24 line, or 26 and up (jsdom, which runs the tests, sets the limit).

```bash
npm install
cp env.template .env   # once per clone
npm run dev            # http://localhost:5173
```

Git ignores `.env` and every `.env.*` file. [`env.template`](env.template) is the committed copy: it lists every variable and explains which files Vite reads for dev and build, and which one wins. When you add a variable, add it there and to `src/env.d.ts` in the same commit. `VITE_` values end up in the browser bundle, so never put a secret in one. `env.template` also explains where a secret key goes instead.

`npm run dev` and `npm run build` stop with an error if `VITE_API_URL` is missing. Tests don't read it from `.env`: their value is fixed under `test.env` in `vite.config.ts`.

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

Run all five. Every one must pass:

```bash
npm run lint
npm run build
npm run test:run
npm run i18n:check
npx prettier --check .
```

Then read your diff against the **review** rules. Fix the code, not the check: don't disable a lint rule, skip a test or loosen a type to get a pass. If a rule has to change, change this file in the same commit.

## Stack

Use what is here before adding a dependency.

| Job                      | Tool                                           |
| ------------------------ | ---------------------------------------------- |
| Build, language          | Vite, TypeScript, React 19 with React Compiler |
| Routing and URL state    | TanStack Router                                |
| Server state             | TanStack Query                                 |
| HTTP and validation      | ky, Zod 4                                      |
| Forms                    | TanStack Form                                  |
| Styling                  | Tailwind CSS v4, shadcn/ui                     |
| Translations             | i18next, react-i18next, i18next-cli            |
| Client state, rare cases | Zustand                                        |
| Tests                    | Vitest, Testing Library, MSW                   |

## Folder map

```text
__mocks__/zustand.ts     resets every store between tests
src/
├─ api/                  the server: client.ts, routes.ts, dtos/<resource>.dto.ts
├─ components/           components shared by features
│  ├─ layout/            the app shell
│  └─ ui/                shadcn/ui primitives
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

| What                      | Convention                                             | Example                                 |
| ------------------------- | ------------------------------------------------------ | --------------------------------------- |
| Folder                    | kebab-case                                             | `user-card/`                            |
| Component file            | PascalCase                                             | `UserCard.tsx`                          |
| Hook file                 | camelCase, starts with `use`                           | `useUserCard.ts`                        |
| Utility file              | camelCase, one function, in `utilities/`               | `utilities/formatDate.ts`               |
| Support file              | `<Component or feature>.<kind>.ts`                     | `UserCard.types.ts`, `users.queries.ts` |
| Test file                 | the tested file's name + `.test`                       | `useUserCard.test.ts`                   |
| Exported constant         | CONSTANT_CASE                                          | `PAGE_SIZE`                             |
| Query or mutation factory | camelCase, `<resource>Queries` / `<resource>Mutations` | `userQueries`, `userMutations`          |
| Reducer action            | what happened                                          | `toggled`, `cleared`                    |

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
- **N3.** Exported constants go in a `*.constants.ts` file. A constant used by one file may stay there, unexported. _(review)_
- **N4.** CONSTANT_CASE is for data, camelCase is for behavior. So the route table is `API_ROUTES`, but a query factory is `<resource>Queries`. _(review)_

## Components

Every component has its own folder with at least three files:

```text
<component>/
├─ <Component>.tsx        renders: calls use<Component>, returns JSX
├─ use<Component>.ts      decides: data, state, handlers, translated labels
├─ index.ts               export { <Component> } from './<Component>'
├─ <Component>.types.ts   (and other kinds, only when needed)
├─ hooks/                 hooks that use<Component> calls
└─ utilities/             plain functions it calls
```

- **C1.** Every component has its own hook, `use` + its name, even a pure layout one. Only `components/ui/` is exempt. _(review)_
- **C2.** A component calls that hook and no other: no `useState`, `useTranslation`, `useNavigate` or shared hooks. _(review; lint catches only React Query, `createContext`, Zustand and store imports)_
- **C3.** The hook returns data and functions, never JSX. _(review)_
- **C4.** `index.ts` is one line that exports only the component. Import a component through it from outside the folder, never from inside. _(review)_
- **C5.** Don't write `useMemo` or `useCallback`. React Compiler does it. _(review)_

## API and data

A request goes through these layers: `API_ROUTES` → DTO schema → factory → thin hook in `hooks/` → component hook.

- **D1.** Paths live in `src/api/routes.ts`, without a leading slash. Requests go through `api` from `src/api/client.ts`. _(review)_
- **D2.** Parse every response body with a DTO schema in `queryFn` or `mutationFn`, and parse request bodies before sending them. _(review)_
- **D3.** Only `*.queries.ts` and `*.mutations.ts` call `queryOptions` and `mutationOptions`. Only hooks in a `hooks/` folder call `useSuspenseQuery`, `useQuery` or `useMutation`. _(lint bans all of them everywhere except factories, `routes/` and `hooks/`; review the rest)_
- **D4.** Cache updates go in the mutation factory. Toasts and redirects go in the hook that wraps it, as callbacks passed to `mutate`, so they skip a screen the user has left. _(review)_
- **D5.** A query key contains everything the request depends on, and nothing else. _(review)_
- **D6.** Route loaders warm the cache with `ensureQueryData` and the same factory the hook uses. `loaderDeps` lists only what the query needs. _(review)_
- **D7.** Call `mutate`, not `mutateAsync`. React Query handles a failed request and shows it through `error`; no `.catch` needed. _(lint flags every `mutateAsync`)_
- **D8.** Use `mutateAsync` only when you need the promise: several mutations awaited together, or one that needs another's result. Catch the rejection where the call starts, and give the reason in the `eslint-disable-next-line no-restricted-syntax -- <why>` comment. Several writes from one action are one mutation whose `mutationFn` sends them together. _(review)_

## State

Go down the table and stop at the first row that fits:

| State                                                         | Where it lives           | Example                                                 |
| ------------------------------------------------------------- | ------------------------ | ------------------------------------------------------- |
| Server data                                                   | TanStack Query           | a list or a record from the API                         |
| Form input                                                    | TanStack Form            | the fields of an edit form                              |
| Anything the user chose: filters, sorting, paging, UI toggles | URL search params        | a search text, a sort order, an open panel, a view mode |
| Temporary, one component                                      | `useState` in its hook   | a search text while it's being typed                    |
| Temporary, several related actions                            | `useReducer` in its hook | selecting rows: toggle, select all, clear               |
| Shared by a subtree                                           | Context                  | selected rows, read by a toolbar and each row           |
| App-wide, not a user choice, pushed from code                 | Zustand                  | a queue of notifications                                |

- **S1.** If the user chose it, it goes in the URL. Validate it with a schema that has `.default()` and `.catch()`, or `.optional().catch(undefined)`, and strip defaults from the URL. _(review)_
- **S2.** UI toggles navigate with `replace: true`, so Back skips them. Changing a filter or sort goes back to the first page. _(review)_
- **S3.** Never copy server data into `useState`, context or a store. _(review)_
- **S4.** Create contexts only in `*.context.ts`. _(lint)_ Split state from dispatch, and read each through a hook that throws outside the provider. _(review)_
- **S5.** Import Zustand only in `*.store.ts`, and read a store only through hooks in `hooks/`. _(lint)_ Group actions in one `actions` object. _(review)_
- **S6.** Zustand is the last resort. Say in the pull request why no row above it fits. _(review)_

## Forms and translations

- **T1.** No text in JSX. The component hook calls `useTranslation` and returns finished strings. _(lint catches hardcoded text; review the rest)_
- **T2.** Keys nest at most three levels, use camelCase words without numbers or filler (`text`, `msg`), and don't repeat the namespace: `editForm.errors.titleTooShort`. _(test)_
- **T3.** Keys name the purpose, not the wording, and each place gets its own key. Only truly shared words go in `common`. _(review)_
- **T4.** Write keys as literals in `t()`, never as built strings. If a constant holds the key, for example in a list of menu links, add it to `preservePatterns` in `i18next.config.ts`. _(review)_
- **T5.** Every key exists in every language. Use `count` for plurals. _(i18n)_ A wrong key or placeholder is a type error. _(types)_
- **T6.** A schema with messages is a factory, `create<Component>Schema(t)`, built by `hooks/use<Component>Schema.ts`. _(review)_ Schema files never import the `i18n` instance. _(lint)_
- **T7.** Outside schemas, use the `i18n` instance only where hooks can't run, such as route loaders and pending or error components. _(review)_

## Testing

- **Q1.** A test sits next to the file it tests. No `__tests__` folders. _(review)_
- **Q2.** Put most tests on hooks, with `renderHook`. Use `renderWithProviders` for a component and `renderRoute('/<path>?<param>=<value>')` when the URL or a loader matters. _(review)_
- **Q3.** Fake the network with MSW, not by mocking `api`. A request without a handler fails the test. _(test)_
- **Q4.** Shared handlers go in `src/test/handlers/<resource>.handlers.ts`. Use `server.use()` for one test's special case, such as a 500. _(review)_
- **Q5.** Find elements by role or label and act through `user`. _(lint covers part of this)_
- **Q6.** A bug fix comes with a test that failed before it. _(review)_

## Git and review

**Branches** follow [Conventional Branch](https://conventionalbranch.org/).

| Branch type | For                                          |
| ----------- | -------------------------------------------- |
| `feature/`  | Something new                                |
| `bugfix/`   | A bug fix                                    |
| `hotfix/`   | An urgent fix for what is live               |
| `release/`  | Preparing a release: `release/v1.2.0`        |
| `chore/`    | Everything else: docs, dependencies, tooling |

- **G1.** Name a branch `<type>/<description>`, with a type from the table: `feature/user-search`. _(hook)_
- **G2.** Use lowercase letters and numbers, single hyphens between words, and dots only in versions. _(hook)_ If there is a ticket, put its number first: `feature/proj-123-user-search`. _(review)_
- **G3.** AI agents use the same types, not `claude/`, `ai/` or another tool's name. The type says what the work is, not who did it. _(hook)_
- **G4.** Work on a branch and merge through a pull request. Don't commit straight to `main`. _(review)_

**Commits** follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/): `<type>(<scope>): <description>`.

| Commit type   | For                                                       |
| ------------- | --------------------------------------------------------- |
| `feat`        | A new feature                                             |
| `fix`         | A bug fix                                                 |
| `docs`        | Documentation only                                        |
| `refactor`    | A code change that neither fixes a bug nor adds a feature |
| `perf`        | A performance improvement                                 |
| `test`        | Adding or correcting tests                                |
| `style`       | Formatting only                                           |
| `build`, `ci` | Build tools and dependencies, CI setup                    |
| `chore`       | Other work that doesn't touch the app or its tests        |
| `revert`      | Undoing an earlier commit                                 |

- **G5.** Start with a type from the table. _(hook)_ The scope is optional; use the feature's folder name: `feat(users): add search`. _(review)_
- **G6.** Start the description in lowercase and don't end it with a period. Keep every line within 100 characters. _(hook)_ One commit does one type of work; if two types fit, split it. _(review)_
- **G7.** Mark a breaking change with `!` before the colon or a `BREAKING CHANGE:` footer. Write pull request titles in the commit format too, so a squash merge keeps it. _(review)_

**Review comments** follow [Conventional Comments](https://conventionalcomments.org/): `<label> (<decoration>): <subject>`, then the reason.

| Label        | For                                                       |
| ------------ | --------------------------------------------------------- |
| `praise`     | Something done well. Leave at least one if you mean it    |
| `issue`      | A specific problem. Suggest a fix with it                 |
| `suggestion` | A proposed improvement, and why it's better               |
| `todo`       | A small change that is needed                             |
| `question`   | A possible concern you aren't sure about                  |
| `chore`      | A task to finish before merging, such as a checklist step |
| `nitpick`    | A matter of taste. Never blocks                           |
| `thought`    | An idea for later. Never blocks                           |
| `note`       | Something to be aware of. Never blocks                    |

```text
issue (blocking): this component calls useState (C2)

Move it to use<Component>, so the component only renders.
```

- **R1.** Start every review comment with a label from the table. _(review)_
- **R2.** Mark every `issue` and `suggestion` as `(blocking)` or `(non-blocking)`. _(review)_
- **R3.** Cite the rule a change breaks, by number. _(review)_
- **R4.** Say how to resolve the comment, group similar ones, and write about the code, not the person. _(review)_
- **R5.** Approve once the change clearly improves the code, even if it isn't perfect. Only blocking comments hold up a merge. _(review)_

## Recipes

**Start and finish a change**

1. Branch from an up-to-date `main`: `git switch -c feature/<description>`.
2. Commit in small steps, each with one type (G5, G6).
3. Run the checks under "Before you finish".
4. Push, and open a pull request with a title in the commit format (G7).
5. Resolve every blocking comment, then merge.

**Add a component**

1. Create `components/<component>/` with the component, its hook and `index.ts`.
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
3. If the page has search params, add a schema to `<feature>.schemas.ts` and its defaults to `<feature>.constants.ts`, then use both in the route.
4. If the page belongs in the menu, add it to the layout's list of links.
5. For a new namespace, load it in the route's loader and add it to `loadNamespaces` in `src/test/setup.ts`.

**Add a text**

1. Write `t('<area>.<purpose>', 'English text')` in the hook.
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
- Use `mutateAsync` and `.catch` where `mutate` would do (D7).
- Edit a generated file (F1).
- Turn off a check to make it pass, or skip a Git hook with `--no-verify`.

## Resources

The published standards and documentation behind the environment setup and the G and R rules. When you add a rule based on a source, list it here.

- **Branches:** [Conventional Branch](https://conventionalbranch.org/), the naming standard, including the AI agent prefixes G3 leaves out.
- **Commits:** [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/), the message format. [commitlint's conventional config](https://github.com/conventional-changelog/commitlint/tree/master/@commitlint/config-conventional), the types and limits the hook checks.
- **Reviews:** [Conventional Comments](https://conventionalcomments.org/), the labels and decorations, and its [communication guide](https://conventionalcomments.org/communication/). Google's [standard of code review](https://google.github.io/eng-practices/review/reviewer/standard.html) and [how to write review comments](https://google.github.io/eng-practices/review/reviewer/comments.html).
- **Environment variables:** Vite's [env variables and modes](https://vite.dev/guide/env-and-mode), the files, their priority and the `VITE_` prefix, and [configuring Vite](https://vite.dev/config/), for `loadEnv`, and [server options](https://vite.dev/config/server-options), for `server.proxy`. Vitest's [features guide](https://vitest.dev/guide/features), how tests load env variables.
- **Git hooks:** [husky](https://typicode.github.io/husky/get-started.html), which runs the checks in `.husky/`.

## About this app

This is the finished example from a [five-part article](../README.md). Each part explains the reasons behind a group of rules:

| Rules        | Article part                                          |
| ------------ | ----------------------------------------------------- |
| Setup, stack | [Part 1: Setup](../01-setup.md)                       |
| F, N, C, D   | [Part 2: Architecture](../02-architecture.md)         |
| Q            | [Part 3: Testing](../03-testing.md)                   |
| T            | [Part 4: Multi-language](../04-multi-language.md)     |
| S            | [Part 5: State management](../05-state-management.md) |

G and R have no article part. Their sources are under [Resources](#resources).

- The app is in the `example/` folder of the repository, so run every command there.
- The Git hooks are in `example/.husky/`, one level below the repository root, so the `prepare` script and `commit-msg` name the `example` folder. Drop it if the app is at the root.
- Commits made before the G rules don't follow them. Leave the history as it is.
- When a rule changes, update its article part in the same commit too.
- The API is [JSONPlaceholder](https://jsonplaceholder.typicode.com/). It accepts writes but doesn't save them, so a deleted record comes back after a refetch.
- There is no CI yet, so the checks run only when you run them.
- `components/ui/` holds simple stand-ins, not generated shadcn/ui components.
- `react-hook-form` and `@hookform/resolvers` are installed but unused. New forms use TanStack Form.
- `src/features/posts/` is the fullest example of these rules. Its edit form isn't on any route yet; only its tests render it.
