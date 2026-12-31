import { svgIcon } from '@veylo-ui/internal-shared/svg-icon'
import { defineConfig } from 'tsdown'
import Vue from 'unplugin-vue/rolldown'

export default defineConfig({
  entry: [
    'src/index.ts',
    'src/components/alert/index.ts',
    'src/components/button/index.ts',
    'src/components/button-group/index.ts',
    'src/components/switch/index.ts',
    'src/composables/index.ts',
    'src/types/index.ts',
    'src/utils/index.ts',
    'src/symbols.ts',
  ],
  format: ['esm'],
  dts: {
    tsc: {
      vue: true,
    },
  },
  plugins: [
    svgIcon(),
    Vue({ isProduction: true }),
  ],
  clean: true,
  sourcemap: true,
  fixedExtension: true,
})
