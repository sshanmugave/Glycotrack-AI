module.exports = {
  testEnvironment: 'node',
  setupFiles: ['<rootDir>/tests/jestEnv.js'],
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
  testMatch: ['**/tests/**/*.test.js'],
  testTimeout: 60000,
  verbose: true,
};
