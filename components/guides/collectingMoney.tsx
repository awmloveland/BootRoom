import { CopyMessage } from '@/components/guides/CopyMessage'
import type { Guide } from '@/components/guides/types'
import { Bullets, DataTable, MoneyPicture, OurGame, P, Steps, Strong } from '@/components/guides/ui'

export const collectingMoney: Guide = {
  slug: 'how-to-collect-5-a-side-money',
  topic: 'Collecting money',
  topicClass: 'text-[#bef264]',
  title: 'How to collect 5-a-side money without the chasing',
  description:
    'Set one price, one deadline and a written list. How to collect 5-a-side money each week, with reminder messages you can copy.',
  summary: 'One price, one deadline and a written list. Includes messages you can copy.',
  intro:
    'Set one price and one deadline, keep a written list, and let the list do the asking. Here is how to do each, with messages you can copy.',
  picture: <MoneyPicture />,
  sections: [
    {
      title: 'Set a price that survives a no-show',
      body: (
        <>
          <P>
            If you divide the pitch cost by a full house, you lose money the first time someone does not turn up. Round up
            instead. This example uses a £60 pitch and ten places.
          </P>
          <DataTable
            head={['Players who pay', 'At £6 each', 'At £7 each']}
            rows={[
              ['10', '£60, breaks even', '£70, £10 over'],
              ['9', '£54, £6 short', '£63, £3 over'],
              ['8', '£48, £12 short', '£56, £4 short'],
            ]}
          />
          <P>Tell people where the extra goes. Nobody should have to wonder.</P>
          <OurGame>
            We each pay £7. Pitch prices change from place to place, so there is usually a few pence per person left over.
            It goes into a kitty that helps pay for balls, bibs, a team night out or a free game.
          </OurGame>
        </>
      ),
    },
    {
      title: 'Decide when people pay',
      body: (
        <>
          <DataTable
            head={['When', 'Good for', 'The catch']}
            rows={[
              ['Before the game', 'Groups with late dropouts, as the place is already paid for', 'You have to check payments before kick-off'],
              ['Straight after', 'Regular groups who know each other', 'Needs a list and a reminder'],
              ['Monthly, up front', 'Covering a block booking', 'Needs a rule for weeks people miss'],
            ]}
          />
          <P>If you are always chasing, move to paying before the game. A place is confirmed when the money arrives.</P>
        </>
      ),
    },
    {
      title: 'Agree the awkward rules early',
      body: (
        <>
          <P>These are much easier to settle before anyone has broken one. Post them once and pin the message.</P>
          <Bullets
            items={[
              <><Strong>Late dropouts:</Strong> pull out after the cut-off and you still pay, unless someone takes your place.</>,
              <><Strong>Guests:</Strong> whoever brings a guest pays for them.</>,
              <><Strong>Called-off games:</Strong> nobody pays, unless the venue still charges you.</>,
            ]}
          />
        </>
      ),
    },
    {
      title: 'Copy these messages',
      body: (
        <>
          <CopyMessage title="After the game" text="Thanks all. £7 each for tonight please, by Friday. Send it to [your payment details] with your name as the reference." />
          <CopyMessage title="The reminder, for the group" text="Still to pay for Wednesday: Dylan £7, Leon £14 (with a guest). By Sunday please, so I can settle the pitch." />
          <CopyMessage title="The private one" text="Hi Dylan, you have three games outstanding: 4, 11 and 18 March, so £21 in all. Can you send it over before Wednesday?" />
          <P>
            Give the dates and the total each time. It is easier to pay a clear amount than to answer “you owe me for a few
            games”.
          </P>
        </>
      ),
    },
    {
      title: 'Keep the list as you go',
      body: (
        <P>
          Write down who played on the night. Payments can be checked later in your bank account, but nobody will remember who
          was there three weeks ago. A name, a date and a tick is enough.
        </P>
      ),
    },
    {
      title: 'When someone still does not pay',
      body: (
        <>
          <Steps
            items={[
              { title: 'Keep posting the list.', body: 'Send the same short message to the group every day, with who still owes and how much. Keep it friendly and let the list do the work.' },
              { title: 'Then ask privately.', body: 'They may have forgotten, or money may be tight. The group chat is the wrong place to find out why.' },
              { title: 'Ask them to clear it before they next play.', body: 'Keep it matter-of-fact, and use the same rule for everyone. Once they are square, they are welcome back.' },
            ]}
          />
          <OurGame>
            The person who runs our payments copies the list from Craft Football and pastes it into the chat every day until
            the money is in. It really works.
          </OurGame>
        </>
      ),
    },
  ],
  cta: {
    title: 'Keep the list without the spreadsheet.',
    body: 'Set what a game costs. Craft Football works out who owes what from who played, puts guests on the tab of whoever brought them, and writes the message for your group chat. It does not take payments, so people pay you the way they do now. Only league admins can see it.',
  },
}
