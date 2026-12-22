# Part 4: A multi-language app with i18next

[Part 1: Setup](01-setup.md), [Part 2: Architecture](02-architecture.md) and [Part 3: Testing](03-testing.md) built, structured and tested the example app. This part translates it. By the end the app speaks English and Polish, remembers the reader's choice, downloads only the language it shows, and fails the build when a key is mistyped or a translation is missing.

The stack:

- **i18next 27** with **react-i18next 18**, the most widely used i18n library for React.
- **i18next-browser-languagedetector** picks the language and remembers the choice in `localStorage`.
- **i18next-resources-to-backend** lazy-loads each language and namespace through a dynamic `import()`.
- **i18next-cli**, the official command-line tool, generates the TypeScript types and checks keys and translations in CI.

## Why this setup

**Detector or language in the URL?** We keep the language in `localStorage`, not in the path (`/en/posts`). For a client-rendered app that is simpler: no route changes, no redirects, and every link stays as it is. Putting the language in the URL mainly pays off for SEO, where each language needs its own crawlable address, and that usually means server rendering too. See “Alternative: language in the URL” at the end.

**String keys or the selector API?** i18next 26 added a selector API, `t($ => $.list.nextPage)`. We use classic string keys, `t('list.nextPage')`. They are what most code and documentation use, and with generated types they are just as safe: a mistyped key fails `tsc`.

**Bundled, not fetched from `public/`.** Translations live in `src/locales/` and are imported. Vite turns each JSON file into a small hashed chunk, so they are cached like the rest of the build and never go stale after a deploy.

## Install

```bash
npm install i18next react-i18next i18next-browser-languagedetector i18next-resources-to-backend
npm install -D i18next-cli
```

## Translation files

One folder per language, one JSON file per namespace. A namespace is a feature or an area of the app, so a page downloads only the translations it uses:

```text
src/locales/
├── en/
│   ├── common.json    # shared words: Save, Loading…
│   ├── home.json
│   ├── layout.json    # navigation, language switcher
│   └── posts.json
└── pl/
    └── … the same files
```

English is the primary language: its files are the source of truth for keys and types.

```json
// src/locales/en/posts.json
{
  "editForm": {
    "errors": {
      "titleTooLong": "Title must be at most {{max}} characters",
      "titleTooShort": "Title must be at least {{min}} characters"
    },
    "titleLabel": "Title"
  },
  "list": {
    "count_one": "Showing {{count}} post",
    "count_other": "Showing {{count}} posts",
    "nextPage": "Next page"
  }
}
```

The naming rules from Part 2 don’t need an exception here. ESLint only checks `.ts` and `.tsx` files, so a locale folder such as `pt-BR` never meets the kebab-case folder rule.

## Translation key rules

Keys outlive their wording. A designer rewords a button, a translator rewrites a sentence, and the key in the code stays the same. These rules keep keys readable and the files easy to scan:

1. **At most three levels of nesting inside a namespace.** The file is the feature, so the key only needs to say where and why: area, then group, then purpose. `editForm.errors.titleTooShort` is the deepest a key goes. Deeper trees are hard to scan, and every level adds work for translators and reviewers. If you need a fourth level, the area is too big: give it its own namespace.
2. **Name the purpose, not the wording.** `editForm.errors.titleTooShort`, not `titleMustBeAtLeast3Characters` (it breaks when the rule changes to 5) and not `error1` (it says nothing). Someone reading `t('list.nextPage')` should know what the text is for without opening the JSON.
3. **Don’t repeat the namespace.** Inside `posts.json`, write `list.nextPage`, not `posts.list.nextPage`. The namespace is already in the file name and in `useTranslation('posts')`.
4. **camelCase words, no numbers, no filler.** `text`, `msg`, `misc`, `temp` and numbered keys such as `label2` say nothing. Plural suffixes (`count_one`, `count_few`) are added by i18next, not by you.
5. **One key per place, even when the English text matches.** “Save” on a form and “Save” on a settings toggle can need different words in Polish. Only truly shared words, such as `common:save` and `common:loading`, go in `common`.

| Key | Verdict |
| --- | --- |
| `editForm.errors.titleTooShort` | Good: area, group, purpose |
| `list.nextPage` | Good: two levels are enough here |
| `editForm.errors.title.tooShort` | Too deep: four levels |
| `posts.list.nextPage` (in `posts.json`) | Repeats the namespace |
| `titleMustBeAtLeast3Characters` | Describes the wording, and has a number |
| `list.text1` | Vague and numbered |

Rules that are only written down get broken. A small Vitest test reads every translation file and checks them, so a bad key fails `npm run test:run` and CI:

```ts
// src/i18n/locales.test.ts
import { describe, expect, it } from 'vitest'

// Every translation file, keyed by path: '../locales/pl/posts.json'
const LOCALE_FILES = import.meta.glob<Record<string, unknown>>(
  '../locales/*/*.json',
  { eager: true, import: 'default' },
)

// Inside a namespace: area → group → purpose (editForm.errors.titleTooShort)
const MAX_KEY_DEPTH = 3

// camelCase, plus the plural suffix i18next adds: count_one, count_few
const KEY_SEGMENT_PATTERN = /^[a-z][a-zA-Z]*(_(zero|one|two|few|many|other))?$/

// Words that say nothing about where or why a text is used
const VAGUE_KEY_SEGMENTS = [
  'text',
  'txt',
  'string',
  'str',
  'msg',
  'misc',
  'other',
  'stuff',
  'temp',
  'tmp',
]

function collectKeyPaths(value: unknown, path: string[] = []): string[][] {
  if (typeof value !== 'object' || value === null) return [path]
  return Object.entries(value).flatMap(([key, child]) =>
    collectKeyPaths(child, [...path, key]),
  )
}

const keys = Object.entries(LOCALE_FILES).flatMap(([file, content]) =>
  collectKeyPaths(content).map((path) => ({
    file: file.replace('../locales/', ''),
    namespace: file.split('/').at(-1)?.replace('.json', ''),
    path,
    key: path.join('.'),
  })),
)

describe('translation keys', () => {
  it('nest at most three levels', () => {
    const tooDeep = keys
      .filter(({ path }) => path.length > MAX_KEY_DEPTH)
      .map(({ file, key }) => `${file}: ${key}`)

    expect(tooDeep).toEqual([])
  })

  it('are camelCase words, without numbers', () => {
    const malformed = keys
      .filter(({ path }) =>
        path.some((segment) => !KEY_SEGMENT_PATTERN.test(segment)),
      )
      .map(({ file, key }) => `${file}: ${key}`)

    expect(malformed).toEqual([])
  })

  it('use descriptive names', () => {
    const vague = keys
      .filter(({ path }) =>
        path.some((segment) =>
          VAGUE_KEY_SEGMENTS.includes(segment.replace(/_\w+$/, '')),
        ),
      )
      .map(({ file, key }) => `${file}: ${key}`)

    expect(vague).toEqual([])
  })

  it("don't repeat the namespace", () => {
    const repeated = keys
      .filter(({ namespace, path }) => path[0] === namespace)
      .map(({ file, key }) => `${file}: ${key}`)

    expect(repeated).toEqual([])
  })
})
```

Each check collects every offending key before it asserts, so one run lists them all, with the file:

```text
FAIL  src/i18n/locales.test.ts > translation keys > nest at most three levels
- []
+ [
+   "pl/posts.json: editForm.errors.title.tooShort",
+ ]
```

`import.meta.glob` is Vite’s, so Vitest supports it with no setup, and new languages and namespaces are picked up by themselves. Rules 2 and 5 still need a reviewer: the test catches the vague and the numbered names, not every bad one.

## Configure i18next

Settings that are data go in a constants file, as in Part 2:

```ts
// src/i18n/i18n.constants.ts
export const SUPPORTED_LANGUAGES = ['en', 'pl'] as const

export const DEFAULT_LANGUAGE = 'en'

export const DEFAULT_NAMESPACE = 'common'

export const LANGUAGE_STORAGE_KEY = 'language'

// Each language is listed in its own name, so a reader can always find theirs
export const LANGUAGE_NAMES = {
  en: 'English',
  pl: 'Polski',
} as const satisfies Record<(typeof SUPPORTED_LANGUAGES)[number], string>
```

The instance itself:

```ts
// src/i18n/i18n.ts
import i18n from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import resourcesToBackend from 'i18next-resources-to-backend'
import { initReactI18next } from 'react-i18next'
import {
  DEFAULT_LANGUAGE,
  DEFAULT_NAMESPACE,
  LANGUAGE_STORAGE_KEY,
  SUPPORTED_LANGUAGES,
} from './i18n.constants'

void i18n
  .use(LanguageDetector)
  // Vite turns this dynamic import into one small chunk per language and
  // namespace, so only what the current page needs is downloaded
  .use(
    resourcesToBackend(
      (language: string, namespace: string) =>
        import(`../locales/${language}/${namespace}.json`),
    ),
  )
  .use(initReactI18next)
  .init({
    supportedLngs: SUPPORTED_LANGUAGES,
    fallbackLng: DEFAULT_LANGUAGE,
    // pl-PL and en-GB load pl and en
    load: 'languageOnly',
    defaultNS: DEFAULT_NAMESPACE,
    ns: [DEFAULT_NAMESPACE],
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: LANGUAGE_STORAGE_KEY,
      caches: ['localStorage'],
    },
    // React already escapes what it renders
    interpolation: { escapeValue: false },
  })

// Screen readers, spell checkers and CSS :lang() read the page language
i18n.on('languageChanged', (language) => {
  document.documentElement.lang = language
})

export { i18n }
```

The detector looks in `localStorage` first, then at the browser’s languages, and falls back to English. Whatever the reader picks later is written back to `localStorage`.

Import the file once in `main.tsx`, and wrap the app in `Suspense`. `useTranslation` suspends until a namespace has loaded, and the first one arrives a moment after the app starts:

```tsx
// src/main.tsx (changes)
import { StrictMode, Suspense } from 'react'
import './i18n/i18n'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* useTranslation suspends until the first translations arrive */}
    <Suspense fallback={null}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </Suspense>
  </StrictMode>,
)
```

## Generated types

i18next can type-check every key and every interpolation variable, once it knows the shape of your translations. i18next-cli generates that from the English files. Its config sits at the project root:

```ts
// i18next.config.ts
import { defineConfig } from 'i18next-cli'

export default defineConfig({
  locales: ['en', 'pl'],
  extract: {
    input: ['src/**/*.{ts,tsx}'],
    ignore: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/routeTree.gen.ts'],
    output: 'src/locales/{{language}}/{{namespace}}.json',
    primaryLanguage: 'en',
    defaultNS: 'common',
    // Keys built in constants (NAV_LINKS) never appear in a t() call
    preservePatterns: ['layout:nav.*'],
  },
  types: {
    input: ['src/locales/en/*.json'],
    output: 'src/i18n/i18next.d.ts',
    resourcesFile: 'src/i18n/resources.d.ts',
  },
})
```

Add it to `include` in `tsconfig.node.json`, next to `vite.config.ts`, so the type-aware ESLint rules can read it.

`npx i18next-cli types` writes two files:

- `src/i18n/resources.d.ts` is regenerated on every run. Never edit it, and keep it out of ESLint and Prettier, like `routeTree.gen.ts`.
- `src/i18n/i18next.d.ts` is created once and then belongs to you. It plugs the resources into i18next:

```ts
// src/i18n/i18next.d.ts
import type Resources from './resources'

declare module 'i18next' {
  interface CustomTypeOptions {
    enableSelector: false
    defaultNS: 'common'
    resources: Resources
  }
}
```

Now a typo is a compile error. Both of these fail `tsc`:

```ts
t('list.nextPag') // no such key in the posts namespace
i18n.t('posts:editForm.errors.titleTooShort', { minimum: 3 }) // the text uses {{min}}
```

Generated files have to be ignored by the tools from Parts 1 and 3:

```js
// eslint.config.js
globalIgnores([
  'dist',
  'coverage',
  'src/routeTree.gen.ts',
  'src/i18n/resources.d.ts',
]),
```

```text
# .prettierignore
dist
coverage
src/routeTree.gen.ts
src/i18n/resources.d.ts
package-lock.json
```

`coverage` belongs in both lists as soon as you run `npm run test:coverage` from Part 3, because the HTML report is not formatted to your rules.

## Translating components

The component + hook pattern from Part 2 decides where translation happens: **the component hook calls `useTranslation` and returns ready-made strings**. Components stay dumb and never import react-i18next.

```ts
// src/features/posts/components/posts-page/usePostsPage.ts
import { getRouteApi } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { usePosts } from './hooks/usePosts'
import { capitalize } from './utilities/capitalize'

const route = getRouteApi('/posts')

export function usePostsPage() {
  const { t } = useTranslation('posts')
  const { page } = route.useSearch()
  const { data } = usePosts({ page })
  const posts = data.map((post) => ({ ...post, title: capitalize(post.title) }))

  return {
    posts,
    nextPage: page + 1,
    // Picks count_one, count_few, count_many or count_other for the language
    countLabel: t('list.count', { count: posts.length }),
    nextPageLabel: t('list.nextPage'),
  }
}
```

```tsx
// src/features/posts/components/posts-page/PostsPage.tsx
export function PostsPage() {
  const { posts, nextPage, countLabel, nextPageLabel } = usePostsPage()

  return (
    <>
      <p className="mb-2 text-sm text-gray-600">{countLabel}</p>
      {/* … the list from Part 2 … */}
      <Link to="/posts" search={{ page: nextPage }} className="underline">
        {nextPageLabel}
      </Link>
    </>
  )
}
```

A hook that needs two namespaces passes both. The first is the default, and keys from the other take a prefix:

```ts
// src/features/posts/components/edit-post-form/useEditPostForm.ts (changes)
const { t } = useTranslation(['posts', 'common'])
// …
return {
  form,
  handleSubmit,
  error,
  labels: {
    title: t('editForm.titleLabel'),
    save: t('common:save'),
  },
}
```

### Keys in constants

The navigation links from Part 2 are data, so they stay in `RootLayout.constants.ts`. They now hold translation keys instead of labels, and the hook translates them:

```ts
// src/components/layout/root-layout/RootLayout.constants.ts
// Labels are translation keys in the layout namespace, translated in useRootLayout
export const NAV_LINKS = [
  { to: '/', labelKey: 'nav.home' },
  { to: '/posts', labelKey: 'nav.posts' },
] as const
```

```ts
// src/components/layout/root-layout/useRootLayout.ts
import { useTranslation } from 'react-i18next'
import { NAV_LINKS } from './RootLayout.constants'

export function useRootLayout() {
  const { t } = useTranslation('layout')
  const navLinks = NAV_LINKS.map((link) => ({
    to: link.to,
    label: t(link.labelKey),
  }))

  return { navLinks }
}
```

`as const` keeps the keys as literal types, so `t(link.labelKey)` is still type-checked. The extractor can’t see these keys, because they never appear inside a `t()` call. That’s why the config lists them in `preservePatterns`. Without it, `extract` would delete them as unused.

## Plurals, dates and numbers

**Plurals** use `Intl.PluralRules`, so each language gets the forms its grammar needs. English has two (`_one`, `_other`). Polish has four:

```json
// src/locales/pl/posts.json (the list part)
"list": {
  "count_one": "Wyświetlono {{count}} post",
  "count_few": "Wyświetlono {{count}} posty",
  "count_many": "Wyświetlono {{count}} postów",
  "count_other": "Wyświetlono {{count}} posta",
  "nextPage": "Następna strona"
}
```

You always call `t('list.count', { count })`, and i18next picks the suffix: 1 post, 3 posty, 5 postów, 22 posty. In Polish `_other` covers fractions. `extract` adds the right suffixes for each language for you.

**Dates and numbers** use the `Intl` formatters built into i18next, with options written in the translation itself:

```json
// src/locales/en/home.json
{
  "title": "Hello, modern React!",
  "today": "Today is {{date, datetime(dateStyle: long)}}"
}
```

```ts
// src/features/home/components/home-page/useHomePage.ts
import { useTranslation } from 'react-i18next'

export function useHomePage() {
  const { t } = useTranslation('home')

  return {
    title: t('title'),
    // Intl.DateTimeFormat under the hood, in the current language
    today: t('today', { date: new Date() }),
  }
}
```

That renders “Today is December 18, 2026” in English and “Dzisiaj jest 18 grudnia 2026” in Polish. Numbers work the same way: `{{price, currency(EUR)}}` gives “12,50 €” in Polish, and `{{count, number}}` groups digits the local way.

## The language switcher

The switcher is a shared component, so it lives in `src/components/` and follows the component + hook pattern:

```text
src/components/language-switcher/
├── LanguageSwitcher.tsx
├── LanguageSwitcher.test.tsx
├── useLanguageSwitcher.ts
└── index.ts
```

```ts
// src/components/language-switcher/useLanguageSwitcher.ts
import type { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { LANGUAGE_NAMES, SUPPORTED_LANGUAGES } from '@/i18n/i18n.constants'

export function useLanguageSwitcher() {
  const { t, i18n } = useTranslation('layout')

  const languages = SUPPORTED_LANGUAGES.map((code) => ({
    code,
    name: LANGUAGE_NAMES[code],
  }))

  // The detector caches the choice in localStorage
  const handleChange = (e: ChangeEvent<HTMLSelectElement>) => {
    void i18n.changeLanguage(e.target.value)
  }

  return {
    label: t('languageSwitcher.label'),
    languages,
    currentLanguage: i18n.resolvedLanguage,
    handleChange,
  }
}
```

```tsx
// src/components/language-switcher/LanguageSwitcher.tsx
import { useLanguageSwitcher } from './useLanguageSwitcher'

export function LanguageSwitcher() {
  const { label, languages, currentLanguage, handleChange } =
    useLanguageSwitcher()

  return (
    <select
      aria-label={label}
      value={currentLanguage}
      onChange={handleChange}
      className="rounded-md border px-2 py-1"
    >
      {languages.map((language) => (
        <option key={language.code} value={language.code} lang={language.code}>
          {language.name}
        </option>
      ))}
    </select>
  )
}
```

`RootLayout` renders `<LanguageSwitcher />` at the end of the nav. Changing the language re-renders every component that uses `useTranslation`. If the new language’s namespaces aren’t loaded yet, they are fetched first.

## Router integration

A route that needs a namespace can load it in its loader, in parallel with its data. The page then renders with both ready and never suspends on its own:

```tsx
// src/routes/posts.tsx (changes)
import { i18n } from '@/i18n/i18n'

export const Route = createFileRoute('/posts')({
  validateSearch: postsSearchSchema,
  loaderDeps: ({ search }) => ({ page: search.page }),
  // Fetch the posts and the posts translations in parallel, before the
  // component renders (and on link hover)
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(postQueries.list(deps)),
      i18n.loadNamespaces('posts'),
    ])
  },
  // Rendered fresh each time, so i18n.t uses the current language
  pendingComponent: () => <p>{i18n.t('loading')}</p>,
  errorComponent: ({ error }) => (
    <p role="alert">
      {error instanceof Error ? error.message : i18n.t('somethingWentWrong')}
    </p>
  ),
  component: PostsPage,
})
```

Because `defaultPreload: 'intent'` is on, hovering the Posts link downloads the posts translations along with the data.

## Translated validation messages

Part 2’s form schema has its messages hard-coded in English. Zod schemas live in `.schemas.ts` files, outside React, so they can’t call `useTranslation` themselves. The fix is a small split that follows the component + hook pattern: **the schema file exports a factory that takes `t`, and a schema hook calls the factory.**

The factory keeps each message key right next to the rule it describes:

```ts
// src/features/posts/components/edit-post-form/EditPostForm.schemas.ts
import type { TFunction } from 'i18next'
import { z } from 'zod'

const TITLE_MIN_LENGTH = 3
const TITLE_MAX_LENGTH = 120

// A factory, not a ready schema: the caller passes `t`, so the schema never
// reaches for the global i18n instance. Keys sit next to the rules they
// describe and are type-checked, placeholders included
export function createEditPostFormSchema(t: TFunction<'posts'>) {
  return z.object({
    title: z
      .string()
      .min(TITLE_MIN_LENGTH, {
        error: t('editForm.errors.titleTooShort', { min: TITLE_MIN_LENGTH }),
      })
      .max(TITLE_MAX_LENGTH, {
        error: t('editForm.errors.titleTooLong', { max: TITLE_MAX_LENGTH }),
      }),
  })
}
```

`TFunction<'posts'>` ties the factory to the posts namespace. A wrong key or a wrong placeholder (`{ minimum: 3 }` instead of `{ min: 3 }`) fails `tsc`, and the extractor still finds the keys, because they are ordinary `t()` calls. The number in the message and the number in the rule come from the same constant, so they can’t drift apart.

The form values type now comes from the factory’s return type:

```ts
// src/features/posts/components/edit-post-form/EditPostForm.types.ts (changes)
import type { createEditPostFormSchema } from './EditPostForm.schemas'

export type EditPostFormValues = z.infer<
  ReturnType<typeof createEditPostFormSchema>
>
```

The schema hook lives in the component’s `hooks/` folder, next to `useUpdatePost`, and is named `use<Component>Schema`:

```ts
// src/features/posts/components/edit-post-form/hooks/useEditPostFormSchema.ts
import { useTranslation } from 'react-i18next'
import { createEditPostFormSchema } from '../EditPostForm.schemas'

// `t` changes when the language changes, so the schema is rebuilt with the
// new messages. The React Compiler memoizes the rest of the time
export function useEditPostFormSchema() {
  const { t } = useTranslation('posts')

  return createEditPostFormSchema(t)
}
```

The component hook composes it like any other hook. One more effect makes a message that is already on screen switch language at once. Without it, the message stays in the old language until the next keystroke:

```ts
// src/features/posts/components/edit-post-form/useEditPostForm.ts
import { useEffect, type FormEvent } from 'react'
import { useForm } from '@tanstack/react-form'
import { useTranslation } from 'react-i18next'
import type { EditPostFormProps } from './EditPostForm.types'
import { useEditPostFormSchema } from './hooks/useEditPostFormSchema'
import { useUpdatePost } from './hooks/useUpdatePost'

export function useEditPostForm({ post }: EditPostFormProps) {
  const { t } = useTranslation(['posts', 'common'])
  const schema = useEditPostFormSchema()
  const { updatePost, isPending, error } = useUpdatePost()

  const form = useForm({
    defaultValues: { title: post.title },
    validators: { onChange: schema },
    // mutate returns at once, so the form's isSubmitting would end at once
    // too: the Save button follows the mutation's isPending instead
    onSubmit: ({ value }) => updatePost({ id: post.id, ...value }),
  })

  // A new schema means a new language: re-run validation so messages already
  // on screen switch too. Valid forms are left alone
  useEffect(() => {
    if (!form.state.isValid) void form.validate('change')
  }, [schema, form])

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    void form.handleSubmit()
  }

  return {
    form,
    handleSubmit,
    isPending,
    error,
    labels: {
      title: t('editForm.titleLabel'),
      save: t('common:save'),
    },
  }
}
```

Use `form.validate('change')`, not `form.validateAllFields('change')`. The schema is a form-level validator, and `validateAllFields` only runs field-level ones, so the old message would stay. The component test below caught this.

**Prefer React Hook Form?** The schema hook works the same way. `trigger` re-checks only the fields that currently show an error:

```ts
// useEditPostForm.ts, React Hook Form version
import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import type { EditPostFormProps, EditPostFormValues } from './EditPostForm.types'
import { useEditPostFormSchema } from './hooks/useEditPostFormSchema'
import { useUpdatePost } from './hooks/useUpdatePost'

export function useEditPostForm({ post }: EditPostFormProps) {
  const schema = useEditPostFormSchema()
  const { updatePost, isPending, error } = useUpdatePost()
  const form = useForm<EditPostFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { title: post.title },
  })

  // A new schema means a new language: re-check only the fields that show
  // an error, so their messages switch too
  useEffect(() => {
    const fields = Object.keys(
      form.formState.errors,
    ) as (keyof EditPostFormValues)[]
    if (fields.length > 0) void form.trigger(fields)
  }, [schema, form])

  const onSubmit = form.handleSubmit((values) =>
    updatePost({ id: post.id, ...values }),
  )

  return {
    register: form.register,
    onSubmit,
    formState: form.formState,
    isPending,
    error,
  }
}
```

### Keep schemas away from the global instance

A schema could import the `i18n` instance and call `i18n.t` directly. That works, but it hides a dependency, ties the schema to whichever language is active, and makes the schema harder to test. A lint rule keeps it out. Move the React Query paths from Part 2 into a constant first, because a later ESLint block replaces a rule’s options for the files it matches, and schemas must keep both restrictions:

```js
// eslint.config.js (changes)
// Data access goes through *.queries.ts / *.mutations.ts and hooks/
const REACT_QUERY_RESTRICTED_PATHS = [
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
]

// The Part 2 block now uses { paths: REACT_QUERY_RESTRICTED_PATHS }, and this
// block goes after it:
{
  // Schemas get `t` from their hook (use<Component>Schema), never from the
  // global i18n instance. Repeats the React Query paths above, because a
  // later block replaces a rule's options for the files it matches
  files: ['src/**/*.schemas.ts'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        paths: [
          ...REACT_QUERY_RESTRICTED_PATHS,
          {
            name: '@/i18n/i18n',
            message:
              'Take `t` as a parameter and build the schema in a use<Component>Schema hook.',
          },
        ],
      },
    ],
  },
},
```

Route files are not affected. `routes/posts.tsx` still uses `i18n.t` in its `pendingComponent`, where no hook is available.

### Testing the schema and the language switch

Because the factory takes `t`, a schema test needs no rendering and no global language switch. `getFixedT` gives a `t` for any language:

```ts
// src/features/posts/components/edit-post-form/EditPostForm.schemas.test.ts
import { beforeAll, describe, expect, it } from 'vitest'
import { i18n } from '@/i18n/i18n'
import { createEditPostFormSchema } from './EditPostForm.schemas'

describe('createEditPostFormSchema', () => {
  beforeAll(() => i18n.loadLanguages('pl'))

  it('accepts a valid title', () => {
    const schema = createEditPostFormSchema(i18n.getFixedT('en', 'posts'))

    expect(schema.safeParse({ title: 'A good title' }).success).toBe(true)
  })

  it.each([
    ['en', 'Title must be at least 3 characters'],
    ['pl', 'Tytuł musi mieć co najmniej 3 znaki'],
  ])('rejects a short title in %s', (language, message) => {
    const schema = createEditPostFormSchema(i18n.getFixedT(language, 'posts'))

    const result = schema.safeParse({ title: 'Hi' })

    expect(result.error?.issues[0]?.message).toBe(message)
  })
})
```

The edit form test from Part 3 gets one more case: an error on screen, then a language change. Add `afterEach(() => i18n.changeLanguage('en'))` to the `describe` block so the next test starts in English:

```tsx
// src/features/posts/components/edit-post-form/EditPostForm.test.tsx (new test)
it('translates a visible error when the language changes', async () => {
  const { user } = renderWithProviders(<EditPostForm post={post} />)

  await user.clear(screen.getByLabelText('Title'))
  await user.type(screen.getByLabelText('Title'), 'Hi')
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Title must be at least 3 characters',
  )

  await act(() => i18n.changeLanguage('pl'))

  await vi.waitFor(() =>
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Tytuł musi mieć co najmniej 3 znaki',
    ),
  )
})
```

For Zod’s own default messages, the ones you don’t override, Zod ships locales: `z.config(pl())` switches them.

## Keeping translations in sync

i18next-cli also keeps code and translation files in step. Add these scripts:

```json
// package.json (scripts)
"lint": "eslint . && i18next-cli lint",
"i18n:extract": "i18next-cli extract --with-types",
"i18n:types": "i18next-cli types",
"i18n:check": "i18next-cli extract --ci --dry-run && i18next-cli types --ci && i18next-cli status"
```

- **`i18n:extract`** scans the code for keys, adds new ones to every language, removes unused ones, and regenerates the types.
- **`i18n:types`** regenerates the types alone.
- **`lint`** now also runs `i18next-cli lint`, which flags text left in JSX without `t()`. `<p>Hardcoded text</p>` fails with `Found hardcoded string: "Hardcoded text"`.
- **`i18n:check`** is for CI. It fails if the translation files or the types are out of date, and `status` fails if any language is missing a translation.

The everyday flow for a new text:

1. Write the key with an English default: `t('list.empty', 'No posts yet')`. `tsc` complains until the next step, which is a useful reminder.
2. Run `npm run i18n:extract`. The key lands in `en/posts.json` with the default, in `pl/posts.json` empty, and in the types.
3. Translate the empty values. Until you do, `i18n:check` fails with `pl: 93% (14/15 keys) — 1 untranslated`.

## Tests

The Part 3 tests find elements by their English text: `getByLabelText('Title')`, the “Save” button, the validation message. They keep working if the test setup fixes the language and loads every namespace before any test runs:

```ts
// src/test/setup.ts
import '@testing-library/jest-dom/vitest'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { i18n } from '@/i18n/i18n'
import { server } from './server'

beforeAll(async () => {
  // Fail any test that hits an endpoint without a handler
  server.listen({ onUnhandledFrame: 'error' })
  // Tests run in English, whatever the machine's language, with every
  // namespace loaded up front so no component suspends
  await i18n.changeLanguage('en')
  await i18n.loadNamespaces(['common', 'home', 'layout', 'posts'])
})
afterEach(() => server.resetHandlers())
afterAll(() => server.close())
```

The tests use the real translation files, not mocks, so a missing English text fails a test too.

The switcher test changes the language like a user would:

```tsx
// src/components/language-switcher/LanguageSwitcher.test.tsx
import { screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { i18n } from '@/i18n/i18n'
import { renderWithProviders } from '@/test/renderWithProviders'
import { LanguageSwitcher } from './LanguageSwitcher'

describe('LanguageSwitcher', () => {
  afterEach(() => i18n.changeLanguage('en'))

  it('switches the app language', async () => {
    const { user } = renderWithProviders(<LanguageSwitcher />)

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Language' }),
      'pl',
    )

    expect(await screen.findByRole('combobox', { name: 'Język' })).toHaveValue(
      'pl',
    )
    expect(document.documentElement).toHaveAttribute('lang', 'pl')
    expect(localStorage.getItem('language')).toBe('pl')
  })
})
```

Plural rules are worth a test of their own, because a missing form only shows up for certain numbers. `getFixedT` translates in a given language without switching the app:

```ts
// src/i18n/i18n.test.ts
import { beforeAll, describe, expect, it } from 'vitest'
import { i18n } from './i18n'

describe('i18n plurals', () => {
  beforeAll(() => i18n.loadLanguages('pl'))

  it.each([
    [1, 'Showing 1 post'],
    [5, 'Showing 5 posts'],
  ])('English: %i', (count, expected) => {
    expect(i18n.getFixedT('en', 'posts')('list.count', { count })).toBe(
      expected,
    )
  })

  // Polish has four plural forms; Intl.PluralRules picks the right one
  it.each([
    [1, 'Wyświetlono 1 post'],
    [3, 'Wyświetlono 3 posty'],
    [5, 'Wyświetlono 5 postów'],
    [22, 'Wyświetlono 22 posty'],
  ])('Polish: %d', (count, expected) => {
    expect(i18n.getFixedT('pl', 'posts')('list.count', { count })).toBe(
      expected,
    )
  })
})
```

## Bundle size

i18next, react-i18next and the two plugins add about 21 kB gzipped. With them, the main chunk passes Vite’s 500 kB warning. Splitting the libraries into their own chunks fixes the warning and helps caching, because an app deploy no longer changes the vendor files:

```ts
// vite.config.ts (inside defineConfig)
build: {
  rolldownOptions: {
    output: {
      // Long-lived vendor chunks: an app deploy doesn't invalidate them
      codeSplitting: {
        groups: [
          {
            name: 'react',
            test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
          },
          { name: 'tanstack', test: /node_modules[\\/]@tanstack[\\/]/ },
          {
            name: 'i18n',
            test: /node_modules[\\/](i18next|react-i18next|i18next-[^\\/]+)[\\/]/,
          },
        ],
      },
    },
  },
},
```

The build then shows each translation file as its own tiny chunk (`posts-….js`, 0.3 kB), and the largest chunk drops to 218 kB.

## Alternative: language in the URL

If search engines must index every language, put the language in the path: an optional `{-$lang}` segment in TanStack Router, so `/posts` stays English and `/pl/posts` is Polish. The route’s `beforeLoad` calls `i18n.changeLanguage(params.lang ?? 'en')`, the switcher navigates instead of calling `changeLanguage`, and the detector moves to `order: ['path', …]` or goes away. Everything else in this part stays the same: namespaces, types, plurals, and tests.

## Wrap-up

The project after Part 4 (new files only):

```text
i18next.config.ts
src/
├── i18n/
│   ├── i18n.ts
│   ├── i18n.constants.ts
│   ├── i18n.test.ts          # plural rules
│   ├── locales.test.ts       # translation key rules
│   ├── i18next.d.ts          # created once, then yours
│   └── resources.d.ts        # generated, do not edit
├── locales/
│   ├── en/ common.json · home.json · layout.json · posts.json
│   └── pl/ common.json · home.json · layout.json · posts.json
├── components/
│   └── language-switcher/
│       ├── LanguageSwitcher.tsx
│       ├── LanguageSwitcher.test.tsx
│       ├── useLanguageSwitcher.ts
│       └── index.ts
└── features/posts/components/edit-post-form/
    ├── EditPostForm.schemas.ts        # now createEditPostFormSchema(t)
    ├── EditPostForm.schemas.test.ts
    └── hooks/
        └── useEditPostFormSchema.ts   # useTranslation + the factory
```

The rules this part adds:

- Components never call `useTranslation`. The component hook does and returns strings.
- Translation keys nest at most three levels, name the purpose rather than the wording, and are checked by `locales.test.ts`.
- Constants hold keys, not text. Preserve keys the extractor can’t see.
- Schemas are factories that take `t`. A `use<Component>Schema` hook in `hooks/` builds them, and a lint rule keeps the global `i18n` instance out of `*.schemas.ts`.
- Generated types are never edited by hand, and CI fails when they or the translations fall behind.

## Sources

- i18next: [TypeScript](https://www.i18next.com/overview/typescript#custom-type-options) (generated types, `CustomTypeOptions`, selector API), [Configuration options](https://www.i18next.com/overview/configuration-options#languages-namespaces-resources), [Interpolation](https://www.i18next.com/translation-function/interpolation), [Formatting](https://www.i18next.com/translation-function/formatting), [Plurals](https://www.i18next.com/translation-function/plurals#special-zero), [Add or load translations](https://www.i18next.com/how-to/add-or-load-translations) (`resources-to-backend` with a dynamic import), [API: getFixedT](https://www.i18next.com/overview/api#getfixedt), [Best practices](https://www.i18next.com/principles/best-practices) (name keys semantically), [Namespaces](https://www.i18next.com/principles/namespaces)
- react-i18next: [useTranslation](https://www.i18next.com/react/latest/usetranslation-hook) (suspense, several namespaces), [Migrating v17 to v18](https://react.i18next.com/latest/migrating-v17-to-v18)
- i18next-cli: [Overview and commands](https://www.i18next.com/cli), [Configuration](https://www.i18next.com/cli/configuration), [CI and watch](https://www.i18next.com/cli/guides/ci-and-watch), [Repository](https://github.com/i18next/i18next-cli)
- Plugins: [i18next-browser-languagedetector](https://github.com/i18next/i18next-browser-languagedetector), [i18next-resources-to-backend](https://github.com/i18next/i18next-resources-to-backend)
- Zod: [Customizing errors](https://zod.dev/error-customization) (error functions, built-in locales)
- Rolldown: [output.codeSplitting](https://rolldown.rs/reference/OutputOptions.codeSplitting)
- Forms: [TanStack Form validation guide](https://tanstack.com/form/latest/docs/framework/react/guides/validation) (form-level validators), [React Hook Form](https://react-hook-form.com) (`trigger`, `zodResolver`)
- Vite: [Glob import](https://vite.dev/guide/features#glob-import) (`import.meta.glob`, used by the key rules test)

*Verified on December 18, 2026 in the example project with i18next 27.2, react-i18next 18.0, i18next-cli 1.99, i18next-browser-languagedetector 8.3 and i18next-resources-to-backend 1.3: `tsc`, ESLint, `i18next-cli lint`, Prettier, the build, `i18n:check` and 23 tests pass. The key rules test was checked against deliberately broken keys, the schema lint rule against a schema that imports the i18n instance, and the React Hook Form variant against the same language-switch test.*
