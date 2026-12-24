// lib/appTypes.ts
// What the read routes under /api/app send the iOS app. Types only, so the app
// can import them without pulling in server code. An installed app keeps
// calling these routes for months after a release: add fields freely, but
// never rename, remove or change the meaning of one.
import type {
  GameRole, JoinRequestStatus, LeagueMember, PendingJoinRequest, PendingRequestSummary, Player, PlayerAttribute,
  PlayerClaim, PlayerClaimStatus, PlatformLeague, Week, WeekStatus, Winner,
} from './types'
import type { PaymentMap, WeekFeeMap } from './fees'

// ── GET /api/app/home ────────────────────────────────────────────────────────

export interface HomeLeague {
  id: string
  slug: string
  name: string
  /** Kick-off time and venue, e.g. '6:30pm · Riverside 3G'. */
  meta: string | null
  /** 'DD MMM YYYY', or null while no game day is known. */
  nextDate: string | null
  lineupsSet: boolean
  /** The viewer's side in the next line-up, when they are in it. */
  team: 'A' | 'B' | null
  /** Join requests and claims waiting on the viewer as an admin. */
  pendingCount: number
  hasResults: boolean
  isAdmin: boolean
  /** Null when the viewer has no linked player in this league. */
  you: {
    position: number | null
    quarterLabel: string
    form: string
    lastGame: { result: 'W' | 'D' | 'L'; label: string } | null
  } | null
}

export interface HomePendingLeague {
  id: string
  slug: string
  name: string
}

export interface AppHome {
  leagues: HomeLeague[]
  pending: HomePendingLeague[]
  /** Whether to offer the platform portal. */
  platformAdmin: boolean
}

// ── GET /api/app/league/[slug] ───────────────────────────────────────────────

export interface AppLeague {
  league: {
    id: string
    name: string
    slug: string
    location: string | null
    day: string | null
    kickoff_time: string | null
    bio: string | null
    created_at: string | null
  }
  isAuthenticated: boolean
  /** The viewer's role, or null outside the league. */
  role: GameRole | null
  /** `strength` is null on every player unless the viewer is an admin. */
  players: Player[]
  weeks: Week[]
  claim: { status: PlayerClaimStatus | 'none'; playerName: string | null }
  /** Null when signed out. */
  joinStatus: JoinRequestStatus | 'member' | null
  /** Empty for everyone but admins. */
  pendingRequests: PendingRequestSummary
  share: {
    /** Token for a league link with a preview. Null outside the league. */
    leagueToken: string | null
    /** Signed link for the latest result. */
    latestResultUrl: string | null
    /** Signed links for tables, keyed by tableShareKey(). Outside the league, crowned quarters only. */
    tableUrls: Record<string, string>
  }
}

// ── GET /api/app/league/[slug]/settings and /money (admins) ──────────────────

export interface AppLeagueSettings {
  members: LeagueMember[]
  roster: PlayerAttribute[]
  requests: PendingJoinRequest[]
  /** Pending claims only. */
  claims: PlayerClaim[]
}

export interface AppLeagueMoney {
  defaultFee: number
  fees: WeekFeeMap
  payments: PaymentMap
}

// ── GET /api/app/account ─────────────────────────────────────────────────────

export interface AccountData {
  email: string
  firstName: string
  lastName: string
  createdAt: string | null
  leagues: { id: string; name: string }[]
  /** Names of leagues nobody else could run if this account were deleted. */
  soleAdminLeagues: string[]
  /** Keyed by league id. */
  claims: Record<string, PlayerClaim>
}

// ── GET /api/app/platform and /platform/[id] (platform admins) ───────────────

export interface PlatformAuditEntry {
  id: string
  action: string
  actor_email: string | null
  game_name: string | null
  game_slug: string | null
  created_at: string
}

export interface PlatformOverview {
  leagues: PlatformLeague[]
  /** True when the leagues could not be read, so an empty list is not the truth. */
  leaguesFailed: boolean
  accounts: { total: number; week: number; month: number }
  log: PlatformAuditEntry[]
  /** Visits through View league as, newest first. */
  views: PlatformAuditEntry[]
}

export interface PlatformLeagueDetail {
  league: PlatformLeague
  members: { userId: string; name: string; email: string | null; role: GameRole; joinedAt: string }[]
  /** The newest five. */
  weeks: { id: string; date: string; status: WeekStatus; winner: Winner }[]
}
