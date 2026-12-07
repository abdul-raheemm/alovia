import js from '@eslint/js'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  {
    ignores: [
      '**/node_modules',
      '**/dist',
      '**/dev-dist',
      'packages/shared/src/api-types.ts',
      'apps/patient-web/src/app/symptomBundle.generated.ts',
      'packages/shared/src/geneticBundle.generated.ts',
      'playwright-report',
      'test-results',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strict,
  jsxA11y.flatConfigs.recommended,
  reactHooks.configs.flat['recommended-latest'],
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    // CODE_STYLE.md §9: no console.log in committed code; errors go through reportError
    rules: { 'no-console': 'error' },
  },
  // DESIGN.md › Color: components use tokens from DESIGN_SYSTEM.md §3, never a colour literal
  {
    files: ['apps/*/src/**/*.{ts,tsx}', 'packages/*/src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...['Literal', 'TemplateElement'].map((node) => ({
          selector: `${node}[${node === 'Literal' ? 'value' : 'value.raw'}=/#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\\b|\\b(?:rgba?|hsla?|oklch|oklab)\\(/]`,
          message:
            'Use a colour token (var(--color-…) or a Tailwind token class), not a raw colour. See DESIGN.md › Color.',
        })),
      ],
    },
  },
  // build tooling (not app code) may print progress
  { files: ['scripts/**'], rules: { 'no-console': 'off' } },
)
