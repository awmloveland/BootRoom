import 'react-native-url-polyfill/auto'
import { createClient } from '@supabase/supabase-js'
import * as SecureStore from 'expo-secure-store'
import { SUPABASE_ANON_KEY, SUPABASE_URL } from './env'

/** Used for signing in only. League data goes through the website (lib/api.ts). */
export const supabase = createClient(SUPABASE_URL || 'https://unconfigured.invalid', SUPABASE_ANON_KEY || 'unconfigured', {
  auth: {
    storage: {
      getItem: (key) => SecureStore.getItemAsync(key),
      setItem: (key, value) => SecureStore.setItemAsync(key, value),
      removeItem: (key) => SecureStore.deleteItemAsync(key),
    },
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
})
