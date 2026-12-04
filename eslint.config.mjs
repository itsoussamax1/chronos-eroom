import coreWebVitals from 'eslint-config-next/core-web-vitals'
import typescript from 'eslint-config-next/typescript'

const config = [
  { ignores: ['.claude/**', '.next/**', 'node_modules/**', 'next-env.d.ts', 'playwright-report/**', 'test-results/**'] },
  ...coreWebVitals,
  ...typescript,
  {
    // Règles React Compiler : en avertissement tant que T02c/T05c/T06 n'ont pas corrigé les composants concernés.
    // À repasser en 'error' à la porte G3.
    rules: {
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/refs': 'warn',
    },
  },
]
export default config
