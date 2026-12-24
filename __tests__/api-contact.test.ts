import { getResendClient } from '@/lib/email/resend'
import { POST } from '@/app/api/contact/route'

jest.mock('@/lib/email/resend', () => ({ getResendClient: jest.fn() }))

const send = jest.fn()
const post = (body: unknown) => POST(new Request('http://localhost/api/contact', { method: 'POST', body: JSON.stringify(body) }))
const VALID = { email: ' sam@example.com ', message: ' Please delete my name ', website: '' }

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => {})
  send.mockReset().mockResolvedValue({ error: null })
  ;(getResendClient as jest.Mock).mockReturnValue({ emails: { send } })
  process.env.CONTACT_EMAIL = 'inbox@example.com'
})
afterAll(() => {
  delete process.env.CONTACT_EMAIL
})

it('emails the inbox, with replies going to the sender', async () => {
  expect((await post(VALID)).status).toBe(200)
  expect(send).toHaveBeenCalledWith(expect.objectContaining({
    to: 'inbox@example.com',
    replyTo: 'sam@example.com',
    text: expect.stringContaining('Please delete my name'),
  }))
})

it.each([
  ['no body', null],
  ['a bad address', { ...VALID, email: 'sam' }],
  ['two addresses', { ...VALID, email: 'a@example.com,b@example.com' }],
  ['an address with a line break', { ...VALID, email: 'a@example.com\nBcc: b@example.com' }],
  ['no message', { ...VALID, message: '  ' }],
  ['a message that is too long', { ...VALID, message: 'x'.repeat(2001) }],
])('refuses %s', async (_label, body) => {
  expect((await post(body)).status).toBe(400)
  expect(send).not.toHaveBeenCalled()
})

it('drops a message from a bot', async () => {
  expect((await post({ ...VALID, website: 'https://spam.example' })).status).toBe(200)
  expect(send).not.toHaveBeenCalled()
})

it('does not claim a message was sent when it was not', async () => {
  send.mockResolvedValue({ error: { message: 'quota' } })
  expect((await post(VALID)).status).toBe(502)
  delete process.env.CONTACT_EMAIL
  expect((await post(VALID)).status).toBe(502)
})
