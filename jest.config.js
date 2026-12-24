// Tests build their clocks with new Date(y, m, d, h), meaning league time.
// Pin the zone so they pass on any machine (CI runs in UTC).
process.env.TZ = 'Europe/London'

/** @type {import('jest').Config} */
const config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
    // Next resolves 'server-only' itself; Jest gets the same no-op module.
    '^server-only$': '<rootDir>/node_modules/next/dist/compiled/server-only/empty.js',
  },
  transform: {
    '^.+\\.tsx?$': ['ts-jest', {
      tsconfig: 'tsconfig.test.json',
    }],
  },
  // Only files ending in .test.ts(x) are treated as test files — lets
  // shared fixtures/helpers live under __tests__/helpers without being run.
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/apps/'],
  modulePathIgnorePatterns: ['<rootDir>/apps/'],
  testMatch: ['**/__tests__/**/*.test.[jt]s?(x)', '**/?(*.)+(spec|test).[jt]s?(x)'],
}

module.exports = config
