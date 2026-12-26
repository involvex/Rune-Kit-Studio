# AGENTS.md

## Commands

- `bun install` — install dependencies (`bun.lock`)
- `bun run dev` — Vite dev server on port 3000
- `bun run build` — `prebuild` (`bun fmt .`, `bun check`, `bun lint --fix`) then `vite build` into `dist/`
- `bun run preview` — preview the production build
- `bun run typecheck` — `bun check`
- `bun run format` — `bun fmt .`
- `bun run lint` — `bun lint --no-script`

GitHub Pages project builds pass Vite `--base`, for example `bun run build -- --base="/Rune-Kit-Studio/"`.

## Layout

- `src/` — React studio UI, component data, and generators
- `src/App.tsx` — shell; views are in-app state plus share query params
- `vite.config.ts` — Vite, React, Tailwind
- `.github/workflows/static.yml` — Bun build of `dist/` and deploy to GitHub Pages

## Conventions

- Package manager is Bun, not npm
- Format and lint with Bun (`bunfig.toml`)
- Keep local Vite `base` at `/`; Pages sets the repo subdirectory at CI build time

## Gotchas

- `bun run build` runs `prebuild`, which formats, typechecks, and lint-fixes before Vite
- GitHub Pages URL is `https://involvex.github.io/Rune-Kit-Studio/`, so CI must pass `--base` from `configure-pages` `base_path`
- `dist/` is gitignored; Pages must publish the Actions artifact, not the repo root

## Current work

GitHub Pages workflow builds the Vite app and deploys `dist/`. Other uncommitted studio changes may still be on `main`.

## Learned preferences

- Use Bun for install, format, lint, typecheck, and Vite scripts

## Learned workspace facts

- Repo: `involvex/Rune-Kit-Studio`, default branch `main`
- App is a static Vite SPA; no path-based router
- Pages source should stay GitHub Actions
