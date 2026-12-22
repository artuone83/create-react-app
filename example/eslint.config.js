import js from '@eslint/js'
import pluginQuery from '@tanstack/eslint-plugin-query'
import pluginRouter from '@tanstack/eslint-plugin-router'
import vitest from '@vitest/eslint-plugin'
import checkFile from 'eslint-plugin-check-file'
import testingLibrary from 'eslint-plugin-testing-library'
import eslintConfigPrettier from 'eslint-config-prettier/flat'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'
import globals from 'globals'
import tseslint from 'typescript-eslint'

// Import boundaries. In flat config the last block that matches a file decides
// a rule's options, so each kind of file gets one block with its full list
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

export default defineConfig([
  globalIgnores([
    'dist',
    'coverage',
    'src/routeTree.gen.ts',
    'src/i18n/resources.d.ts',
  ]),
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
          'src/**/*.@(constants|schemas|types|queries|mutations|dto|reducer|context|store).ts':
            '[a-zA-Z]*([a-zA-Z0-9])',
          // Everything else is named after its export: useRootLayout.ts, capitalize.ts
          'src/**/!(*.constants|*.schemas|*.types|*.queries|*.mutations|*.dto|*.reducer|*.context|*.store).ts':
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
  // mutate by default: React Query handles its errors, and callbacks passed
  // to it skip unmounted screens. mutateAsync only when you need the promise;
  // say why in the disable comment
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "MemberExpression[property.name='mutateAsync']",
          message:
            "Use mutate with onSuccess/onError callbacks. mutateAsync only when you need the promise (several mutations awaited together, or one needs another's result): add `// eslint-disable-next-line no-restricted-syntax -- <why>`.",
        },
      ],
    },
  },
  // Must be last: turns off rules that conflict with Prettier
  eslintConfigPrettier,
])
