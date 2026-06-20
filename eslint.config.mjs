export default [
  {
    files: ['src/**/*.js'],
    languageOptions: {
      ecmaVersion: 2021,
      sourceType: 'script',
      globals: {
        console: 'readonly',
        Drive: 'readonly',
        GmailApp: 'readonly',
        HtmlService: 'readonly',
        LockService: 'readonly',
        MailApp: 'readonly',
        PropertiesService: 'readonly',
        ScriptApp: 'readonly',
        Session: 'readonly',
        SpreadsheetApp: 'readonly',
        Utilities: 'readonly',
      },
    },
    rules: {
      'no-unused-vars': [
        'warn',
        {
          args: 'none',
          caughtErrors: 'none',
          varsIgnorePattern: '^(onOpen|DG_.*)$',
        },
      ],
      'no-var': 'off',
      'prefer-const': 'off',
    },
  },
];
