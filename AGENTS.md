# AGENTS.md

PRD.md is the source of truth. Read it before every task.

## Commands

- `npm install` — install dependencies
- `npm run dev` — dev server at http://localhost:5173
- `npx tsc -b` — typecheck
- `npm run lint` — ESLint
- `npm test` — Vitest (once it is added)
- `npm run build` — production build (also typechecks)

## Workflow

- Before writing code, give a short plan (files to create or change, types, risks) and wait for "go".
- One task per step. Suggest a clear commit message, e.g. `feat: add deck CRUD`. Never `update` or `final`.
- A step is done only when typecheck, lint, tests and build all pass.

## Project structure

- `src/types.ts` — shared types
- `src/logic/` — pure functions (Leitner, session, cloze, filters, quiz, validation).
  No React, no localStorage, no `Date.now()` inside; `now` is a parameter.
- `src/storage/` — localStorage read/write only
- `src/state/` — React context and hooks
- `src/pages/`, `src/components/` — UI only; they call logic functions and never re-implement them

## Rules (never do)

1. No `any`, no `as` casts (only `as const`), no `@ts-ignore` / `@ts-expect-error`, no non-null `!`.
   Parse unknown data with type guards.
2. Never change the Leitner table in PRD.md or the tests to make them pass. Fix the code.
3. No new dependency without asking me first and giving the reason.
4. Never store derived data in state (filtered lists, due counts, session stats). Compute it from source data.
5. Every timer or event listener created in `useEffect` must have a cleanup.
   Timers use a deadline timestamp, not counted ticks.
6. An answer can be recorded only once per card (guard double clicks and click + timeout at the same moment).
7. Don't edit PRD.md or AGENTS.md unless I ask.
8. UI text is Persian with `dir="rtl"`. No duplicated code; extract shared components and functions.

## Agent's repeated mistakes

- Step 3: ConfirmDialog called onCancel when it was closed programmatically after a confirm
  (the native `close` event). Found in Step 5, when it wiped the import success message.
  Fix: the dialog is controlled only by `open`; only Esc (`cancel` event) calls onCancel.
  Rule: native <dialog> events must not trigger app actions twice.
- Step 2: an unused variable in a test broke lint; it was only caught because lint runs before "done".
