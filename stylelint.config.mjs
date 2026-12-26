import stylelint from 'stylelint'

const requireLayerComponentsRule = stylelint.createPlugin(
  'veylo/require-layer-components',
  (primary) => {
    return (root, result) => {
      if (!primary)
        return

      for (const node of root.nodes) {
        if (node.type === 'comment')
          continue
        if (node.type === 'atrule' && node.name === 'import')
          continue
        if (node.type === 'atrule' && node.name === 'layer' && node.params.trim() === 'components')
          continue

        stylelint.utils.report({
          result,
          ruleName: 'veylo/require-layer-components',
          message: 'Component CSS rules must be wrapped inside `@layer components { ... }` (veylo/require-layer-components).',
          node,
        })
      }
    }
  },
)

/** @type {import('stylelint').Config} */
export default {
  extends: ['stylelint-config-standard'],
  plugins: ['stylelint-use-logical-spec', requireLayerComponentsRule],
  rules: {
    // Hard Gate 1: Zero @apply
    'at-rule-disallowed-list': ['apply'],

    // Hard Gate 2: No illegal !important
    'declaration-no-important': true,

    // Hard Gate 6: Zero handwritten browser vendor prefixes (Lightning CSS handles prefixing)
    'at-rule-no-vendor-prefix': true,
    'media-feature-name-no-vendor-prefix': true,
    'property-no-vendor-prefix': true,
    'selector-no-vendor-prefix': true,
    'value-no-vendor-prefix': true,

    // Hard Gate 13: CSS logical properties (RTL-ready by default)
    'liberty/use-logical-spec': 'always',

    // Allow Tailwind v4 @theme & standard modern CSS at-rules
    'at-rule-no-unknown': [
      true,
      {
        ignoreAtRules: ['theme', 'layer', 'starting-style'],
      },
    ],
    // Preserve clean BEM class naming (block__slot--modifier)
    'selector-class-pattern': [
      '^[a-z][a-z0-9-]*(?:__[a-z][a-z0-9-]*)?(?:--[a-z][a-z0-9-]*)?$',
      {
        message: 'Expected class selector to follow prefix-free BEM naming (`block`, `block__slot`, `block--modifier`).',
      },
    ],
    // Allow component-private CSS custom properties (`--_btn-*` or `--btn-_internal`)
    'custom-property-pattern': null,
    // Allow modern OKLCH / color-mix / nested rules cleanly
    'hue-degree-notation': 'number',
    'custom-property-empty-line-before': null,
    'import-notation': 'string',
    'no-descending-specificity': null,
  },
  overrides: [
    {
      // Component CSS files: strict @layer components, zero color-mix, zero React Aria ="true" & data-closed misuse
      files: ['packages/styles/src/components/**/*.css'],
      rules: {
        'veylo/require-layer-components': true,
        'function-disallowed-list': ['color-mix'],
        'selector-disallowed-list': [
          /\[data-[a-z-]+=["']true["']\]/,
          /\[data-closed\]/,
        ],
      },
    },
    {
      // Global accessibility reduced-motion fallback is the sole allowed !important exception (styles-architecture.md §2.2)
      files: ['packages/styles/src/base/reset.css'],
      rules: {
        'declaration-no-important': null,
      },
    },
  ],
}
