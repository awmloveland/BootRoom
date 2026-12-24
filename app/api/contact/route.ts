// app/api/contact/route.ts
// The contact form on /privacy. Emails the site's inbox, whose address is only
// ever on the server. Anyone may call this, so it never writes to an address
// the sender chose, and Vercel's firewall limits how often one visitor can.
import { NextResponse } from 'next/server'
import { getResendClient } from '@/lib/email/resend'
import { MAX_CONTACT_MESSAGE } from '@/lib/contact'

const MAX_EMAIL = 254

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const email = typeof body?.email === 'string' ? body.email.trim() : ''
  const message = typeof body?.message === 'string' ? body.message.trim() : ''

  if (email.length > MAX_EMAIL || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email)) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 })
  }
  if (!message) return NextResponse.json({ error: 'Write a message first.' }, { status: 400 })
  if (message.length > MAX_CONTACT_MESSAGE) {
    return NextResponse.json({ error: `Keep your message under ${MAX_CONTACT_MESSAGE} characters.` }, { status: 400 })
  }
  // Only a bot fills in the field people cannot see. It is told all went well.
  if (body.website) return NextResponse.json({ ok: true })

  try {
    const to = process.env.CONTACT_EMAIL
    if (!to) throw new Error('Missing CONTACT_EMAIL')
    const { error } = await getResendClient().emails.send({
      from: 'Craft Football <notifications@craft-football.com>',
      to,
      replyTo: email,
      subject: 'Message from the Craft Football contact form',
      text: `From: ${email}\n\n${message}\n\nReply to this email to answer them. Nobody has checked that the address above is really theirs.`,
    })
    if (error) throw error
  } catch (error) {
    console.error('[contact] send failed', error)
    return NextResponse.json({ error: 'Your message was not sent. Try again in a few minutes.' }, { status: 502 })
  }
  return NextResponse.json({ ok: true })
}
