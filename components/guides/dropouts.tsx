import { CopyMessage } from '@/components/guides/CopyMessage'
import type { Guide } from '@/components/guides/types'
import { Bullets, DataTable, OurGame, P, Steps, Strong, WeekPicture, WeekPlan } from '@/components/guides/ui'

export const dropouts: Guide = {
  slug: 'how-to-deal-with-5-a-side-dropouts',
  topic: 'Filling the game',
  topicClass: 'text-[#7dd3fc]',
  title: 'How to fill your 5-a-side game when people drop out',
  description:
    'How many regulars you need for a weekly 5-a-side game, a cut-off that works, and what to do when someone drops out on the day.',
  summary: 'How many regulars you need, a cut-off that works, and what to do on the day.',
  intro:
    'Have more regulars than places, ask on the same day every week, and set a cut-off. Then a dropout means one message to the reserves, not a scramble.',
  picture: <WeekPicture />,
  sections: [
    {
      title: 'Work out how many regulars you need',
      body: (
        <>
          <P>
            Ten names in the chat will not give you ten players every week. Think about how often people really turn up, then
            use this table.
          </P>
          <DataTable
            head={['People turn up', 'Regulars for ten places']}
            rows={[['9 weeks in 10', '12'], ['3 weeks in 4', '14'], ['6 weeks in 10', '17'], ['Every other week', '20']]}
          />
          <P>
            These numbers cover an average week. Some weeks will fall short, so keep a few reserves as well: people who cannot
            commit but like a late call.
          </P>
        </>
      ),
    },
    {
      title: 'Run the same week every week',
      body: (
        <>
          <P>People answer faster when they know the question is coming. This is a pattern for a Wednesday game.</P>
          <WeekPlan />
          <OurGame>
            A WhatsApp poll goes up the day after the game, and people say in, out or maybe. It is first come, first served for
            10, 12 or 14 places, depending on the size of game. Anyone who misses the cut is a reserve, and takes the spot if
            someone drops out.
          </OurGame>
        </>
      ),
    },
    {
      title: 'Make the rules simple',
      body: (
        <Bullets
          items={[
            <><Strong>First to say yes gets the place.</Strong> When it is full, the next names become the reserves, in order.</>,
            <><Strong>A maybe is not a yes.</Strong> Maybes do not hold a place until they confirm.</>,
            <><Strong>Drop out in the group, not by private message.</Strong> Everyone can see there is a place, and you do not have to pass it on.</>,
            <><Strong>After the cut-off, you still pay</Strong> unless someone takes your place.</>,
          ]}
        />
      ),
    },
    {
      title: 'Copy these messages',
      body: (
        <>
          <CopyMessage title="With the poll" text="Wednesday, 8pm. Ten places, first come, first served. In, out or maybe by Monday at 6pm please." />
          <CopyMessage title="Calling the reserves" text="One place free for Wednesday at 8pm. Priya, you are first reserve. Can you let me know by 5pm? Harry is next." />
        </>
      ),
    },
    {
      title: 'If someone drops out on the day',
      body: (
        <Steps
          items={[
            { title: 'Ask every reserve at once.', body: 'There is no time to go down the list, so take the first yes.' },
            { title: 'Ask the player to help find cover.', body: 'They may know someone who can play.' },
            { title: 'Play with what you have.', body: 'Eight is a good game of four against four. Nine works if the four get the stronger players.' },
          ]}
        />
      ),
    },
    {
      title: 'Know when to call it off',
      body: (
        <P>
          Choose your minimum number and the time you will decide, and tell the group both. Check how much notice your venue
          needs first, because you may still have to pay for a late cancellation.
        </P>
      ),
    },
    {
      title: 'Do not do it all yourself',
      body: (
        <P>
          Ask one other person to share the job. They can post the message when you are away, and the game does not stop when
          you do.
        </P>
      ),
    },
  ],
  cta: {
    title: 'Once you know who is in, the rest is quick.',
    body: 'Craft Football does not collect the yes and no replies, so keep those in your group chat. When you have your names, tap them in for even teams, record the result and keep the table going. Called-off weeks are recorded too.',
  },
}
