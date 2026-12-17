import react from '@incident/config/eslint/react';

export default [
  ...react,
  {
    // A component library exports variants and helpers next to components; HMR does not apply.
    rules: { 'react-refresh/only-export-components': 'off' },
  },
];
