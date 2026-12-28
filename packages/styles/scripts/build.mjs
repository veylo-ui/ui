import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, relative, resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { browserslistToTargets, transform } from 'lightningcss'

const __dirname = dirname(fileURLToPath(import.meta.url))
const rootDir = resolve(__dirname, '..')
const srcDir = join(rootDir, 'src')
const distDir = join(rootDir, 'dist')

// Browser compatibility baseline aligned with Vue 3 & @ui-sdk (native Top Layer, OKLCH, color-mix, @layer)
const targets = browserslistToTargets([
  'chrome >= 114',
  'safari >= 17',
  'firefox >= 125',
  'edge >= 114',
])

// Files containing Tailwind v4 `@theme` directives or top-level orchestration `@import`s
// are preserved verbatim so Tailwind v4 can statically scan `@theme inline` and `@ui-sdk/core/layer.css`.
const PASSTHROUGH_FILES = new Set([
  'index.css',
  'layer.css',
  'themes/tailwind.css',
  'components/index.css',
])

async function collectCssFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const fullPath = join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...await collectCssFiles(fullPath))
    }
    else if (entry.isFile() && entry.name.endsWith('.css')) {
      files.push(fullPath)
    }
  }
  return files
}

async function build() {
  await rm(distDir, { recursive: true, force: true })
  await mkdir(distDir, { recursive: true })

  const cssFiles = await collectCssFiles(srcDir)

  for (const filePath of cssFiles) {
    const relPath = relative(srcDir, filePath).replaceAll('\\', '/')
    const outPath = join(distDir, relPath)
    await mkdir(dirname(outPath), { recursive: true })

    if (PASSTHROUGH_FILES.has(relPath)) {
      await copyFile(filePath, outPath)
      continue
    }

    const source = await readFile(filePath)
    const { code, warnings } = transform({
      filename: relPath,
      code: source,
      targets,
      minify: false,
      drafts: {
        customMedia: true,
      },
    })

    for (const warning of warnings) {
      console.warn(`[veylo-ui/styles] ${relPath}:${warning.loc.line}:${warning.loc.column} ${warning.message}`)
    }

    await writeFile(outPath, code)
  }

  console.log(`[@veylo-ui/styles] Built ${cssFiles.length} CSS files with Lightning CSS.`)
}

build().catch((err) => {
  console.error(err)
  process.exit(1)
})
