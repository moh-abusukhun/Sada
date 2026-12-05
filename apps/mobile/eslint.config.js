// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.expo/*', 'coverage/*'],
  },
  {
    files: ['src/domain/**/*.ts'],
    rules: {
      // Domain code is pure: no React, no I/O, no platform modules (ARCHITECTURE.md §3).
      'no-restricted-imports': [
        'error',
        { patterns: ['react', 'react-native', 'expo*', '*/db/*', '*/repositories/*', '*/services/*'] },
      ],
    },
  },
]);
