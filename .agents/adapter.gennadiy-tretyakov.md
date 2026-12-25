# Agent adapter — Gennadiy Tretyakov

| | |
|---|---|
| Developer | **Gennadiy Tretyakov** |
| Telegram | [@gena1337](https://t.me/gena1337) |
| Email | [gennadi.tretyakov@gmail.com](mailto:gennadi.tretyakov@gmail.com) |
| GitHub | [neew-gen](https://github.com/neew-gen) |

Questions about this file or about how I work with AI agents? Message me on Telegram or by email.
Planning to work on this project? Message me too: I will add my rules and workflow to the repository, so your agent can use them.

## What this file is

I keep my agent rules and skills in one personal set, `~/.agents`, and bring it to every project I work on.
This adapter is the only link between that set and this repository: it tells my agent which skills to use here
and what is specific to this project. Nothing else needs to be installed.

**Other contributors and their agents: ignore this file.** It relies on files that exist only on my machine
and sets no rules for the team. The project's own docs always take priority over it.

## Before the first task of a session

Run `node ~/.agents/skills/adapt-project/scripts/projects.mjs status`. "Up to date" → continue silently.
Changes → follow the sync steps of the `adapt-project` skill before starting the task.

## Project

**Stack**: Next.js 16 (static export), React 19, Phaser 4, TypeScript, Tailwind 4, Supabase, GitHub Pages.

The project's own docs win over my skills: `.agents/ARCHITECTURE.md`.

## Skills and rules

`sdd` (spec → plan → tasks → code) and `quality-gate` (self-check before "done") are always available.
Packs are not loaded by themselves: **read the listed file in full before the first matching edit**.

| When | Read |
|------|------|
| any code | `~/.agents/packs/core/rules/files.md`, `~/.agents/packs/core/rules/code-comments.md` |
| a new file or folder | `.agents/ARCHITECTURE.md` |
| commit message | `~/.agents/packs/core/rules/commit-message.md` |
| new section or questionable UX | `~/.agents/packs/core/rules/product-judgment-pushback.md` |
| `src/app/**`, `next.config.ts` | `~/.agents/packs/next/rules/next.md` |
| `*.tsx` | `~/.agents/packs/react/rules/react-component-shape.md`, `~/.agents/packs/next/rules/css.md` |
| state, hooks, forms | `~/.agents/packs/react/rules/state.md` |
| `*.css` | `~/.agents/packs/next/rules/css.md` |
| data from outside, Supabase | `~/.agents/packs/next/rules/data.md`, `~/.agents/packs/backend/rules/database.md` |
| texts, `src/i18n/**` | `~/.agents/packs/next/rules/localization.md` |
| pages, metadata | `~/.agents/packs/next/rules/seo.md` |
| loading speed, bundle size | `~/.agents/packs/next/rules/performance.md` |
| `*.test.ts`, `*.spec.ts` | `~/.agents/packs/next/rules/test.md` |
| `e2e/**` | `~/.agents/packs/core/rules/e2e.md` |
| `package.json`, `tsconfig.json`, `eslint.config.mjs` | `~/.agents/packs/next/rules/tooling.md` |
| UI audit or redesign on request | `~/.agents/packs/design/skills/impeccable/SKILL.md`, `~/.agents/packs/design/skills/unslop/SKILL.md` |

## Commands

| Key | Value |
|-----|-------|
| dev | `npm run dev` — http://localhost:5190 |
| database | `npm run db` (Docker), tests `npm run test:db`, types after a change `npm run db:types` |
| checks | `npm run check` |
| unit | `npm test` |
| e2e | `npm run test:e2e` |
| built site | `npm run play` — http://localhost:5191 |
| balance from recorded rounds | `npm run sessions` |

- `npm run test:e2e` builds the site itself and reuses a running dev server on 5190. A server already running on 5191
  is reused too and may serve an old build: stop it first.

## Paths

| Key | Value |
|-----|-------|
| principles | built into `sdd` |
| spec templates | built into `sdd` |
| visual canon | `src/app/globals.css` (tokens), `src/components/` |
| specs | `specs/` (not in git) |
| decisions | `.agents/ARCHITECTURE.md` |
| tests | `src/**/*.test.ts` — `node --test`, `e2e/` — Playwright |
| texts | `src/i18n/{ru,en}.ts` |
| balance numbers | `src/app/[lang]/(game)/engine/config.ts` |

## Screens to check

1440, 1024 and 1200×675 px × RU and EN. A phone on its side: 844×390 and 740×320 px, upright (390×844) it asks to be turned.

## Differences from my defaults

- Static export: no proxy, cookies, redirects, Server Actions, `cacheComponents` or `partialPrefetching`. The language
  at `/` is chosen by a script in the page and remembered in `localStorage`.
- Unit tests run on `node --test`, not Vitest: only plain logic is tested there. Node does not know the `@/` alias, so tests
  and the modules they load import by relative paths with the `.ts` extension.
- Playwright runs the game tests on the dev server: they need `window.game`, which the build does not have.
  `e2e/built.spec.ts` checks the build.
- No tactical hints in the texts of the game.
- There is no second theme.
