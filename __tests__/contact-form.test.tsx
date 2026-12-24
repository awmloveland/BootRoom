/**
 * @jest-environment jsdom
 */
import { fireEvent, render, screen } from '@testing-library/react'
import { ContactForm } from '@/components/ContactForm'

const fetchMock = jest.fn()
beforeEach(() => {
  fetchMock.mockReset()
  global.fetch = fetchMock
})

function send() {
  render(<ContactForm />)
  fireEvent.change(screen.getByLabelText('Your email address'), { target: { value: 'sam@example.com' } })
  fireEvent.change(screen.getByLabelText('Your message'), { target: { value: 'Please delete my name' } })
  fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
}

it('sends the message and says so', async () => {
  fetchMock.mockResolvedValue({ ok: true })
  send()
  expect(await screen.findByText(/Message sent/)).toBeInTheDocument()
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ email: 'sam@example.com', message: 'Please delete my name', website: '' })
})

it('keeps the message and shows why when it is not sent', async () => {
  fetchMock.mockResolvedValue({ ok: false, status: 502, json: async () => ({ error: 'Your message was not sent.' }) })
  send()
  expect(await screen.findByRole('alert')).toHaveTextContent('Your message was not sent.')
  expect(screen.getByLabelText('Your message')).toHaveValue('Please delete my name')
})

it('says to wait when the firewall stops too many messages', async () => {
  fetchMock.mockResolvedValue({ ok: false, status: 429 })
  send()
  expect(await screen.findByRole('alert')).toHaveTextContent('Try again in a few minutes')
})
