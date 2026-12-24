require('@testing-library/jest-dom')

// Route tests call handlers directly, outside a request, where Next's own
// cookies() throws. A visitor with no cookies is the default; a test that
// needs some mocks next/headers itself.
jest.mock('next/headers', () => ({
  ...jest.requireActual('next/headers'),
  cookies: async () => ({ get: () => undefined, getAll: () => [] }),
}))
