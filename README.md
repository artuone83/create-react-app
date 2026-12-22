# Starting a new React app in 2026: a custom modern stack

A five-part series on building a React single-page app on a custom stack, following the react.dev guidance for building without a framework: Vite, TypeScript, TanStack Router, TanStack Query, Tailwind CSS, shadcn/ui, Zod, TanStack Form, Vitest, MSW, i18next and Zustand.

| Part | What it covers |
| --- | --- |
| [Part 1: Setup](01-setup.md) | Vite with TypeScript and the React Compiler, TanStack Router, TanStack Query, Tailwind CSS v4, shadcn/ui, ESLint and Prettier |
| [Part 2: Architecture](02-architecture.md) | Naming conventions, the component + hook pattern, the API layer with ky and Zod DTOs, query and mutation factories, forms |
| [Part 3: Testing](03-testing.md) | Vitest, Testing Library and MSW: testing utilities, hooks and components, plus test lint rules |
| [Part 4: Multi-language](04-multi-language.md) | i18next with generated types, lazy-loaded translations, plurals, translated validation messages, translation key rules |
| [Part 5: State management](05-state-management.md) | Where state lives: URL search params for every user choice, useState and useReducer in component hooks, context for a subtree, Zustand for the niche cases |

All five parts build one example project. Every code sample was checked in it; Part 5 on December 22, 2026.

The finished code is in [`example/`](example/).
