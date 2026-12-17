import base from '@incident/config/eslint/base';

export default [
  ...base,
  {
    // Nest injects classes by their runtime type, so these imports must stay value imports.
    rules: { '@typescript-eslint/consistent-type-imports': 'off' },
  },
];
