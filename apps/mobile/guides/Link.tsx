import { router, type Href } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import type { ReactNode } from 'react'
import { T } from '~/ui'

/** Stands in for next/link: app pages open here, anything else in a browser sheet. */
export default function Link({ href, children }: { href: string; children: ReactNode; className?: string }) {
  return (
    <T tone="sky" size={16} onPress={() => (href.startsWith('/') ? router.push(href as Href) : WebBrowser.openBrowserAsync(href))}>
      {children}
    </T>
  )
}
