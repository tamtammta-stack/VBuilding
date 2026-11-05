import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import importPlugin from 'eslint-plugin-import';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';

/**
 * Flat config (ESLint 9). Formatting rules are deliberately absent — Prettier owns those, and
 * `prettier` at the end of the list switches off anything that would fight it.
 */
export default [
  { ignores: ['dist', 'node_modules', 'coverage'] },

  js.configs.recommended,

  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.es2021 },
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    settings: {
      react: { version: 'detect' },
    },
    plugins: {
      react,
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
      import: importPlugin,
    },
    rules: {
      ...react.configs.recommended.rules,
      ...react.configs['jsx-runtime'].rules,
      ...reactHooks.configs.recommended.rules,

      // The app is plain JavaScript with no PropTypes anywhere, so this rule would flag every
      // component; what the props are is documented in each component's JSDoc instead.
      'react/prop-types': 'off',

      // --- correctness -------------------------------------------------------------------
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      eqeqeq: ['error', 'smart'],
      'no-var': 'error',
      'prefer-const': 'error',
      'react-hooks/exhaustive-deps': 'error',
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],

      // --- the size limits from CLAUDE.md, enforced ---------------------------------------
      'max-lines': ['warn', { max: 300, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': [
        'warn',
        { max: 150, skipBlankLines: true, skipComments: true, IIFEs: true },
      ],
      'max-depth': ['warn', 4],
      'max-params': ['warn', 6],
      complexity: ['warn', 15],

      // --- readability ---------------------------------------------------------------------
      'no-nested-ternary': 'warn',
      'no-else-return': 'warn',
      'prefer-template': 'warn',
      'object-shorthand': 'warn',
      'import/order': [
        'warn',
        {
          groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
          'newlines-between': 'never',
          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],
      'import/no-duplicates': 'error',
    },
  },

  // Locale files and generated constants are lists, not logic: the size limits do not apply.
  {
    files: ['src/i18n/**', 'src/api/permissions.js', 'src/api/enums.js'],
    rules: { 'max-lines': 'off' },
  },

  // Build scripts run under Node, not in the browser, and report progress on the console.
  {
    files: ['scripts/**/*.mjs'],
    languageOptions: { globals: { ...globals.node } },
    rules: { 'no-console': 'off' },
  },

  prettier,
];
