import { BodyText, FeatureSection, Label } from '@/components/landing/ui'

export function ResultsSection() {
  return (
    <FeatureSection
      id="results"
      band
      label="At the final whistle"
      labelClass="text-[#38bdf8]"
      title="Full time. Straight to the group chat."
      copy={
        <>
          <BodyText>
            Pick the winner, set the margin, add a note if there was drama. The match card is saved and the message
            writes itself: streaks, milestones, upsets and the latest table.
          </BodyText>
          <BodyText>Teams and season tables share the same way, each with its own picture.</BodyText>
        </>
      }
    >
      <div className="rounded-xl border border-[#1b2c46] bg-[#0c1728] p-3.5 font-inter-body text-sm leading-[1.55] text-[#eaf2ff] sm:p-6">
        <Label className="pb-3.5">Wednesday Football · Group chat</Label>
        <div className="ml-auto max-w-[480px] rounded-xl rounded-br bg-[#12304a] p-2">
          <div className="rounded-lg border-b-4 border-[#38bdf8] bg-[#060b14] px-[18px] pb-4 pt-[18px]">
            <Label className="tracking-[.08em]">Wednesday Football · Week 14</Label>
            <div className="mt-3.5 grid gap-x-5 gap-y-3.5 sm:grid-cols-2">
              <p className="font-grotesk text-[32px] font-bold leading-[1.02] tracking-[-.03em] text-[#f4f9ff]">
                Team A <span className="block text-[#7dd3fc]">win by 2</span>
              </p>
              <div className="space-y-2 text-[13px] font-semibold leading-[1.45] text-[#f4f9ff]">
                <p className="text-[#bef264]">Sofia Marsh on a 3-game winning streak</p>
                <p>Rav Singh played their 50th game tonight</p>
              </div>
            </div>
          </div>
          <div className="space-y-3 px-2.5 pb-1.5 pt-3">
            <p>⚽ Wednesday Football · Week 14<br />📅 Wed 25 Mar · 5-a-side</p>
            <p>🏆 Team A win! (+2 goals)<br />🔵 Marcus Reid, Callum Shaw, Rav Singh, Sofia Marsh, Sam Okafor</p>
            <p>🔥 Sofia Marsh on a 3-game winning streak</p>
            <p>🎖️ Rav Singh played their 50th game tonight</p>
          </div>
        </div>
        <div className="mt-3 max-w-[260px] rounded-xl rounded-bl bg-[#17263c] px-3.5 py-2.5">
          <p className="text-xs font-bold text-[#c4b5fd]">Dylan</p>
          <p>We go again next week</p>
        </div>
      </div>
    </FeatureSection>
  )
}
