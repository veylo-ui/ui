import { defineConfig } from 'tsdown'
import Vue from 'unplugin-vue/rolldown'

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  dts: {
    tsc: {
      vue: true,
    },
  },
  plugins: [
    Vue({ isProduction: true }),
  ],
  clean: true,
  sourcemap: true,
  fixedExtension: true,
})
