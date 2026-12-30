import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';
import globals from 'globals';

export default [
  { ignores: ['dist/', 'node_modules/', '.astro/', 'public/vendor/', 'dist-api/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      // Bảo mật: cấm các API thực thi chuỗi hoặc chèn HTML thô.
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-restricted-properties': [
        'error',
        { property: 'innerHTML', message: 'Không gán innerHTML. Dùng textContent hoặc tạo phần tử DOM.' },
        { property: 'outerHTML', message: 'Không dùng outerHTML.' },
        { property: 'insertAdjacentHTML', message: 'Không dùng insertAdjacentHTML.' },
      ],
      'no-restricted-syntax': [
        'error',
        { selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']", message: 'Cấm dangerouslySetInnerHTML.' },
      ],
    },
  },
];
