# BootRoom — Agent Context

This file is the source of truth for any AI agent working on this codebase.
Read it in full before writing or editing any code.

---

## Project overview

**BootRoom** is a private, invite-only league management platform for 5-a-side to 7-a-side football leagues called *The Boot Room*. It is a dark-mode-first web app built with Next.js 16 and Supabase. Members can view match history, player statistics, and league tables. Admins can manage invites, record game results, and control which features are visible to members and the public.

Deployed on a single domain: `craft-football.com` — public marketing pages, public league pages, and the authenticated member app all live here. `m.craft-football.com` redirects to `craft-football.com`.

---

## Tech stack — do not deviate from these

| Concern | Choice |
|---|---|
| Framework | Next.js 16 (App Router), React 19 |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4 (CSS-first config in `app/globals.css`, no `tailwind.config`) |
| Components | shadcn/ui conventions + Radix UI primitives |
| Icons | `lucide-react` |
| Class utility | `clsx` + `tailwind-merge` via `cn()` in `lib/utils.ts` |
| Auth + DB | Supabase (Auth + PostgreSQL + RLS) |
| Package manager | npm |
| Node version | v24 (what Vercel runs; pinned in `.nvmrc` and `engines`) |

No new UI libraries, CSS-in-JS, or state management libraries should be added
without discussion. Do not install Redux, Zustand, styled-components, Framer
Motion, or similar.

Run `npm run build && npm run bundle-report` to see gzipped client JavaScript per route. The shared baseline should stay under 80 kB; see docs/superpowers/plans/2026-10-20-efficiency-refactor.md.

---

## Repository structure

```
BootRoom/
├── app/
│   ├── [slug]/               # Public league pages: (tabs)/overview, results, players, honours, records, lineup-lab, admin; settings
│   ├── app/league/[id]/      # Legacy UUID URLs, redirect to /[slug]
│   ├── results/[id]/         # Legacy UUID URLs, redirect to /[slug]
│   ├── settings/             # Account settings
│   ├── guides/               # Public guides for organisers (content in components/guides/)
│   ├── invite/               # Invite accept page (consumes ?token=)
│   ├── new/                  # League creation wizard: /new, then /new/[slug]/players, results, live (one catch-all page)
│   ├── team-picker/          # Free team picker, public and indexed; names stay in the browser
│   ├── privacy/              # What is kept, how visits are counted, the opt-out switch and the contact form
│   ├── platform/             # Platform admin portal: every league, delete, and /platform/usage (PLATFORM_ADMIN_IDS only)
│   ├── api/                  # API routes; api/app/ is what the iOS app reads
│   └── globals.css           # Tailwind import, theme tokens, font utilities
├── components/
│   ├── ui/                   # Base UI primitives (button, input, navbar…)
│   ├── guides/               # The guides' words and layout; list new ones in guides.ts
│   ├── new-league/           # League creation steps and the Live screen
│   ├── team-picker/          # The free team picker's form and teams
│   ├── FeaturePanel.tsx      # Feature flag management UI (admin only, hidden when no flags)
│   ├── AdminMemberTable.tsx  # Member management UI (admin only)
│   ├── MatchCard.tsx         # Collapsible match result card
│   ├── TeamList.tsx          # FaceOffLineup: both teams' line-ups in one grid
│   ├── WinnerBadge.tsx       # Result pill badge
│   └── og/                   # next/og (Satori) image JSX, inline styles only
├── lib/
│   ├── types.ts              # All shared TypeScript types (canonical)
│   ├── appTypes.ts           # What each /api/app route answers
│   ├── utils.ts              # cn(), season and week helpers; re-exports the domain modules below
│   ├── dates.ts              # Week dates, game days, kick-off deadlines
│   ├── rating.ts             # WPR, EWPT, win probability
│   ├── shareText.ts          # Share messages
│   ├── share.ts              # Sending them: the share sheet or clipboard, and fetching signed links (browser only)
│   ├── standings.ts          # Points, tables, result formatting
│   ├── review.ts             # Join request and claim review
│   ├── roles.ts              # resolveVisibilityTier() — maps GameRole → VisibilityTier
│   ├── features.ts           # isFeatureEnabled() — checks feature against visibility tier
│   ├── homeData.ts           # The signed-in home screen's leagues, for app/page.tsx and /api/app/home
│   ├── platformData.ts       # The platform portal's reads, for its pages and /api/app/platform
│   ├── viewAs.ts             # View league as: a platform admin's logged, view-only look at a league
│   ├── usage.ts              # track(): usage events, sent to PostHog without cookies
│   ├── usageSummary.ts       # Reads the counts back from PostHog for /platform/usage
│   ├── csp.ts                # The Content-Security-Policy every page is sent (set per request in proxy.ts)
│   └── supabase/             # Supabase client helpers (client, server, service)
├── supabase/migrations/      # SQL migrations — run in order via Supabase SQL Editor
├── scripts/                  # Data migration and automation scripts
├── .github/workflows/        # ci.yml (type check, lint, tests on every PR) and the manual production deploy
├── assets/fonts/             # TTFs for next/og generated images (see its README)
├── docs/
│   └── FEATURE_FLAGS.md      # Feature flag development standard
├── proxy.ts                  # Auth + routing (Next 16's renamed middleware)
├── CLAUDE.md                 # This file
└── next.config.js            # Plain .js config (see Key decisions)
```

New components go in `components/`. New helpers go in the domain module they belong to: `lib/dates.ts` (week dates, game days, deadlines), `lib/rating.ts` (WPR, EWPT, win probability), `lib/shareText.ts` (share messages), `lib/share.ts` (sending them from the browser), `lib/standings.ts` (points and tables), `lib/review.ts` (join request and claim review). `lib/utils.ts` keeps `cn()`, season helpers and the next match seed, and re-exports the domain modules for existing imports.
New types go in `lib/types.ts`. Do not create `src/` directories.

---

## iOS app (`apps/mobile`)

Expo app with its own `package.json` and lockfile; run `npm ci` and `npx expo ...` from that folder. The website's `tsc`, ESLint, Jest and Vercel build all skip `apps/`; CI type-checks and bundles it in the `mobile` job.

- `@/…` imports the website's own `lib/` (and the guides' text in `components/guides/`), so rules, share text and numbers cannot drift. `~/…` is the app's own code. Anything the app imports from `lib/` must stay free of browser and Node APIs
- Screens mirror the web paths, so universal links work (`app/.well-known/apple-app-site-association`). A new web-only page goes in that file's exclude list
- `components/guides/{ui,CopyMessage,TeamDraft}` have native versions in `apps/mobile/guides/`, swapped in by `metro.config.js`. Guide articles may only use those blocks and `Link`, never raw HTML tags, which crash the app
- Changing a page's behaviour on the web usually means changing its app screen too
- The app has its own look, agreed on a storyboard: it shares the website's palette, fonts and words, not its layout. Every page is a `Page` (`ui/Page.tsx`), or a `LeaguePage` inside a league; both own the title that shrinks as you scroll and the blur beneath it. Forms and pickers open in a `Sheet`
- The header only ever holds a back button, league settings (admins) and the account initials. Share, edit, search and add go in the content they act on
- Main pages are the five tabs in `app/[slug]/(tabs)` and have no back button. Seasons and Records share a tab. `GameProvider` owns the next game, so Home (the `overview` route) and the bar above the tabs agree
- The team picker and Line-up Lab still open from links but nothing in the app points to them
- Haptics go through `lib/haptics.ts`, and only where a buzz means something: full time, fair teams landing, marking paid, picking and swapping players, the winning margin, and errors (`saveFailed()` in `lib/api.ts`). Never on tabs, scrolling, opening pages or ordinary buttons
- Results are entered and fixed a step at a time (`ui/ResultSheet.tsx`, `ui/WeekEditor.tsx`), sharing the questions in `ui/Outcome.tsx` and the page in `ui/StepPage.tsx`
- App Store details are in `docs/app-store-listing.md`

---

## Feature flags: ask, don't assume

**Feature flags are optional, and most changes ship without one.** Before
designing a new feature, ask the user whether it should be flagged, and give a
recommendation.

A flag is usually worth suggesting when the feature:
- writes data or changes an existing workflow (e.g. match entry)
- shows members or the public something they could not see before
- is experimental and may need pulling back quickly

A flag is usually not needed for read-only views of existing data (stats
cards, new tabs), visual changes, share text or link previews, and bug fixes.

No features are flagged right now: the old flags were retired in October 2026
once their features were on for everyone. League results and players are
always public, and only admins enter results.

When a feature is flagged, it has two independent toggles controlled by the admin:

| Toggle | Column | Who it affects |
|---|---|---|
| Members enabled | `enabled` | All signed-in league members |
| Public enabled | `public_enabled` | Anyone with the public league link |

Admins always bypass feature flag checks — they see every feature regardless of either toggle.

**Rules:**
1. Every flagged feature starts with `enabled: false, public_enabled: false`. Admins see it immediately; members and public do not.
2. Promote to members by toggling **enabled** on in Settings → Features → Members tab.
3. Promote to public by toggling **public_enabled** on in Settings → Features → Public tab.
4. Each tier can have independent config (e.g. different visible stat columns for public vs members).
5. To add a new flag: add a `FeatureKey` to `lib/types.ts`, add a `DEFAULT_FEATURES` entry in `lib/defaults.ts`, and add its card copy to `FEATURE_COPY` in `FeaturePanel.tsx`. The Settings → Features tab only shows while at least one flag exists.
6. Use `isFeatureEnabled(features, key, resolveVisibilityTier(userRole))` from `lib/features.ts` to gate UI, with `getFeatures(leagueId)` from `lib/fetchers.ts`.
7. Once a feature is on for everyone, retire its flag: delete the checks, the key and its rows.

See **`docs/FEATURE_FLAGS.md`** for the full step-by-step guide.

---

## Styling approach — Tailwind utility classes only

**All styling is done exclusively with Tailwind CSS utility classes.**

- Do not create `.css` or `.module.css` files (beyond the existing `globals.css`,
  which holds the Tailwind import, `@theme` tokens and the font utilities)
- Do not use CSS-in-JS (no `style` props for layout/colour, no styled-components)
- Do not add any third-party component libraries (no MUI, Chakra, Ant Design, etc.)
- Conditional or merged classes must use the `cn()` helper from `lib/utils.ts`,
  which combines `clsx` and `tailwind-merge` to handle conflicts correctly:

```ts
import { cn } from '@/lib/utils'

// good
<div className={cn('rounded-lg border', isOpen && 'border-slate-600')} />

// bad — string concatenation breaks tailwind-merge deduplication
<div className={`rounded-lg border ${isOpen ? 'border-slate-600' : ''}`} />
```

shadcn/ui is the reference for component patterns and Radix UI primitive
usage, but components are written by hand using Tailwind classes rather than
copied wholesale from the shadcn registry. Follow the same patterns already
established in `components/` when adding new components.

**Exception: `components/og/`.** Those components are rendered to PNG by
`next/og` (Satori), which only understands inline `style` objects, so they
use `style` props with the palette's hex values. The same goes for the
email templates in `lib/email/templates/`, since email clients only reliably
honour inline styles; they share a frame and type styles via `EmailLayout.tsx`.
The emails are also the one place with a light background: mail apps in dark
mode recolour an email themselves and mangle an always-navy one, so the
templates are light and flat, with the navy palette as a
`prefers-color-scheme: dark` variant.
Keep `style` out of every other component.

---

## TypeScript types — use these exactly

Defined in `lib/types.ts`. Never redefine or shadow them locally.

```ts
// No features are flagged right now; add keys here as needed.
export type FeatureKey = never;

export interface LeagueFeature {
  feature: FeatureKey;
  enabled: boolean;               // whether members can access this feature
  config?: FeatureConfig | null;  // member-tier config, shape is up to the feature
  public_enabled: boolean;        // whether public visitors can access this feature
  public_config?: FeatureConfig | null; // public-tier config (may differ from member config)
  // Admins always have full access regardless of these settings
}

export type GameRole = 'creator' | 'admin' | 'member';

export interface LeagueMember {
  user_id: string;
  email: string;
  display_name: string | null;
  role: GameRole;
  joined_at: string;
}
```

---

## Auth and access model

- **Proxy** (`proxy.ts`, Next 16's name for middleware) guards `/settings` and `/[slug]/settings`
- Both require a Supabase session with a `profiles` row (checked in the proxy); `/[slug]/settings` also requires a creator or admin role (checked by the page, which redirects members to the league's results)
- `/platform` and `/api/platform/*` are for platform admins: the user ids in `PLATFORM_ADMIN_IDS`, checked by `isPlatformAdmin()` in `lib/platform.ts`. Each page and route checks it itself and answers 404 to everyone else. They read and delete across leagues with the service-role client; never add an RLS policy for this, and never store the role in the database
- The iOS app signs in to the same Supabase project and sends its access token as `Authorization: Bearer` instead of cookies. `lib/supabase/server.ts` builds the client from whichever the request carries, so every gate and fetcher works for both; a request with a token is never judged by its cookies
- Apple and Google sign-in show only for providers listed in `NEXT_PUBLIC_SOCIAL_SIGN_IN` (`lib/socialProviders.ts`). They return through `/auth/callback`, which sends an account with no name to `/your-name`. Account deletion revokes Apple access through `lib/appleRevoke.ts`
- `/api/app/*` are the app's reads, one per screen, answered with `privateJson()` from `lib/appApi.ts`. They use the same fetchers and gates as the pages. Installed apps keep calling them long after a release, so only ever add fields to the types in `lib/appTypes.ts`. The app writes through the same routes as the website
- **View league as** (`lib/viewAs.ts`): from `/platform/[id]`, a platform admin can open any league as the public, a member or an admin sees it, without joining, for an hour. `getAuthAndRole()` then answers as that person, with `viewOnly: true`. It is view only: never use `getAuthAndRole()` to allow a write (use `requireLeagueAdmin()`, which refuses them), and never write from a page render while `viewOnly`. The cookie only counts if it names a `platform_audit_log` entry, so every visit is logged. `/privacy` says this access exists
- Unauthenticated → redirect to `/sign-in?redirect=...`; authenticated but no profile → `/profile-required`
- On every other page the proxy only refreshes a signed-in visitor's session and saves it back to the cookie (server components cannot write cookies, so they must never be the ones to refresh it); `SessionKeepAlive` in the root layout keeps it fresh in the browser while the site is open. Overview, Results and Players render read-only for signed-out visitors; Honours, Records, Line-up Lab and Admin check the session in the page and show a sign-in prompt instead (Admin also requires the admin tier)
- Game days and kick-off deadlines are read on the league's clock (`leagueNow()` in `lib/utils.ts`, Europe/London), never the server's; Vercel runs functions in UTC and reserves the `TZ` variable
- Per-league roles are stored in `game_members` (columns: `game_id`, `user_id`, `role`)
- `GameRole`: `creator | admin | member`
  - `creator` and `admin` → admin visibility tier
  - `member` → member visibility tier
  - Not a member / unauthenticated → public visibility tier

---

## Environment variables

Set in `.env.local` for local dev (which points at the production Supabase
project) and in Vercel → Project → Settings → Environment Variables for
deploys. `.env.example` lists them with placeholders. Never commit real values.

| Variable | Scope | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public | Supabase client key (either name works) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Service-role client (`lib/supabase/service`) and data scripts |
| `RESEND_API_KEY` | Server only | Transactional email |
| `CONTACT_EMAIL` | Server only | Inbox the contact form on `/privacy` emails. Never put the address in the code or on a page. Missing → the form says the message was not sent. |
| `SHARE_SIGNING_SECRET` | Server only | HMAC key for signed share links (line-ups, results, quarters, full years, league) and their preview images (see `docs/superpowers/specs/2026-10-05-lineup-share-preview-image-design.md` and `2026-10-06-share-preview-images-design.md`). Missing → Share falls back to plain links and previews render the generic card. Rotating it invalidates every previously shared preview. |
| `PLATFORM_ADMIN_IDS` | Server only | Comma-separated Supabase user ids allowed into the platform admin portal at `/platform`. Missing → the portal is a 404 for everyone. |
| `NEXT_PUBLIC_POSTHOG_KEY` | Public | PostHog project key (`phc_…`). Missing → usage events are not sent. |
| `POSTHOG_PROJECT_ID` / `POSTHOG_READ_KEY` | Server only | Let `/platform/usage` read the usage counts back. The key is a PostHog service account key (`phx_…`) allowed only "Query: read". Missing → the Usage tab says it is not connected. |

Server-only variables must never be prefixed `NEXT_PUBLIC_` or read in client
components.

---

## Colour palette — dark-mode first

The app shares the landing page's look: a deep navy base with sky, violet and
lime accents. Colours are written as Tailwind arbitrary hex values
(`bg-[#0a1421]`), matching `components/landing/`. Never use light backgrounds (emails aside, see above).

| Role | Value |
|---|---|
| Page background | `#060b14` |
| Card background | `#0a1421` |
| Card header band / input background | `#0c1728` |
| Card border (default) | `#1b2c46` |
| Card border (open) | `#2c4a72` |
| Hairline divider | `#17263c` |
| Button / control border | `#223a5c` |
| Primary text | `#f4f9ff` |
| Secondary text | `#8ba4c4` |
| Muted text | `#6f88a8` / `#4f688a` |
| Primary accent (CTAs, Team A, wins) | `#38bdf8` (hover `#7dd3fc`, text on it `#05101d`) |
| Team B accent | `#a78bfa` (text `#c4b5fd`) |
| Champion / positive status | `#bef264` |
| Destructive / losses | `#e2686f` |
| Warning (e.g. uneven teams in the builder) | `#fbbf24` |

Cards are `rounded-xl` with `shadow-[0_18px_44px_rgba(0,0,0,.42)]` when open or
featured; buttons and inputs use `rounded` (4px).

### Typography

Three font utilities are defined in `app/globals.css`:

| Utility | Font | Used for |
|---|---|---|
| `font-grotesk` (body default) | Space Grotesk | Headings, card titles, buttons |
| `font-plex` | IBM Plex Mono | Uppercase labels, badges, meta lines, numbers |
| `font-inter-body` | Inter | Player names, body copy, inputs |

Labels are written in normal case in JSX and uppercased with the `uppercase`
class, so tests and screen readers keep the original text.

### Winner badge colours

| Result | Background | Text | Border |
|---|---|---|---|
| Team A | `bg-[#38bdf8]/12` | `text-[#7dd3fc]` | `border-[#38bdf8]/40` |
| Team B | `bg-[#a78bfa]/12` | `text-[#c4b5fd]` | `border-[#a78bfa]/40` |
| Draw | transparent | `text-[#8ba4c4]` | `border-[#223a5c]` |
| Cancelled | `bg-[#e2686f]/12` | `text-[#e2686f]` | `border-[#e2686f]/40` |

**Do not use green, yellow, or orange** for result badges. Lime (`#bef264`) is
reserved for champion treatments and positive status (e.g. a linked player).

### Copy

All copy in British English. Never use em dashes in UI copy or share
messages; use commas, colons, full stops, or the `·` dot separator.

---

## Component conventions

### MatchCard

- Played weeks: collapsible via `@radix-ui/react-collapsible`
- Cancelled weeks: rendered as a separate non-interactive `CancelledCard`
  component inside the same file — muted (`opacity-60`), no chevron, no toggle
- Accordion behaviour (only one card open at a time) is managed by
  `openWeek` state in the page, not inside the card itself

### WinnerBadge

- Accepts `winner: Winner` and optional `cancelled?: boolean`
- Returns `null` when `winner` is `null` and `cancelled` is false
- All styling via the `BADGE_CLASSES` / `BADGE_LABELS` lookup objects — add
  new variants there, not inline

### FaceOffLineup (`TeamList.tsx`)

- Purely presentational: lays both teams out in one grid, Team A row, row
  number, Team B row, with ratings on the outer edges
- Used by every line-up: upcoming, awaiting result, played and DNF weeks.
  Pass `winner={null}` when there is no result, so neither side dims
- Team B label is always **"Team B"** throughout the UI

### FeaturePanel

- Renders a `FeatureToggleCard` (Members and Public switches) per flagged feature
- Calls `PATCH /api/league/[id]/features` on any change
- Admins always bypass feature checks, so the panel shows all features regardless
- Hidden from Settings while no features are flagged

---

## Key decisions (do not relitigate)

- **Supabase** for auth and data. No alternative auth providers. No ORMs.
- **`next.config.js` not `.ts`** — chosen when the app was on Next.js 14.2.x,
  which did not support a TypeScript config file. Next 16 does, but keep the
  `.js` file with its JSDoc `@type` annotation; there is no need to convert it.
- **Feature flags** — optional; ask before adding one. Flagged features start off for members and the public (admins always see them) and are promoted via the UI, not code.
- **No player profile pages** — player detail views are not in scope yet.
- **Max-width `max-w-2xl`** — do not widen the content column.
- **Content security policy** — `proxy.ts` sends every page a policy from `lib/csp.ts`: only scripts carrying that request's nonce run, and the browser may only load from this site and talk to this site and Supabase. Next adds the nonce to its own scripts, which only works because every page is rendered per request; a statically prerendered page would load with its scripts refused. Anything new from another origin (an analytics script, a font, an image host, an API called from the browser) must be added to `lib/csp.ts` or the browser blocks it. API routes and files get `default-src 'none'` from `next.config.js`.
- **Preview images are safe to hammer** — the `/api/og/*` routes redirect away query parameters they do not read (the CDN caches by full address) and serve the generic card from memory. Rate limiting itself belongs in Vercel's firewall, not in code: function instances share no memory.
- **Visitor counts** — Vercel Web Analytics, loaded by `components/VisitorCounts.tsx` on the live site only. It strips the query from every address first, because invite tokens and signed share links live there; keep it that way. It is served from this site's own origin, so `lib/csp.ts` needs no entry for it.
- **Usage events** — `track()` in `lib/usage.ts` sends what people do (sign-up steps, league tabs by visitor/member/admin, shares) to PostHog's EU cloud in its cookieless mode, so no cookie banner is needed. Keep it that way: no autocapture, recordings, `identify()`, names, emails or free text, because pages name real players. Events go to `/ingest/e`, which `proxy.ts` passes on without the session cookie. Visitors opt out on `/privacy`, which covers Vercel's counts too; opening `/platform` opts that browser out. A new event goes in the `UsageEvent` type; update `/privacy` if it changes what is collected.
- **Single domain** — everything runs on `craft-football.com`. `m.craft-football.com` permanently redirects there via `vercel.json`.
- **Public leagues** — league pages live at `/[slug]` and every league's results and players are public. Signed-out visitors get a read-only view; only league admins record results. They are `noindex` (set in `app/[slug]/layout.tsx`) and left out of the sitemap, because they name real players.
