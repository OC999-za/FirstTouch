import unicorn from 'eslint-plugin-unicorn'

export default [
  {
    ignores: [
      'node_modules/**',
      'dist/**',
      'uploads/**',
      'database/**',
    ],
  },
  {
    files: ['**/*.js'],
    plugins: { unicorn },
    rules: {
      'unicorn/filename-case': ['error', { case: 'pascalCase' }],
    },
  },
]