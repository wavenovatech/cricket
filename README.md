# CJS Cricket: mobile app

Android and iOS app for the Chopanekda Jain Samaj Cricket tournament platform, built with
React Native, Expo SDK 58 and expo-router (TypeScript). It talks to the API in `../server`
(see `../docs/API.md`).

## What is in the app

| Tab / screen | What it does |
|---|---|
| Home | Tournament header, live score cards (update every ball over Socket.IO), announcements, upcoming fixtures, recent results, groups, teams strip, mini points table, sponsors (title and powered-by first), notifications bell |
| Matches | Upcoming / Live / Completed with a group filter, grouped by day (IST) |
| Match centre (`/match/:id`) | Scoreboard (score, overs, target, CRR/RRR, need X off Y, batters, bowler, last balls, partnership), tabs for live commentary, scorecard (batting, bowling, extras, fall of wickets), squads and info. Live through `match:join` / `match:update`, pull to refresh, share the score |
| Teams | Team list with captain and record, team page (squad with C/VC, fixtures), player profile (career stats, awards, recent matches) |
| Tournament | Overview, points table (qualifiers highlighted, form), groups, statistics leaderboards, rules and format, sponsors page |
| Profile | Login with mobile or email + password, registration, forgot password (organisers reset it), profile edit and photo, my teams, create a team, notifications, and for scorers/admins a scoring console |

Public screens work without logging in; creating a team, notifications and scoring ask you to log in.

## Setup

```bash
cd mobile
npm install
```

The API must be running (from the project root: `npm run dev:server`).

### API address: `EXPO_PUBLIC_API_URL`

The app reads the API host (without `/api`) from `EXPO_PUBLIC_API_URL`. Create `mobile/.env`:

```bash
# Phone on the same Wi-Fi as your PC: use the PC's LAN IP (ipconfig / ifconfig)
EXPO_PUBLIC_API_URL=http://192.168.1.10:4000

# Android emulator: the host machine is 10.0.2.2
# EXPO_PUBLIC_API_URL=http://10.0.2.2:4000

# iOS simulator / web: localhost works
# EXPO_PUBLIC_API_URL=http://localhost:4000
```

When it is not set, Android defaults to `http://10.0.2.2:4000` and everything else to
`http://localhost:4000`. `localhost` never works from a real phone. Restart with
`npx expo start -c` after changing `.env`.

Uploaded images come back from the server with its `PUBLIC_URL` (often `http://localhost:4000`
in development); the app rewrites `localhost` image URLs to `EXPO_PUBLIC_API_URL` so photos
show on a phone. In production set the server's `PUBLIC_URL` to its public address.

Allow port 4000 through the PC firewall so the phone can reach it.

## Run on a device with Expo Go

```bash
npx expo start
```

Install **Expo Go** (Play Store / App Store), put the phone on the same network, and scan the
QR code (Android: in Expo Go; iOS: with the Camera app). Press `a` for an Android emulator,
`i` for the iOS simulator (macOS), `w` for the web.

Test logins (seeded data): `fan@chopanekda.org` / `Password@123`, `owner@chopanekda.org` /
`Password@123` (owns Mahavir Warriors and a pending Gautam Gladiators), `scorer@chopanekda.org` /
`Password@123` (scoring console). Log in with a mobile number or an email and the password.

## Push notifications

After login the app asks for permission, gets an Expo push token and sends it to
`POST /api/auth/push-token`; logging out removes it. Tapping a notification opens the match
(`data.matchId`) or team (`data.teamId`). While the app is open, notifications also arrive over
Socket.IO and show as an in-app banner.

Remote push needs an EAS project id:

```bash
npm install -g eas-cli
eas login
eas init            # writes expo.extra.eas.projectId into app.json
```

Without a project id the app skips push registration and logs a note; everything else works.
Remote push does not work in Expo Go on Android (SDK 53+) or on simulators: use a development
build (`eas build --profile development`) or a release build to test it. For high-volume
sending, set `EXPO_ACCESS_TOKEN` on the server.

## Build with EAS

```bash
eas build:configure        # once, creates eas.json
eas build -p android       # AAB for Play; add "android": { "buildType": "apk" } to a profile for an APK
eas build -p ios           # needs an Apple developer account
eas submit -p android      # or -p ios, to upload to the stores
```

Set `EXPO_PUBLIC_API_URL` for builds in `eas.json` (`build.<profile>.env`) or as an EAS
environment variable, pointing at the production API over https.

Identifiers: app name **CJS Cricket**, slug `chopanekda-jain-cricket`, scheme `cjscricket`,
Android package and iOS bundle id `org.chopanekda.cricket` (change in `app.json` if needed).

## Checks

```bash
npx tsc --noEmit                                   # types
npx expo export --platform android                 # proves the native bundle builds
npx expo export --platform web
node scripts/api-smoke.mjs http://localhost:4000   # every endpoint the app uses, field by field
```

The smoke test registers and logs in as mobile `9999000222` (first run creates the user), creates a
pending test team with two players, exercises uploads, notifications and logout, and probes
scoring only with requests the server rejects, so no match changes. It uses several login
attempts; the server allows 20 per 15 minutes per IP.

## Code layout

```
src/app/                 routes (expo-router): (tabs)/, match/[id], team/[id], player/[id],
                         auth/*, profile/edit, my-teams/*, scoring/*, notifications, sponsors
src/components/          MatchCard, Scoreboard, BallChip, TeamLogo, Avatar, SectionHeader,
                         States (empty/error/skeleton), SponsorCarousel, PointsTable, PlayerForm, ...
src/lib/api.js           copied from shared/ (keep in sync), typed by api.d.ts
src/lib/realtime.js      copied from shared/ (keep in sync), typed by realtime.d.ts
src/lib/format.js        copied from shared/ (keep in sync), typed by format.d.ts
src/lib/client.ts        API client, socket singleton, image URL and upload helpers
src/lib/auth.tsx         session (SecureStore), current user, unread count
src/lib/hooks.ts         useApi (debounced data:changed refetch), useCardTicker, useLiveMatch
src/lib/push.ts          push permission, token registration, tap routing
src/lib/theme.ts         design tokens mirrored from shared/theme.css
```

Realtime refetches are debounced, and lists ignore the per-ball `data:changed` events (they
update from `match:ticker` instead), so a live match does not cause a refetch per ball.
