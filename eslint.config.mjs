import antfu from '@antfu/eslint-config'

export default antfu(
  {
    vue: true,
    typescript: true,
    stylistic: {
      indent: 2,
      quotes: 'single',
      semi: false,
    },
    markdown: false,
    pnpm: false,
    ignores: [
      '**/dist/**',
      '**/.nuxt/**',
      '**/.output/**',
      '**/coverage/**',
      'docs/architecture/**',
      'skills/**',
      'packages/*/llms/**',
    ],
  },
  {
    files: ['**/*.vue'],
    rules: {
      // AGENTS.md Red Line #3: Prefix-free PascalCase component tags in templates
      'vue/component-name-in-template-casing': [
        'error',
        'PascalCase',
        {
          registeredComponentsOnly: false,
        },
      ],
      // Prefix-free PascalCase component names (`Button`, `Input`, `Select`, `Dialog`) are intentional
      'vue/no-reserved-component-names': 'off',
    },
  },
)
