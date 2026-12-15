import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import type { EntityKind, MappingEntry, MappingTable } from '../engine/types.js'
import { decryptJson, encryptJson } from './crypto.js'
import { mappingPath } from './paths.js'

function emptyTable(): MappingTable {
  return { version: 1, entries: [] }
}

export function loadMapping(): MappingTable {
  const path = mappingPath()
  if (!existsSync(path)) return emptyTable()
  try {
    const raw = readFileSync(path, 'utf8').trim()
    if (raw === '') return emptyTable()
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed === 'object' && parsed !== null && 'payload' in parsed) {
      const payload = (parsed as { payload: string }).payload
      return decryptJson<MappingTable>(payload)
    }
    // 兼容未加密调试文件
    return parsed as MappingTable
  } catch {
    return emptyTable()
  }
}

export function saveMapping(table: MappingTable): void {
  const payload = encryptJson(table)
  writeFileSync(mappingPath(), `${JSON.stringify({ version: 1, encrypted: true, payload }, null, 2)}\n`, 'utf8')
}

export function upsertPlaceholders(
  table: MappingTable,
  items: readonly { kind: EntityKind; original: string }[],
): { table: MappingTable; resolved: Map<string, MappingEntry> } {
  const byOriginal = new Map<string, MappingEntry>()
  const counters = new Map<EntityKind, number>()

  for (const entry of table.entries) {
    byOriginal.set(`${entry.kind}\0${entry.original}`, entry)
    const match = entry.placeholder.match(/_(\d+)$/)
    const n = match ? Number(match[1]) : 0
    counters.set(entry.kind, Math.max(counters.get(entry.kind) ?? 0, n))
  }

  const resolved = new Map<string, MappingEntry>()
  const nextEntries = [...table.entries]

  for (const item of items) {
    const key = `${item.kind}\0${item.original}`
    const existing = byOriginal.get(key)
    if (existing) {
      resolved.set(key, existing)
      continue
    }
    const n = (counters.get(item.kind) ?? 0) + 1
    counters.set(item.kind, n)
    const entry: MappingEntry = {
      kind: item.kind,
      original: item.original,
      placeholder: `${item.kind}_${String(n).padStart(3, '0')}`,
      createdAt: new Date().toISOString(),
    }
    byOriginal.set(key, entry)
    resolved.set(key, entry)
    nextEntries.push(entry)
  }

  return { table: { version: 1, entries: nextEntries }, resolved }
}

export function applyUnmask(text: string, table: MappingTable): string {
  const sorted = [...table.entries].sort((a, b) => b.placeholder.length - a.placeholder.length)
  let out = text
  for (const entry of sorted) {
    out = out.split(entry.placeholder).join(entry.original)
  }
  return out
}
