// Who is signed in and which leagues they can switch to, for the bar at the top.
import type { AccountData, AppHome, HomeLeague } from '@/lib/appTypes'
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { api } from '~/lib/api'
import { useAuth } from './AuthProvider'

interface Nav { leagues: Pick<HomeLeague, 'slug' | 'name' | 'isAdmin'>[]; platformAdmin: boolean; name: string }

const EMPTY: Nav = { leagues: [], platformAdmin: false, name: '' }
const NavContext = createContext<Nav & { reload: () => void }>({ ...EMPTY, reload: () => {} })

export function NavProvider({ children }: { children: React.ReactNode }) {
  const { userId, user } = useAuth()
  const [nav, setNav] = useState<{ userId: string | null; data: Nav }>({ userId: null, data: EMPTY })
  const latest = useRef(userId)
  latest.current = userId

  const reload = useCallback(async () => {
    if (!userId) return
    // The bar still works without these, so a failure (no signal) keeps what it had.
    const [home, account] = await Promise.all([
      api<AppHome>('/api/app/home').catch(() => null),
      api<AccountData>('/api/app/account').catch(() => null),
    ])
    if (latest.current !== userId) return
    setNav((old) => {
      const before = old.userId === userId ? old.data : EMPTY
      return {
        userId,
        data: {
          leagues: home?.leagues ?? before.leagues,
          platformAdmin: home?.platformAdmin ?? before.platformAdmin,
          name: account ? `${account.firstName} ${account.lastName}`.trim() : before.name,
        },
      }
    })
  }, [userId])

  useEffect(() => { reload() }, [reload])

  const data = nav.userId === userId ? nav.data : EMPTY
  return <NavContext.Provider value={{ ...data, name: data.name || user?.email || '', reload }}>{children}</NavContext.Provider>
}

export const useNav = () => useContext(NavContext)
