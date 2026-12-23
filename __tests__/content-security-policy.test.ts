import { NextRequest } from 'next/server'
import nextConfig from '@/next.config'
import { contentSecurityPolicy, createNonce } from '@/lib/csp'
import { proxy } from '@/proxy'

const PROD = { NODE_ENV: 'production', NEXT_PUBLIC_SUPABASE_URL: 'https://abc.supabase.co/' }

function directive(policy: string, name: string) {
  return policy.split('; ').find((d) => d.startsWith(`${name} `))
}

describe('contentSecurityPolicy', () => {
  it('runs only scripts with the nonce, and reaches only this site and Supabase', () => {
    const policy = contentSecurityPolicy('abc123', PROD)
    expect(directive(policy, 'default-src')).toBe("default-src 'self'")
    expect(directive(policy, 'script-src')).toBe("script-src 'self' 'nonce-abc123' 'strict-dynamic'")
    expect(directive(policy, 'connect-src')).toBe("connect-src 'self' https://abc.supabase.co")
    expect(directive(policy, 'frame-src')).toBe("frame-src 'none'")
    expect(directive(policy, 'frame-ancestors')).toBe("frame-ancestors 'none'")
    expect(directive(policy, 'object-src')).toBe("object-src 'none'")
    expect(directive(policy, 'base-uri')).toBe("base-uri 'self'")
    expect(directive(policy, 'form-action')).toBe("form-action 'self'")
    expect(policy).toContain('upgrade-insecure-requests')
    expect(policy).not.toContain('unsafe-eval')
  })

  it('allows eval and the reload socket only in development', () => {
    const policy = contentSecurityPolicy('abc123', { ...PROD, NODE_ENV: 'development' })
    expect(directive(policy, 'script-src')).toContain("'unsafe-eval'")
    expect(directive(policy, 'connect-src')).toContain(' ws:')
    expect(policy).not.toContain('upgrade-insecure-requests')
  })

  it('still builds a policy when Supabase is not configured', () => {
    expect(directive(contentSecurityPolicy('abc123', { NODE_ENV: 'production' }), 'connect-src')).toBe("connect-src 'self'")
  })

  it('makes a new nonce every time', () => {
    expect(createNonce()).not.toBe(createNonce())
  })
})

describe('proxy', () => {
  const nonceOf = (policy: string | null) => policy?.match(/'nonce-([^']+)'/)?.[1]

  it('gives a page the same policy on the request, for Next, and the response, for the browser', async () => {
    const res = await proxy(new NextRequest('http://localhost/guides'))
    const policy = res.headers.get('Content-Security-Policy')
    expect(nonceOf(policy)).toBeTruthy()
    // NextResponse.next() carries the forwarded request headers under this prefix.
    expect(res.headers.get('x-middleware-request-content-security-policy')).toBe(policy)
  })

  it('uses a different nonce for each page load', async () => {
    const [a, b] = await Promise.all([
      proxy(new NextRequest('http://localhost/')),
      proxy(new NextRequest('http://localhost/')),
    ])
    expect(nonceOf(a.headers.get('Content-Security-Policy'))).not.toBe(nonceOf(b.headers.get('Content-Security-Policy')))
  })

  it('leaves API routes with the plain policy from next.config.js', async () => {
    const res = await proxy(new NextRequest('http://localhost/api/health'))
    expect(res.headers.get('Content-Security-Policy')).toBeNull()
    const [rule] = await nextConfig.headers()
    expect(rule.source).toBe('/:path*')
    expect(rule.headers).toContainEqual({ key: 'Content-Security-Policy', value: "default-src 'none'; frame-ancestors 'none'" })
  })
})
