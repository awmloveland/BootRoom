import type { User } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '~/lib/supabase'

interface Auth {
  loading: boolean
  user: User | null
  userId: string | null
}

const AuthContext = createContext<Auth>({ loading: true, user: null, userId: null })

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<Auth>({ loading: true, user: null, userId: null })

  useEffect(() => {
    const set = (user: User | null) => setAuth({ loading: false, user, userId: user?.id ?? null })
    supabase.auth.getSession().then(({ data }) => set(data.session?.user ?? null)).catch(() => set(null))
    const { data } = supabase.auth.onAuthStateChange((_event, session) => set(session?.user ?? null))
    return () => data.subscription.unsubscribe()
  }, [])

  return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>
}

export function useAuth(): Auth {
  return useContext(AuthContext)
}
