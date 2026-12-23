// Link-preview image for a shared Seasons table, a quarter's or a full year's.
// With a champion it is a centred champion hero with a podium line (layout A);
// otherwise it is the top five as a table. See components/og/frame.tsx for the
// Satori rules.
import { formatGoalDiff, quarterRangeLabel, tableProgress, tableTitle } from '@/lib/utils'
import type { SharedTable } from '@/lib/types'
import { FooterWordmark, Glow, HeroName, MetaLine, monoCaps, OgBody, OgIcon, ROOT } from '@/components/og/frame'

type Row = SharedTable['leaders'][number]

export function TableImage({ table }: { table: SharedTable }) {
  return table.crowned ? <ChampionImage table={table} /> : <StandingsImage table={table} />
}

/** "24 pts · 8 wins · 1 draw", worded like QuarterCelebration (draws left out at zero). */
export function championRecord(e: Pick<Row, 'points' | 'won' | 'drew'>): string {
  return [
    `${e.points} pts`,
    `${e.won} ${e.won === 1 ? 'win' : 'wins'}`,
    e.drew > 0 ? `${e.drew} ${e.drew === 1 ? 'draw' : 'draws'}` : null,
  ].filter(Boolean).join(' · ')
}

function ChampionImage({ table }: { table: SharedTable }) {
  const { q, year, seasonName, dateRange, gamesPlayed } = table
  const [champion, ...rest] = table.leaders.slice(0, 3)

  return (
    <div style={ROOT}>
      <Glow at="18% 10%" color="rgba(190,242,100,0.16)" size="45%" />
      <Glow at="85% 0%" color="rgba(56,189,248,0.14)" size="42%" />

      <OgBody meta={<MetaLine left={table.leagueName} right={dateRange ? quarterRangeLabel(dateRange, gamesPlayed) : tableProgress(table)} />} align="center">
        <OgIcon name="trophy" size={52} color="#bef264" strokeWidth={1.8} />
        <div style={{ marginTop: 14, ...monoCaps(20, 0.2), color: '#bef264' }}>
          {q === null ? `${year} · Champion of the Year` : `Q${q} ${year} · ${seasonName} champion`}
        </div>
        <div style={{ display: 'flex', marginTop: 14 }}>
          <HeroName text={champion.name} width={1000} max={104} min={64} />
        </div>
        <div style={{ marginTop: 16, ...monoCaps(20), color: '#8ba4c4' }}>
          {championRecord(champion)}
        </div>
        {rest.length > 0 && (
          <div style={{ display: 'flex', marginTop: 28, fontFamily: 'Inter', fontSize: 22, fontWeight: 700, color: '#8ba4c4' }}>
            {rest.map((e, i) => (
              <div key={e.name} style={{ display: 'flex', marginLeft: i === 0 ? 0 : 44 }}>
                <div style={{ color: '#f4f9ff', marginRight: 10 }}>{String(i + 2)}</div>
                <div style={{ maxWidth: 480, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{`${e.name} · ${e.points}`}</div>
              </div>
            ))}
          </div>
        )}
      </OgBody>

      <FooterWordmark />
    </div>
  )
}

const COLUMNS: { label: string; width: number; value: (e: Row) => string }[] = [
  { label: 'P', width: 70, value: (e) => String(e.played) },
  { label: 'W', width: 70, value: (e) => String(e.won) },
  { label: 'D', width: 70, value: (e) => String(e.drew) },
  { label: 'L', width: 70, value: (e) => String(e.lost) },
  { label: 'GD', width: 90, value: (e) => formatGoalDiff(e.goalDiff) },
  { label: 'Pts', width: 110, value: (e) => String(e.points) },
]

function StandingsImage({ table }: { table: SharedTable }) {
  return (
    <div style={ROOT}>
      <Glow at="15% 10%" color="rgba(56,189,248,0.16)" />

      <OgBody meta={<MetaLine left={table.leagueName} right={tableProgress(table)} />}>
        <div style={{ fontSize: 52, fontWeight: 700, letterSpacing: -1.6, lineHeight: 1.05 }}>{tableTitle(table)}</div>
        <div style={{ display: 'flex', marginTop: 22, paddingBottom: 10, borderBottom: '2px solid #1b2c46', ...monoCaps(19), color: '#6f88a8' }}>
          <div style={{ flexGrow: 1 }}>Player</div>
          {COLUMNS.map((c) => (
            <div key={c.label} style={{ display: 'flex', justifyContent: 'flex-end', width: c.width }}>{c.label}</div>
          ))}
        </div>
        {table.leaders.map((e, i) => (
          <div key={e.name} style={{ display: 'flex', alignItems: 'center', height: 58, borderBottom: '1px solid #17263c' }}>
            <div style={{ width: 46, fontFamily: 'IBM Plex Mono', fontSize: 26, fontWeight: 700, color: i === 0 ? '#38bdf8' : '#6f88a8' }}>{String(i + 1)}</div>
            <div style={{ display: 'flex', width: 554 }}>
              <div style={{ maxWidth: 534, fontFamily: 'Inter', fontSize: 30, fontWeight: 700, color: '#f4f9ff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.name}</div>
            </div>
            {COLUMNS.map((c) => (
              <div
                key={c.label}
                style={{ display: 'flex', justifyContent: 'flex-end', width: c.width, fontFamily: 'IBM Plex Mono', fontSize: c.label === 'Pts' ? 32 : 26, fontWeight: 700, color: c.label === 'Pts' ? '#38bdf8' : '#8ba4c4' }}
              >
                {c.value(e)}
              </div>
            ))}
          </div>
        ))}
      </OgBody>

      <FooterWordmark />
    </div>
  )
}
