# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
pnpm install
pnpm run dev          # Astro dev server
pnpm run build        # Production build (astro build)
pnpm run preview      # Preview production build
pnpm run deploy       # vercel --prod

pnpm run db:generate  # Generate Drizzle migrations (forces TURSO_DATABASE_URL=file:local.db)
pnpm run db:push      # Apply schema to local SQLite
pnpm run db:seed      # Seed local DB (wipes remote data unless --force)
pnpm run db:studio    # Drizzle Studio UI

pnpm run mcp:build    # Build MCP server (mcp/)
pnpm run mcp:dev      # Run MCP server from source
```

No test runner configured. `today.py` regenerates README SVG cards (`hero.svg`, `contribs.svg`, `cosmos.svg`); a GitHub Action (`.github/workflows/build.yaml`) runs it on a 3-hour cron and pushes results to `main`.

## Architecture

**Astro 7 + React 19**, `output: 'static'` with dual adapter: `@astrojs/vercel` when `VERCEL` env is set, otherwise `@astrojs/cloudflare`. Tailwind v4 via `@tailwindcss/vite`.

### Data layer: DB-first with env fallback

All site content (projects, posts, skills, bio, settings, etc.) lives in **Turso/libSQL SQLite** via **Drizzle ORM** (`src/db/schema.ts`, 28 tables). `src/lib/env.ts` holds `PUBLIC_*` defaults used only when the DB has no value. `getDynamicConfig()` in `src/lib/config.ts` is the single entry point pages use — never hardcode name/social URLs/site details in `.astro` files.

Read path is `src/lib/loaders.ts`: L1 in-memory (30s) → L2 Upstash Redis → L3 DB, with `CACHE_VERSION` bumping to bust prod caches on deploy. Empty results are never cached. Redis and rate limiting (`src/lib/ratelimit.ts`) degrade gracefully when `UPSTASH_REDIS_REST_*` is unset.

### Admin dashboard + API

`/cat/*` pages (23) and `/api/admin/*` endpoints (21) are paired one-entity-per-file; naming matches the DB table. `src/middleware.ts` guards both trees with a session cookie (`admin_session`) verified against the `admin_sessions` table (`src/lib/auth.ts`). Login/logout at `/api/cat/login` and `/api/cat/logout`. API responses use `{ ok: true, data }` / `{ ok: false, error }`. See `src/pages/cat/AGENTS.md` for the full domain doc.

### Content collections

Only `projects` is a content collection (`src/content.config.ts`, glob loader over `src/content/projects/*.{md,mdx}`). Everything else is DB-backed. Detail pages for projects/posts/achievements are server-rendered, so `astro.config.mjs` queries the DB at build time to feed `@astrojs/sitemap` custom pages.

### MCP server

`mcp/` is a separate stdio MCP server (`portfolio-mcp`) for reading/editing the portfolio DB. Build with `pnpm run mcp:build`, run with `pnpm run mcp:start`.

## Conventions

- Use `getDynamicConfig()` for site data, not hardcoded strings.
- Local dev must use `TURSO_DATABASE_URL="file:local.db"` — `db:seed` against a remote DB deletes existing data unless `--force`.
- Maintain strict TypeScript; verify with build/lsp diagnostics after changes.
- New entity = new table + `/cat/<entity>.astro` + `/api/admin/<entity>.ts` pair.