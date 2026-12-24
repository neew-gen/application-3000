# Application No. 3000

A browser arena shooter about job hunting. The recruiter has one offer and 3,000 applications. Throw yours until the
recruiter snaps, snatch the offer from the crowd, and be the one holding it when the minute is up.

Available in English and Russian. Contains strong language.

Built with Phaser 4, Next.js 16, React 19, TypeScript and Tailwind 4.

## Development

```bash
npm install
npm run dev
```

The game opens at http://localhost:5190. Rounds played there are saved to `sessions/`, `npm run sessions` sums them up.
In the browser console `autoplay(10)` plays ten rounds in seconds to check the balance.

## Checks

```bash
npx playwright install
npm run check
```

The first command downloads the test browsers and is only needed once. The second runs the type check, linter, unit
tests, static build and browser tests in Chromium, Firefox and WebKit.

## Build

```bash
npm run play
```

Builds the static site into `out/` and serves it at http://localhost:5191.

## Structure

Page first: code lives next to the page that uses it and moves to a shared folder only when a second page needs it.

- `src/app`: the pages. A folder becomes an address only if it has a `page.tsx`, names in parentheses are not a part of it
  - `(root)`: `/`, sends the player to their language
  - `[lang]/(game)`: the game. `components` is React, `engine` is Phaser. The engine knows nothing about React and only
    reports events such as a new level or the end of a round. Every number of the balance is in
    [config.ts](src/app/%5Blang%5D/(game)/engine/config.ts)
- `src/components`: shared by the pages
- `src/i18n`: all texts, English is type-checked against Russian
- `src/lib`: everything else that is shared

The reasons behind this layout are in [Architecture](.agents/ARCHITECTURE.md), in Russian.
