import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { safeRedirectPath } from '@/lib/redirect'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  // Only ever a path on this site: `${origin}@evil.example` would leave it.
  const redirect = safeRedirectPath(searchParams.get('redirect'))

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      await supabase.rpc('claim_profile')
      // Apple and Google do not always pass on a name.
      const user = data?.user
      if (user && user.app_metadata?.provider !== 'email') {
        const { data: profile } = await supabase.from('profiles').select('first_name').eq('id', user.id).maybeSingle()
        if (profile && !profile.first_name) {
          return NextResponse.redirect(`${origin}/your-name?redirect=${encodeURIComponent(redirect)}`)
        }
      }
      return NextResponse.redirect(`${origin}${redirect}`)
    }
  }

  return NextResponse.redirect(`${origin}/sign-in?error=auth_callback`)
}
