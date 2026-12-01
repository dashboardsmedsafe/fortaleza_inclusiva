import coreWebVitals from 'eslint-config-next/core-web-vitals'
import typescript from 'eslint-config-next/typescript'

// `next lint` saiu no Next 16 — lint roda direto com `eslint` (script "lint" no package.json).
// Regras de qualidade de React 19 que o código antigo ainda viola ficam como aviso, não erro.
export default [
  ...coreWebVitals,
  ...typescript,
  { ignores: ['.next/**', 'node_modules/**', 'scripts/**', 'data/**', 'data-core/**', 'public/**'] },
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'warn',
      '@next/next/no-img-element': 'warn',
      'react-hooks/exhaustive-deps': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/purity': 'warn',
      'react-hooks/refs': 'warn',
      'react-hooks/immutability': 'warn',
      'react-hooks/static-components': 'warn',
      'react-hooks/preserve-manual-memoization': 'warn',
      'react/no-unescaped-entities': 'off', // aspas em texto pt-BR renderizam normal
      'react/display-name': 'off', // só disparava em render-props de recharts, não em componentes
      '@typescript-eslint/no-unused-vars': ['warn', { varsIgnorePattern: '^_', argsIgnorePattern: '^_', ignoreRestSiblings: true }],
      'prefer-const': 'warn',
    },
  },
  // <Image> do @react-pdf não tem alt (não é <img> do DOM)
  { files: ['src/components/pdf*/**'], rules: { 'jsx-a11y/alt-text': 'off' } },
]
