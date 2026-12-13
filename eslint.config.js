// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'dist-check/*', 'android/*', 'ios/*', 'supabase/functions/*', 'coverage/*'],
  },
  {
    // Security guardrails for all app code.
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Literal[value=/service_role|sb_secret_/]',
          message: 'Privileged Supabase keys must never appear in client code.',
        },
      ],
      'no-restricted-properties': [
        'error',
        {
          object: 'process.env',
          property: 'SUPABASE_SERVICE_ROLE_KEY',
          message: 'The service-role key must never be read by the client.',
        },
      ],
    },
  },
  {
    // UI layers talk to the backend only through feature service functions / hooks.
    files: ['src/app/**/*.{ts,tsx}', 'src/components/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: '@supabase/supabase-js', message: 'Use feature services in src/features/*.' },
            { name: '@/lib/supabase', message: 'Use feature services in src/features/*.' },
          ],
        },
      ],
    },
  },
]);
