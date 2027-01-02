// The tab bar's icons: an outline, and filled in for the tab that is open.
import type { ReactNode } from 'react'
import Svg, { Circle, G, Mask, Path, Rect } from 'react-native-svg'
import { Icon } from '~/ui/Icon'

const LINE = { strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
/** In a mask, white is kept and black is cut out. */
const KEEP = { fill: '#fff', stroke: '#fff' }
const gap = (width: number) => ({ fill: 'none', stroke: '#000', strokeWidth: width })
const HOLE = { fill: '#000', stroke: 'none' }

/** `mask` is the filled shape with its details cut out, and `over` is drawn on top in the icon's colour. */
const FILLED = {
  house: {
    mask: (
      <>
        <Path {...KEEP} d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <Path {...HOLE} d="M9.7 23v-8.5a1 1 0 0 1 1-1h2.6a1 1 0 0 1 1 1V23z" />
      </>
    ),
  },
  'clipboard-list': {
    mask: (
      <>
        <Rect {...KEEP} x={4} y={4} width={16} height={18} rx={2} />
        <Rect x={8} y={2} width={8} height={4} rx={1} fill="#000" stroke="#000" strokeWidth={4.8} />
        <Path {...gap(1.9)} d="M12 12.5h4M12 17h4M8 12.5h.01M8 17h.01" />
      </>
    ),
    over: <Rect x={8} y={2} width={8} height={4} rx={1} />,
  },
  users: {
    mask: (
      <>
        <Path {...KEEP} d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2z" />
        <Circle {...KEEP} cx={9} cy={7} r={4} />
      </>
    ),
    over: <Path fill="none" d="M16 3.128a4 4 0 0 1 0 7.744M22 21v-2a4 4 0 0 0-3-3.87" />,
  },
  calendar: {
    mask: (
      <>
        <Rect {...KEEP} x={3} y={3} width={18} height={18} rx={2} />
        <Path {...gap(1.7)} d="M1 9.5h22" />
        <Path {...gap(4.6)} d="M8 1v4M16 1v4" />
      </>
    ),
    over: <Path d="M8 2v3M16 2v3" />,
  },
  wallet: {
    mask: (
      <>
        <Path {...KEEP} d="M3 5a2 2 0 0 1 2-2h13a1 1 0 0 1 1 1v3h1a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2z" />
        <Path {...gap(1.7)} d="M6 6.7h12.5" />
        <Path {...HOLE} d="M24 11.8h-5.5a2.2 2.2 0 0 0 0 4.4H24z" />
      </>
    ),
  },
} satisfies Record<string, { mask: ReactNode; over?: ReactNode }>

export type TabIconName = keyof typeof FILLED

/** Decorative: the tab around it carries the name. */
export function TabIcon({ name, filled, size = 22, tint }: { name: TabIconName; filled: boolean; size?: number; tint: string }) {
  if (!filled) return <Icon name={name} size={size} tint={tint} />
  const { mask, over }: { mask: ReactNode; over?: ReactNode } = FILLED[name]
  const id = `tab-${name}`
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      <Mask id={id} maskUnits="userSpaceOnUse" x={0} y={0} width={24} height={24}>
        <G {...LINE}>{mask}</G>
      </Mask>
      <Rect width={24} height={24} fill={tint} mask={`url(#${id})`} />
      {over && <G {...LINE} fill={tint} stroke={tint}>{over}</G>}
    </Svg>
  )
}
