# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Personal portfolio / resume / blog site for shakeelhaider.com. Remix 2 (Vite) + React 18 + TypeScript, deployed to Netlify. Node 20 (`.nvmrc`), Yarn (`yarn.lock`).

## Commands

```bash
yarn dev         # remix vite:dev
yarn build       # remix vite:build (also uploads sourcemaps via Sentry Vite plugin)
yarn start       # serve build/server/index.js with Sentry instrumentation preloaded
yarn lint        # eslint over the repo (NOTE: no .eslintrc is committed, so this currently fails)
yarn typecheck   # tsc (noEmit)
```

There is no test suite (`test/` is git-ignored scratch HTML, not tests).

## Architecture

### Locale-prefixed routing
Every real page lives under a `$lang` segment using Remix flat-file routes (`app/routes/$lang.*.tsx`), e.g. `/en/resume/experience`, `/ar/blog/:slug`. The unprefixed routes (`_index.tsx`, `blog.tsx`, `resume.tsx`, `contacts.tsx`, etc.) are mostly legacy redirectors that 301 to the locale-prefixed equivalent using `i18next.getLocale(request)`. New pages should be added as `$lang.*` routes.

- Supported locales and the default (`en`) are defined in `app/assets/constants.ts` (`SUPPORTED_LOCALES`, `DEFAULT_LOCALE`, `BASE_URL`). Adding a locale means updating that list plus translation folders.
- Loaders get the locale with `getLocaleFromUrl(request)` (`app/utils/functions/functions.server.ts`) — reads the first path segment, falls back to `en`.
- `root.tsx` only revalidates when `lang` changes, sets `<html lang dir>` (RTL for `ar`/`ur`), and emits canonical (always the `/en/...` URL) + `hreflang` alternates for all locales, plus Person/WebSite JSON-LD and global OG/Twitter tags.

### i18n (remix-i18next)
- **Translations are server-side only.** The single source is `app/locales/translations/{lng}/{ns}.json` (read with the fs backend; included in the Netlify function via `netlify.toml`). There is no `public/locales` copy and no client HTTP backend.
- Config: `app/locales/i18n.ts` (shared), `app/locales/i18next.server.ts` (server), `app/entry.server.tsx` (SSR instance), `app/entry.client.tsx` (client instance, starts empty).
- Server loaders call `i18next.getFixedT(locale, "<ns>")` and return translated strings as loader data (including `meta` used by `export const meta`). Prefer this for page content.
- Client components may call `useTranslation()` only for namespaces listed in `CLIENT_NAMESPACES` (`app/locales/resources.server.ts`, currently just `common`). The root loader ships those bundles and `root.tsx` registers them with `addResourceBundle` before children render. To use another namespace with `t()` in a component, add it to `CLIENT_NAMESPACES`, or pass the string down from the loader instead.
- Each route declares its namespace via `export const handle = { i18n: "<ns>" }` so the SSR instance preloads it.

### Content sources
- **Blog posts are not in a CMS/DB**: they are stored in the `blog` namespace JSON under `data.items` (each with a `slug` and a `content` block array rendered by `$lang.blog.$slug.tsx`, with `CodeBlock`/Prism for code). Slugs must match across locales.
- Static portfolio data (nav, social links, services, skills, experience, work items) lives in `app/data.ts`; localized text for those sections comes from the corresponding translation namespaces.
- `sitemap[.]xml.tsx` builds the sitemap from a hard-coded list of static paths × all locales plus blog slugs; it uses a fixed `LAST_MODIFIED` date that should be bumped manually when content changes. `robots[.]txt.tsx` and `BingSiteAuth[.]xml.tsx` are also resource routes.

### Other cross-cutting pieces
- **Theme**: dark/light stored in a `theme` cookie (`app/utils/theme.server.ts`, default dark), read in the root loader, provided via `app/context/theme.tsx`; toggled by POSTing to the `set-theme` action route.
- **Contact form** (`$lang.contacts.tsx`): action verifies Google reCAPTCHA v3 server-side and sends email through Resend.
- **Sentry**: `instrumentation.server.mjs` (server, loaded via `NODE_OPTIONS --import` in `yarn start`), `entry.client.tsx`, `entry.server.tsx` `handleError`, and `withSentry(App)` / `captureRemixErrorBoundaryError` in `root.tsx`.
- **Styles**: plain CSS. Route CSS sits next to routes in `app/routes/*.css` (ignored as routes via `ignoredRouteFiles`) and is attached through each route's `links` export using `?url` imports; components keep their CSS alongside in `app/components/<Name>/`.
- Path alias `~/*` → `app/*`.
- A service worker (`public/service-worker.js`, offline fallback `public/offline.html`) is registered from `root.tsx`.

### Environment variables
`GOOGLE_TAG_ID`, `RECAPTCHA_SITE_KEY`, `RECAPTCHA_SECRET_KEY`, `RESEND_API_KEY` (from `.env`, not committed). Sentry build-plugin auth lives in `.env.sentry-build-plugin`.
