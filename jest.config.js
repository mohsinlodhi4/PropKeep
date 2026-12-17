const moduleNameMapper = {
  '^@/assets/(.*)$': '<rootDir>/assets/$1',
  '^@/(.*)$': '<rootDir>/src/$1',
};
const ignored = ['/node_modules/', '/dist/', '/dist-check/', '/android/', '/ios/'];

/** @type {import('jest').Config} */
module.exports = {
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/app/**', '!src/**/*.d.ts', '!src/types/**'],
  projects: [
    {
      // npm test — fast, no backend needed.
      displayName: 'unit',
      preset: 'jest-expo',
      setupFiles: ['<rootDir>/jest.setup.js'],
      moduleNameMapper,
      testPathIgnorePatterns: [...ignored, '<rootDir>/__tests__/integration/'],
    },
    {
      // npm run test:integration — real HTTP calls to the LOCAL Supabase stack.
      displayName: 'integration',
      preset: 'jest-expo/node',
      moduleNameMapper,
      testMatch: ['<rootDir>/__tests__/integration/**/*.test.ts'],
      testPathIgnorePatterns: ignored,
      testTimeout: 30000,
    },
  ],
};
