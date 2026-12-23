/** Made-up players and results shared by the landing page demos, so the sections agree with each other. */

/** Last-five form per player. */
export const FORM: Record<string, string> = {
  'Marcus Reid': 'WWDWL',
  'Callum Shaw': 'WLWWW',
  'Rav Singh': 'WWWDL',
  'Sofia Marsh': 'WDWWW',
  'Sam Okafor': 'WWWWL',
  'Jordan Taylor': 'LWDWW',
  'Dylan Carter': 'WLLWD',
  'Nathan Wright': 'DWLWW',
  'Priya Nair': 'WWLDW',
  'Leon Brooks': 'LDWWL',
}

export interface SeasonRow {
  name: string
  won: number
  drawn: number
  lost: number
  goalDifference: number
}

const row = (name: string, won: number, drawn: number, lost: number, goalDifference: number): SeasonRow => ({
  name, won, drawn, lost, goalDifference,
})

/** Top four of each 2025 table, champion first. */
export const SEASONS: { label: string; rows: SeasonRow[] }[] = [
  { label: 'Q1', rows: [row('Sofia Marsh', 8, 1, 2, 14), row('Rav Singh', 7, 2, 3, 9), row('Marcus Reid', 7, 0, 3, 8), row('Callum Shaw', 6, 1, 5, 3)] },
  { label: 'Q2', rows: [row('Marcus Reid', 8, 2, 2, 15), row('Sam Okafor', 7, 1, 3, 8), row('Sofia Marsh', 6, 2, 2, 7), row('Rav Singh', 5, 2, 5, -1)] },
  { label: 'Q3', rows: [row('Sam Okafor', 9, 0, 3, 16), row('Callum Shaw', 7, 2, 2, 10), row('Marcus Reid', 7, 1, 4, 6), row('Priya Nair', 6, 1, 3, 5)] },
  { label: 'Q4', rows: [row('Marcus Reid', 8, 1, 2, 12), row('Priya Nair', 7, 1, 4, 7), row('Sofia Marsh', 6, 2, 4, 4), row('Sam Okafor', 6, 0, 4, 3)] },
  { label: '2025', rows: [row('Marcus Reid', 30, 4, 11, 41), row('Sofia Marsh', 26, 6, 12, 29), row('Sam Okafor', 25, 3, 15, 30), row('Rav Singh', 22, 7, 16, 11)] },
]
