import { existsSync, mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export function packageRoot(): string {
  return join(fileURLToPath(new URL('../..', import.meta.url)))
}

export function dataRoot(): string {
  const override = process.env.EDUAIOT_MASKER_HOME
  if (override && override.trim() !== '') return override.trim()
  return join(homedir(), '.eduaiot-masker')
}

export function ensureDir(path: string): string {
  if (!existsSync(path)) mkdirSync(path, { recursive: true })
  return path
}

export function mappingPath(): string {
  return join(ensureDir(dataRoot()), 'mapping.json')
}

export function dictPath(): string {
  return join(ensureDir(dataRoot()), 'dictionary.json')
}

export function keyPath(): string {
  return join(ensureDir(dataRoot()), 'key.bin')
}

export function defaultOutputRoot(): string {
  return ensureDir(join(dataRoot(), 'output'))
}

export function nerVendorDir(): string {
  return join(packageRoot(), 'vendor', 'ner')
}
