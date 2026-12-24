import Link from 'next/link'
import type { Guide } from '@/components/guides/types'
import { SnakePicture, TeamDraft } from '@/components/guides/TeamDraft'
import { Bullets, OurGame, P, Steps } from '@/components/guides/ui'

const FA_ARTICLE = 'https://www.thefa.com/bootroom/resources/coaching/5-top-tips-to-prevent-mismatched-games'
const LINK = 'text-[#7dd3fc] underline underline-offset-2 hover:text-white'

export const fairTeams: Guide = {
  slug: 'how-to-pick-fair-teams',
  topic: 'Picking teams',
  topicClass: 'text-[#c4b5fd]',
  title: 'How to pick fair teams for 5-a-side',
  description:
    'Share out the keepers, rank everyone else, then deal them out in a snake. Five steps to fair 5-a-side teams, plus what to do with odd numbers.',
  summary: 'Share out the keepers, rank everyone else, then deal them out in a snake.',
  intro:
    'Give each side a keeper, rank everyone else who is playing, then deal them out in a snake. It is as quick as captains taking turns, and much fairer.',
  picture: <SnakePicture />,
  sections: [
    {
      title: 'Why taking turns is unfair',
      body: (
        <>
          <P>
            When two captains take turns, whoever picks first gets the better player in every round. The gap looks small
            each time, but it adds up in the same direction.
          </P>
          <P>
            Say you have eight outfield players, ranked 1 (strongest) to 8. Taking turns gives one side 1, 3, 5 and 7, and
            the other 2, 4, 6 and 8. In a snake, the second side picks twice in a row, then the first side does, and the
            rankings come out level.
          </P>
          <TeamDraft />
          <OurGame>
            Before Craft Football we tried random number generators, ChatGPT and picking the teams ourselves. There were
            plenty of games where everyone knew by halfway that the teams were unfair, and one side was 10-0 up.
          </OurGame>
        </>
      ),
    },
    {
      title: 'Pick the teams in five steps',
      body: (
        <>
          <Steps
            items={[
              { title: 'List who is playing tonight.', body: 'Not who usually plays. One late change can tip a small-sided game.' },
              { title: 'Put a keeper on each side.', body: 'If only one person likes going in goal, give the other side a stronger outfield player and let them rotate.' },
              { title: 'Rank everyone else.', body: 'Go on how they play now, not two years ago. If an exact order starts an argument, sort people into strong, middle and newer groups instead.' },
              { title: 'Deal them out in a snake.', body: 'One to Team A, two to Team B, two to Team A, and so on until everyone has a side.' },
              { title: 'Look for one swap.', body: 'Check the list below, and swap two players of similar standard if something is off.' },
            ]}
          />
          <P>
            In a hurry? Our <Link href="/team-picker" className={LINK}>free team picker</Link> does it for you: paste in the
            names, mark the keepers and the stronger players, and it finds even teams. No sign-up needed.
          </P>
        </>
      ),
    },
    {
      title: 'Check these before you share the teams',
      body: (
        <Bullets
          items={[
            'Does each side have someone happy to defend?',
            'Are the quickest players split up?',
            'Are the new faces shared out? You know least about them, so do not put them all on one side.',
            'Do the same few friends always end up together? Split them now and then.',
          ]}
        />
      ),
    },
    {
      title: 'What to do with an odd number',
      body: (
        <P>
          With nine players, put the stronger names in the four and the extra player on the other side. If that still feels
          uneven, rotate one player off every few minutes and play four against four.
        </P>
      ),
    },
    {
      title: 'If it is one-sided by half-time',
      body: (
        <>
          <P>
            Change the teams. In an{' '}
            <Link href={FA_ARTICLE} className={LINK}>FA article on mismatched games</Link>,
            coach Jack Walton describes an under-14s match that was 6-0 at half-time. The coaches mixed up the teams, and the
            second half finished 3-3.
          </P>
          <P>
            Swapping one strong player for one weaker one is often enough. Agree beforehand that you might do it, so nobody
            takes it personally.
          </P>
        </>
      ),
    },
    {
      title: 'Use results, not memory',
      body: (
        <>
          <P>
            Most of us remember the last game and the best goal. A simple record is fairer: three points for a win, one for a
            draw, divided by games played.
          </P>
          <P>
            Give it time before you trust it. Someone who has won two out of two is not proven to be better than someone who
            has won 14 out of 20. Until a player has a few games behind them, use your own judgement.
          </P>
        </>
      ),
    },
  ],
  cta: {
    title: 'Or let the results pick the teams.',
    body: 'Tap in who is playing. Craft Football weighs each player’s results, who can keep goal and how recently they have played, then offers up to five even splits. Swap anyone you like before you share them.',
  },
}
