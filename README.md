# Application No. 3000

> A free-to-play, browser-based, single-player satirical 2D side-view arena shooter platformer with auto-fire and roguelite
> elements: a fast-paced free-for-all keep-away brawl against a crowd of bots over one single job offer, featuring card-based
> upgrades, build synergies, active skills, random events, bite-sized 1.5 to 3 minute rounds and online leaderboards,
> on desktop and mobile.

In other words, a game about job hunting. The recruiter has one offer and 3,000 applications. Throw yours until the
recruiter snaps, snatch the offer from the crowd, and hold it longer than anybody else within a round.

Plays on a computer and on a phone held sideways. Available in English and Russian. Contains strong language.

Built with Phaser 4, Next.js 16, React 19, TypeScript, Tailwind 4 and Supabase.
The voices are CC0 recordings by BranndyBottle and Reitanna from [Freesound](https://freesound.org).

## Development

```bash
npm install
npm run db
npm run dev
```

`npm run db` starts a local Supabase and needs Docker. Without it the game still runs, only results are not saved.

The game opens at http://localhost:5190. Rounds are saved to the database, `npm run sessions` sums them up.
In the browser console `autoplay(10)` plays ten rounds in seconds to check the balance.

## Checks

```bash
npx playwright install
npm run check
```

The first command downloads the test browsers and is only needed once. The local database has to be running, its own tests are
`npm run test:db`. The second runs the type check, linter, unit
tests, static build and browser tests in Chromium, Firefox and WebKit.

## Build

```bash
npm run play
```

Builds the static site into `out/` and serves it at http://localhost:5191.

## Publishing

A push to `main` runs [deploy.yml](.github/workflows/deploy.yml), which builds the site and puts it on GitHub Pages. It needs two
repository variables, both public: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
Anonymous sign-in has to be on in the Supabase project, `npx supabase db push --remote` creates the tables and functions there.

`npm run images` draws the app icons and the chat previews again, it needs the development server.

## Structure

Page first: code lives next to the page that uses it and moves to a shared folder only when a second page needs it.

- `src/app`: the pages. A folder becomes an address only if it has a `page.tsx`, names in parentheses are not a part of it
  - `(root)`: `/`, sends the player to their language
  - `[lang]/(game)`: the game. It lives in `layout.tsx`, the menu and the leaderboard are pages in front of it.
    `components` is React, `engine` is Phaser. The engine knows nothing about React and only reports events such as
    a new level or the end of a round. Every number of the balance is in
    [config.ts](src/app/%5Blang%5D/(game)/engine/config.ts)
- `src/components`: shared by the pages
- `src/i18n`: all texts, English is type-checked against Russian
- `src/lib`: everything else that is shared. `database.ts` is the only place that talks to the database
- `supabase`: tables, functions and their tests. The browser cannot touch the tables, it may only call the functions,
  and they refuse impossible results

The reasons behind this layout are in [Architecture](.agents/ARCHITECTURE.md), in Russian.
