import Vue from 'unplugin-vue/vite'
import { defineConfig } from 'vitest/config'
import { svgIcon } from './internal/shared/src/svg-icon.ts'

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'shared',
          root: './internal/shared',
          environment: 'node',
          include: ['src/**/*.test.ts'],
        },
      },
      {
        test: {
          name: 'primitives',
          root: './packages/primitives',
          environment: 'node',
          include: ['src/**/*.test.ts'],
        },
      },
      {
        plugins: [
          svgIcon(),
          Vue(),
        ],
        test: {
          name: 'vue',
          root: './packages/vue',
          environment: 'node',
          include: ['src/**/*.test.ts'],
        },
      },
      {
        plugins: [
          svgIcon(),
          Vue(),
        ],
        test: {
          name: 'flux',
          root: './packages/flux',
          environment: 'node',
          include: ['src/**/*.test.ts'],
        },
      },
    ],
  },
})
