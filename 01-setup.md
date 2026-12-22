# Starting a new React app in 2026: a custom modern stack

December 2026 · Artur

**A five-part series.** Part 1 (this article) sets up the project: Vite, TypeScript, routing, data fetching, styling, linting and formatting. [Part 2: Architecture](02-architecture.md) builds the app’s architecture on top of it: the API layer, query and mutation factories, forms, and the naming conventions that keep it all consistent. [Part 3: Testing](03-testing.md) tests it with Vitest, Testing Library and MSW. [Part 4: Multi-language](04-multi-language.md) translates it with i18next and generated types. [Part 5: State management](05-state-management.md) decides where each piece of state lives: the URL, useState, useReducer, context, or Zustand. All five parts share one example project.

## Start with the React team’s advice, then build your own

If you open react.dev and ask how to start a new project, the answer is clear: “If you want to build a new app or website with React, we recommend starting with a framework.” Next.js, React Router v7 and Expo are the headline options, with TanStack Start and RedwoodSDK listed as up-and-coming.

The same page also says when a framework is not the right fit: when your app has constraints frameworks don’t serve well, when you prefer to build your own framework, or when you want to learn how the pieces fit. A dashboard behind a login, an internal tool, or a SPA that talks to an existing backend often falls into the first bucket. There is no SEO to win from server rendering, and you already have an API.

For that case, the React docs have a dedicated guide, *Build a React App from Scratch*. It tells you to pick a build tool (Vite is first on the list), then choose a router, a data-fetching library, and a code-splitting and rendering strategy. This article makes those choices for you, using only tools the React docs or their own maintainers recommend.

## The stack at a glance

| Concern | Tool | Why this one |
| --- | --- | --- |
| Build tool and dev server | [Vite](https://vite.dev) 8 | First build tool named in the React docs; instant HMR, Rolldown-powered builds |
| Language | TypeScript | Types flow end to end, from route params to query results |
| Rendering optimisation | [React Compiler](https://react.dev/learn/react-compiler) 1.0 | Automatic memoization, so you stop writing `useMemo` and `useCallback` by hand |
| Routing | [TanStack Router](https://tanstack.com/router) | Listed in the React docs; fully type-safe routes, search params and loaders, automatic code splitting |
| Server state | [TanStack Query](https://tanstack.com/query) | Listed in the React docs for REST-style APIs; caching, deduping, background refetching |
| HTTP client | [ky](https://github.com/sindresorhus/ky) | A small layer over native `fetch`: base URL, JSON helpers, hooks for auth headers, errors on non-2xx responses |
| Validation | [Zod](https://zod.dev) 4 | One schema language for URL search params and forms; implements Standard Schema, so the router and form library take it without adapters |
| Forms | [TanStack Form](https://tanstack.com/form) (or React Hook Form) | Type-safe fields that validate against the same Zod schemas |
| Styling | [Tailwind CSS](https://tailwindcss.com) v4 | Utility-first CSS with a first-party Vite plugin and zero config files |
| Components | [shadcn/ui](https://ui.shadcn.com) | Accessible components copied into your repo, so you own and edit the code |
| Linting | ESLint + typescript-eslint, React Hooks, React Refresh, TanStack plugins | The rule sets each library’s maintainers recommend |
| Formatting | Prettier + prettier-plugin-tailwindcss | One formatting style, plus automatic Tailwind class ordering |

Versions in this article were current on 17 December 2026: Vite 8.4, React 19.3, TanStack Router 1.171, TanStack Query 5.108, Tailwind CSS 4.3, ESLint 10.17. Commands use npm; swap in `pnpm`, `yarn` or `bun` if you prefer.

## Step 1: Scaffold with Vite, TypeScript and React Compiler

`create-vite` now ships a template with React Compiler already wired in. We also pass `--eslint`, because Vite’s React templates default to Oxlint, and the React and TanStack lint rules we want live in ESLint plugins (more on that in Step 5).

```bash
npm create vite@latest my-app -- --template react-compiler-ts --eslint
cd my-app
npm install
npm run dev
```

You get a working app on `http://localhost:5173` with:

- **React 19** and **TypeScript**, split into `tsconfig.app.json` (your code) and `tsconfig.node.json` (`vite.config.ts`).
- **`@vitejs/plugin-react` 6**, which uses Oxc instead of Babel for the regular JSX transform.
- **React Compiler**, added back through `@rolldown/plugin-babel` with the `reactCompilerPreset()` from the React plugin.
- **ESLint 10** with a flat config that already includes `typescript-eslint`, `eslint-plugin-react-hooks` and `eslint-plugin-react-refresh`.

The generated `vite.config.ts` looks like this:

```ts
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] })
  ],
})
```

**Why React Compiler?** It reached 1.0 in October 2025 and the React team recommends it for new apps. It memoizes components and values at build time, so you can drop most `useMemo`, `useCallback` and `React.memo` calls. The trade-off is a slower dev server and build, because Babel runs on every file. If that hurts, the plugin-react README describes an experimental native (Rust) compiler you can enable with `react({ compiler: true })` instead.

**A note on TypeScript versions.** The default `react-ts` template now installs TypeScript 7, the native Go port. When you pick `--eslint`, `create-vite` pins TypeScript to `~6.0.3`, because `typescript-eslint` does not support TypeScript 7 yet. TypeScript 6 also enables `strict` by default, so you don’t need to add it.

One small tweak: the scaffold includes a demo `App.tsx` and `App.css`. Delete both; the router will take over rendering in the next step.

## Step 2: Routing with TanStack Router

TanStack Router gives you routes whose paths, params, search params and loader data are all type-checked. With its Vite plugin you get file-based routing and automatic route-level code splitting, which is exactly what the React docs ask you to set up yourself.

Install the router, its devtools and the Vite plugin:

```bash
npm i @tanstack/react-router @tanstack/react-router-devtools
npm i -D @tanstack/router-plugin
```

Add the plugin to `vite.config.ts`. It must come **before** the React plugin:

```ts
import { tanstackRouter } from '@tanstack/router-plugin/vite'

export default defineConfig({
  plugins: [
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    react(),
    babel({ presets: [reactCompilerPreset()] }),
  ],
})
```

The plugin watches `src/routes` and generates `src/routeTree.gen.ts` on every change. Commit that file, but never edit it by hand.

Create the root route in `src/routes/__root.tsx`. Route files in this project only wire things together; the components they render live in their own folders, following the component + hook pattern explained in Part 2. `createRootRouteWithContext` lets every route read typed context; we’ll put the query client there in Step 3:

```tsx
import type { QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext } from '@tanstack/react-router'
import { RootLayout } from '@/components/layout/root-layout'

interface RouterContext {
  queryClient: QueryClient
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
})
```

The layout lives in `src/components/layout/root-layout/`, as four files. The nav links never change at runtime, so they are constants. They go in `RootLayout.constants.ts`, named in CONSTANT\_CASE:

```ts
export const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/posts', label: 'Posts' },
] as const
```

The hook, `useRootLayout.ts`, hands them to the component:

```ts
import { NAV_LINKS } from './RootLayout.constants'

export function useRootLayout() {
  return { navLinks: NAV_LINKS }
}
```

The component, `RootLayout.tsx`, renders it:

```tsx
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { Link, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { useRootLayout } from './useRootLayout'

export function RootLayout() {
  const { navLinks } = useRootLayout()

  return (
    <>
      <nav className="flex gap-4 border-b p-4">
        {navLinks.map((link) => (
          <Link key={link.to} to={link.to} className="[&.active]:font-bold">
            {link.label}
          </Link>
        ))}
      </nav>
      <main className="p-4">
        <Outlet />
      </main>
      <ReactQueryDevtools buttonPosition="bottom-left" />
      <TanStackRouterDevtools position="bottom-right" />
    </>
  )
}
```

And `index.ts` is the folder’s public entry point:

```ts
export { RootLayout } from './RootLayout'
```

The `as const` on `NAV_LINKS` keeps each `to` as a literal type, so the router still type-checks every link.

Then the home page route, `src/routes/index.tsx`:

```tsx
import { createFileRoute } from '@tanstack/react-router'
import { HomePage } from '@/features/home/components/home-page'

export const Route = createFileRoute('/')({
  component: HomePage,
})
```

Its component folder, `src/features/home/components/home-page/`, holds `useHomePage.ts`, `HomePage.tsx` and `index.ts`:

```ts
// useHomePage.ts
export function useHomePage() {
  return { title: 'Hello, modern React!' }
}
```

```tsx
// HomePage.tsx
import { useHomePage } from './useHomePage'

export function HomePage() {
  const { title } = useHomePage()

  return <h1 className="text-2xl font-semibold">{title}</h1>
}
```

```ts
// index.ts
export { HomePage } from './HomePage'
```

You don’t need to type the `'/'` path yourself: create an empty file and the plugin fills in the boilerplate. Typos in `<Link to>` are now compile errors, because the router knows every route.

The last piece, `main.tsx`, creates the router and registers its type. We’ll write it together with the query client in the next step.

## Step 3: Server state with TanStack Query

TanStack Query owns everything that comes from your API: caching, deduping, retries, background refetching and invalidation. The router owns *when* data starts loading. Together they follow the React docs’ advice to fetch in route loaders and avoid request waterfalls. Dominik Dorfmeister (TkDodo) describes the pattern in [React Query meets React Router](https://tkdodo.eu/blog/react-query-meets-react-router), quoting Ryan Florence: the router is about *when*, the data library is about *what*. The ideas carry straight over to TanStack Router.

```bash
npm i @tanstack/react-query @tanstack/react-query-devtools
```

Now write `src/main.tsx`. One `QueryClient` is created, given to React through `QueryClientProvider`, and passed into the router context so loaders can use it:

```tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, createRouter } from '@tanstack/react-router'
import { routeTree } from './routeTree.gen'
import './index.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 60_000 },
  },
})

const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: 'intent',
  // Let TanStack Query decide when data is stale
  defaultPreloadStaleTime: 0,
  scrollRestoration: true,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
```

Three settings matter here. `defaultPreload: 'intent'` starts loading a route’s code and data when the user hovers a link. `defaultPreloadStaleTime: 0` hands cache decisions to TanStack Query instead of the router’s own cache. The `declare module` block is what makes every `Link`, `useParams` and `useSearch` call type-safe.

That is all the setup TanStack Query needs. The API client, the query and mutation factories, and the first real data-driven page come in [Part 2: Architecture](02-architecture.md).

## Step 4: Styling with Tailwind CSS v4 and shadcn/ui

Tailwind CSS v4 needs no `tailwind.config.js` and no PostCSS setup: one Vite plugin and one CSS import. shadcn/ui then copies accessible, Tailwind-styled components straight into your repo, so you own and can change every line.

### Tailwind CSS

```bash
npm i tailwindcss @tailwindcss/vite
```

Replace the whole contents of `src/index.css` with:

```css
@import 'tailwindcss';
```

### Path alias

shadcn/ui imports with an `@/` alias, so teach both TypeScript and Vite about it. Add `paths` to `compilerOptions` in **both** `tsconfig.json` and `tsconfig.app.json` (the shadcn CLI reads the root file, the compiler reads the app file):

```json
{
  "compilerOptions": {
    "paths": { "@/*": ["./src/*"] }
  }
}
```

Older guides also add `"baseUrl": "."`. TypeScript 6 deprecates `baseUrl`, and `paths` works without it.

Now the final `vite.config.ts`, with the Tailwind plugin and the alias:

```ts
import path from 'node:path'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    // Must come before the React plugin
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
})
```

### shadcn/ui

Run the initializer in the project root:

```bash
npx shadcn@latest init
```

The CLI asks two main questions. **Base** picks the headless primitives under the components: Radix UI or Base UI. **Preset** picks the visual style (Nova, Vega, Maia and others: icon set, font, radius and colours). It then writes `components.json`, adds theme CSS variables to `src/index.css`, creates the `cn()` helper in `src/lib/utils.ts`, and installs its dependencies. If you’d rather design the preset visually, build it at [ui.shadcn.com/create](https://ui.shadcn.com/create) and copy the generated `init --preset …` command.

Add components as you need them:

```bash
npx shadcn@latest add button card
```

```tsx
import { Button } from '@/components/ui/button'

<Button onClick={() => refetch()}>Refresh</Button>
```

The files land in `src/components/ui`. They are yours: edit the variants, rename props, or delete what you don’t use.

## Step 5: Linting and formatting

The goal is a split of responsibilities: ESLint finds bugs, Prettier decides how code looks, and neither fights the other. Every rule set below is the one its maintainers recommend.

| Package | What it catches | Recommended by |
| --- | --- | --- |
| `@eslint/js` | Core JavaScript mistakes | ESLint |
| `typescript-eslint` (`recommendedTypeChecked`) | Unsafe `any`, floating promises, misused async | typescript-eslint, Vite template README |
| `eslint-plugin-react-hooks` (`recommended`) | Rules of Hooks, missing effect deps, and the React Compiler rules (`purity`, `refs`, `set-state-in-render` and more) | React team |
| `eslint-plugin-react-refresh` | Exports that break Fast Refresh | Vite template |
| `@tanstack/eslint-plugin-query` | Unstable query keys, missing deps in `queryKey` | TanStack Query docs |
| `@tanstack/eslint-plugin-router` | Wrong property order in `createFileRoute` that breaks type inference | TanStack Router docs |
| `eslint-config-prettier` | Turns off style rules that clash with Prettier | Prettier docs |

The first four came with the template. Install the rest, plus Prettier and its Tailwind plugin:

```bash
npm i -D @tanstack/eslint-plugin-query @tanstack/eslint-plugin-router \
  eslint-config-prettier prettier prettier-plugin-tailwindcss
```

### ESLint

Replace `eslint.config.js`:

```js
import js from '@eslint/js'
import pluginQuery from '@tanstack/eslint-plugin-query'
import pluginRouter from '@tanstack/eslint-plugin-router'
import eslintConfigPrettier from 'eslint-config-prettier/flat'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default defineConfig([
  globalIgnores(['dist', 'src/routeTree.gen.ts']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommendedTypeChecked,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
      pluginQuery.configs['flat/recommended'],
      pluginRouter.configs['flat/recommended'],
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    // Route files export `Route`; shadcn/ui files export variants next to components
    files: ['src/routes/**/*.tsx', 'src/components/ui/**/*.tsx'],
    rules: {
      'react-refresh/only-export-components': 'off',
    },
  },
  // Must be last: turns off rules that conflict with Prettier
  eslintConfigPrettier,
])
```

Two choices are worth explaining. `recommendedTypeChecked` with `projectService: true` lets ESLint use your real types; the Vite template README recommends it for production apps. For even more rules, swap in `strictTypeChecked`. The `react-refresh` override is needed because every route file exports a `Route` object next to its component, which that rule would otherwise flag.

### Prettier

Create `.prettierrc`:

```json
{
  "semi": false,
  "singleQuote": true,
  "plugins": ["prettier-plugin-tailwindcss"],
  "tailwindStylesheet": "./src/index.css",
  "tailwindFunctions": ["cn", "cva"]
}
```

`prettier-plugin-tailwindcss` sorts class names into Tailwind’s recommended order. With v4 it reads your theme from `tailwindStylesheet`, and `tailwindFunctions` makes it sort classes inside shadcn’s `cn()` and `cva()` calls too. If you add other Prettier plugins, keep this one last. The `semi` and `singleQuote` values are taste; pick yours and move on.

Create `.prettierignore`:

```
dist
src/routeTree.gen.ts
package-lock.json
```

### Scripts and editor

Add these to `package.json`:

```json
"scripts": {
  "dev": "vite",
  "build": "tsc -b && vite build",
  "preview": "vite preview",
  "typecheck": "tsc -b",
  "lint": "eslint .",
  "format": "prettier --write .",
  "format:check": "prettier --check ."
}
```

In VS Code, install the ESLint, Prettier and Tailwind CSS IntelliSense extensions and turn on format on save. In CI, run `typecheck`, `lint` and `format:check`.

### What about Oxlint?

In the current version (9.4), `create-vite`’s React templates default to [Oxlint](https://oxc.rs), a Rust linter that is much faster than ESLint and works with TypeScript 7. It ships React and TypeScript rules, including `rules-of-hooks`. We chose ESLint because the React Compiler rules and both TanStack plugins are ESLint plugins first. If speed matters more on your team, start from the default template and add those plugins through Oxlint’s JS plugin support, or run Oxlint for fast feedback and ESLint in CI.

## Wrap-up

After five steps you have a SPA that type-checks its routes end to end, prefetches on hover, splits code per route, and lints and formats itself. Next, [Part 2: Architecture](02-architecture.md) builds the API layer, the data layer and the conventions on top of it. At the end of Part 1 the project looks like this:

```
my-app/
├─ src/
│  ├─ components/
│  │  ├─ layout/root-layout/
│  │  │  ├─ RootLayout.tsx
│  │  │  ├─ useRootLayout.ts
│  │  │  ├─ RootLayout.constants.ts       # NAV_LINKS
│  │  │  └─ index.ts
│  │  └─ ui/                             # shadcn/ui (generated, kebab-case)
│  ├─ features/home/components/home-page/
│  │  ├─ HomePage.tsx
│  │  ├─ useHomePage.ts
│  │  └─ index.ts
│  ├─ lib/utils.ts                       # cn() helper from shadcn
│  ├─ routes/                            # wiring only
│  │  ├─ __root.tsx
│  │  └─ index.tsx                       # /
│  ├─ routeTree.gen.ts                   # generated, do not edit
│  ├─ index.css                          # Tailwind + theme variables
│  └─ main.tsx                           # QueryClient + router
├─ components.json
├─ eslint.config.js
├─ .prettierrc
└─ vite.config.ts
```

Run `npm run typecheck && npm run lint && npm run build` and you should see a clean result with separate chunks for each route.

**When to switch to a framework.** This stack is client-rendered. If you later need server rendering for SEO, streaming, or server functions, you don’t have to start over: [TanStack Start](https://tanstack.com/start) is built on the same TanStack Router and Vite, so routes, loaders and queries carry over. The React docs list it among the up-and-coming frameworks.

**Want a shortcut?** `create-vite` also offers a “TanStack Router” option that hands off to the TanStack CLI (`npx @tanstack/cli@latest create my-app --framework react --router-only`). It is quicker, but doing it by hand once shows you what every file is for.

## Sources

- React docs: [Creating a React App](https://react.dev/learn/creating-a-react-app), [Build a React App from Scratch](https://react.dev/learn/build-a-react-app-from-scratch), [React Compiler installation](https://react.dev/learn/react-compiler/installation), [React Compiler v1.0 announcement](https://react.dev/blog/2025/10/07/react-compiler-1)
- [eslint-plugin-react-hooks README](https://github.com/facebook/react/blob/main/packages/eslint-plugin-react-hooks/README.md)
- [@vitejs/plugin-react README](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md); `create-vite` 9.4.1 templates (checked by scaffolding a project)
- TanStack Router: [Installation with Vite](https://tanstack.com/router/latest/docs/framework/react/installation/with-vite), [ESLint plugin](https://tanstack.com/router/latest/docs/eslint/eslint-plugin-router)
- TanStack Query: [Installation](https://tanstack.com/query/latest/docs/framework/react/installation)
- shadcn/ui: [Vite installation](https://ui.shadcn.com/docs/installation/vite)
- [prettier-plugin-tailwindcss](https://github.com/tailwindlabs/prettier-plugin-tailwindcss)
- TkDodo: [React Query meets React Router](https://tkdodo.eu/blog/react-query-meets-react-router)

All code in Steps 1 to 5 was built, type-checked and linted in a fresh project on 17 December 2026, except `shadcn init`, which needs network access to ui.shadcn.com.
