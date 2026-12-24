import { router } from 'expo-router'
import { LeagueScreen } from '~/ui/LeagueScreen'
import { Button, Card, T } from '~/ui'
import { leagueUrl, send } from '~/ui/share'

export default function More() {
  return (
    <LeagueScreen>
      {({ league, role, isAdmin, isAuthenticated, share }) => {
        const go = (page: 'records' | 'lineup-lab' | 'admin' | 'settings') => () => router.navigate(`/${league.slug}/${page}`)
        return (
          <>
            {league.bio ? <Card><T tone="muted">{league.bio}</T></Card> : null}
            {role && <Button kind="outline" title="Records" onPress={go('records')} />}
            {isAuthenticated && <Button kind="outline" title="Line-up Lab" onPress={go('lineup-lab')} />}
            {isAdmin && <Button kind="outline" title="Money" onPress={go('admin')} />}
            {isAdmin && <Button kind="outline" title="League settings" onPress={go('settings')} />}
            <Button title="Share league" onPress={() => send(`${league.name} on Craft Football\n${leagueUrl(league.slug, share.leagueToken)}`)} />
            <Button kind="quiet" title="Report this league" onPress={() => router.push({ pathname: '/contact', params: { report: league.slug } })} />
            <Button kind="quiet" title="Account" onPress={() => router.push(isAuthenticated ? '/account' : '/sign-in')} />
          </>
        )
      }}
    </LeagueScreen>
  )
}
