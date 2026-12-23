import { parsePickerList } from '@/lib/playerUtils'

const names = (text: string) => parsePickerList(text).map((p) => p.name)

describe('parsePickerList', () => {
  it('drops numbering and bullets from a group chat list', () => {
    expect(names('1. Marcus Reid\n2) Callum\n3 - Rav\n10 Leon\n• Priya\n- Sam')).toEqual(['Marcus Reid', 'Callum', 'Rav', 'Leon', 'Priya', 'Sam'])
    expect(names('1. Al, 2. Bo')).toEqual(['Al', 'Bo'])
  })

  it('skips unfilled numbers and invisible direction marks', () => {
    expect(names('\u200e1. Marcus\n2.\n3.\n\u200e4. Rav')).toEqual(['Marcus', 'Rav'])
  })

  it('reads (GK) as a keeper without touching names that contain the letters', () => {
    expect(parsePickerList('5. Sam Okafor (GK)\nNathan gk\nGkay')).toEqual([
      { name: 'Sam Okafor', goalkeeper: true },
      { name: 'Nathan', goalkeeper: true },
      { name: 'Gkay', goalkeeper: false },
    ])
  })

  it('keeps one of a name listed twice', () => {
    expect(names('1. Sam\n2. sam (GK)')).toEqual(['Sam'])
  })
})
