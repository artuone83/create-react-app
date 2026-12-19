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
        { paths: REACT_QUERY_RESTRICTED_PATHS },
      ],
    },
  },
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
  // Must be last: turns off rules that conflict with Prettier
  eslintConfigPrettier,
])
