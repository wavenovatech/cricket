# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

CJS Cricket: an Expo SDK 58 / expo-router (TypeScript) app for the Chopanekda Jain Samaj cricket tournament platform. It is a client only: all data comes from a separate Node API (the "server" project, not in this repo) over REST and Socket.IO. The package manager is npm (`package-lock.json`), so use `npx`, not `bunx`.

## Commands

```bash
npx expo start                                     # dev server (add -c after changing .env.local)
npx expo lint                                      # lint
npx tsc --noEmit                                   # typecheck
npx expo export --platform android                 # proves the native bundle builds
npx expo export --platform web
node scripts/api-smoke.mjs http://localhost:4000   # hits every endpoint the app uses, checks fields
```

There is no unit test runner. `scripts/api-smoke.mjs` is the only test: it needs the API running, creates a test user (mobile `9999000222`) and a pending test team, and never changes scoring state. It uses several logins and the server rate-limits to 20 per 15 min per IP.

API host (without `/api`), resolved in `src/lib/client.ts`:
- Development (`__DEV__`): `EXPO_PUBLIC_API_URL` from `.env.local`; unset, `http://10.0.2.2:4000` on Android and `http://localhost:4000` elsewhere. A real phone needs the PC's LAN IP. Seeded test logins are listed in README.md.
- Release builds (APK/AAB): always the live API (`LIVE_API_URL`), whatever `.env.local` says. `EXPO_PUBLIC_RELEASE_API_URL` (set per profile in `eas.json`) can point a build at another server.

## Builds and releases

`eas.json` has two profiles: `apk` (internal APK to install directly) and `production` (`.aab` for Google Play). Version codes use the **remote** version source: Expo keeps `android.versionCode` and `production` builds auto-increment it, so the `versionCode` in `app.json` is only the starting value and is not updated. Bump the user-facing `version` in `app.json` by hand for each store release.

```bash
npx eas-cli@latest build -p android --profile production   # AAB for Play
npx eas-cli@latest build -p android --profile apk          # test APK
npx eas-cli@latest submit -p android                       # upload to Play (internal track by default)
```

Google Play requires in-app account deletion for apps with sign-up; it lives at `src/app/profile/delete.tsx` (linked from the Profile tab) and must stay.

## Architecture

**Provider stack** (`src/app/_layout.tsx`): fonts → `AuthProvider` → `TournamentProvider` → `ToastProvider` → `RootStack`. The stack renders only after auth is `ready`; `AnimatedSplash` stays mounted alongside it and hides the native splash. All stack screen titles/presentations are declared centrally in the root `_layout.tsx`, so a new route outside `(tabs)` should get a `Stack.Screen` entry there. `NotificationBridge` turns socket `notification` events into toasts and an unread count, and routes push taps.

**Shared JS files**: `src/lib/api.js`, `realtime.js` and `format.js` are copies of files from the platform's `shared/` folder (also used by the website and admin panel), typed by sibling `.d.ts` files. Keep them in sync with that source rather than diverging; put mobile-specific logic in the `.ts` files instead.

**Client singletons** (`src/lib/client.ts`): one `api` instance (token held in module state via `setToken`, 401 → `setUnauthorizedHandler`) and one lazily created Socket.IO `realtime()` for the whole app. Image URLs from the server must go through `imgUrl()`, which rewrites `localhost` hosts to `API_URL` so they load on a phone; uploads go through `uploadImage()` (handles web Blob vs native `{uri,name,type}`).

**Data fetching** (`src/lib/hooks.ts`): screens use `useApi(path, params, refetchOn)` rather than calling `api` directly. `path = null` skips the request (used to wait for the tournament to resolve or for login). `refetchOn` lists `data:changed` entities that trigger a debounced silent refetch.
- Realtime events: `data:changed { entity, matchId?, event? }` for generic invalidation; `match:ticker` for compact live-score updates to match cards; `match:join` / `match:update` for the full match centre.
- Every ball emits `data:changed {entity:'matches', matchId}`. `isBallEvent` filters those out of `useApi` so lists don't refetch per ball; lists patch themselves from `match:ticker` via `applyTicker` / `useCardTicker` instead. Preserve this when adding live lists.

**Tournament scoping** (`src/lib/tournament.tsx`): the selected tournament id (`tid`) is remembered in SecureStore (localStorage on web) and defaults to `/tournaments/current`. Screens wait for `resolved` before fetching and pass `tournamentId: tid` as a query param; `useTournamentPath()` gives the tournament details path.

**Auth and roles** (`src/lib/auth.tsx`): session token in SecureStore; exposes `user`, `isStaff` (scorers/admins, who get the scoring console via `src/lib/scoring.ts`) and the unread notification count. Public screens work logged out; gate account actions with `requireLogin()` from `src/lib/nav.ts`, and leave auth screens with `finishAuth(depth)`.

**Push** (`src/lib/push.ts`): registers an Expo push token with `POST /api/auth/push-token` after login (skipped without an EAS project id in `app.json`), and maps `data.matchId` / `data.teamId` to routes. Remote push needs a development or release build, not Expo Go.

**UI**: design tokens (`colors`, `fonts`, `radius`, `shadow`) live in `src/lib/theme.ts`, mirrored from the platform's `shared/theme.css`. Shared primitives (`Card`, `Button`, `Field`, `Segmented`, `Chips`, `Badge`, `LiveBadge`, ...) are in `src/components/ui.tsx`; loading/empty/error states in `src/components/States.tsx`. Fonts are Inter (body) and Barlow Condensed (`fonts.display`). Imports use the `@/` alias for `src/`. React Compiler is enabled in `app.json`.
