#!/usr/bin/env node
import { pathToFileURL } from 'node:url'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { existsSync } from 'node:fs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const entry = join(root, 'dist', 'mcp.js')
if (!existsSync(entry)) {
  console.error('未找到 dist/mcp.js，请先在 packages/data-masker 执行: yarn build')
  process.exit(1)
}
await import(pathToFileURL(entry).href)
