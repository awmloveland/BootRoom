import { cn } from '@/lib/utils'
import { BodyText, CARD, CONTAINER, Label, SectionHeading } from '@/components/landing/ui'

const REGULARS = ['Marcus', 'Callum', 'Rav', 'Sofia', 'Sam', 'Jordan', 'Dylan', 'Priya']
const PAST_RESULTS = [
  { date: 'Wed 11 Mar', result: 'Drawn', colour: 'text-[#8ba4c4]' },
  { date: 'Wed 18 Mar', result: 'Team B by 2', colour: 'text-[#c4b5fd]' },
  { date: 'Wed 25 Mar', result: 'Team A by 2', colour: 'text-[#7dd3fc]' },
]

const STEPS = [
  {
    title: 'Paste in your regulars',
    body: 'One name per line, straight from your notes or the group chat.',
    visual: (
      <>
        <div className="flex flex-wrap gap-2">
          {REGULARS.map((name) => (
            <span key={name} className="rounded border border-[#38bdf8]/50 bg-[rgba(8,47,73,.55)] px-[11px] py-[7px] text-[13px] font-semibold text-[#7dd3fc]">
              {name}
            </span>
          ))}
        </div>
        <Label className="mt-3.5 tracking-[.08em]">8 players added</Label>
      </>
    ),
  },
  {
    title: 'Add a few past results',
    body: 'Optional, but around five games is enough for the team builder to know your players.',
    visual: PAST_RESULTS.map((game) => (
      <div key={game.date} className="flex justify-between border-b border-[#1b2c46] py-[9px] text-sm text-[#cfe0f4]">
        <span>{game.date}</span>
        <span className={cn('font-bold', game.colour)}>{game.result}</span>
      </div>
    )),
  },
  {
    title: 'Share one link',
    body: 'Players pick their own name and see their stats. You approve each person first.',
    visual: (
      <div className="rounded-lg border border-[#223a5c] bg-[#0a1421] px-4 py-3.5">
        <p className="text-sm text-[#cfe0f4]"><strong className="text-[#f4f9ff]">Priya Nair</strong> wants to join</p>
        <div className="mt-3 flex gap-2 font-grotesk text-[13px] font-bold">
          <span className="rounded border border-[#38bdf8] bg-[#38bdf8] px-3.5 py-2 text-[#05101d]">Approve</span>
          <span className="rounded border border-[#223a5c] px-3.5 py-2 text-[#cfe0f4]">Decline</span>
        </div>
      </div>
    ),
  },
]

export function SetupSteps() {
  return (
    <section id="setup" className="scroll-mt-[110px] border-y border-[#17263c] bg-[#0a1421]">
      <div className={cn(CONTAINER, 'py-12 sm:py-16 lg:py-24')}>
        <SectionHeading>Set up before the next kick-off.</SectionHeading>
        <BodyText>
          Your players do not need accounts to be on the team sheet, so you can get going on your own.
        </BodyText>
        <ol className="mt-9 grid gap-4 lg:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className={cn(CARD, 'shadow-none')}>
              <div className="flex flex-col justify-center border-b border-[#1b2c46] bg-[#0c1728] p-5 font-inter-body lg:min-h-[196px]">
                {step.visual}
              </div>
              <div className="px-5 pb-6 pt-[22px]">
                <h3 className="text-[21px] font-bold tracking-[-.02em] text-[#f4f9ff]">{i + 1}. {step.title}</h3>
                <p className="mt-2 font-inter-body text-sm leading-[1.6] text-[#8ba4c4]">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
