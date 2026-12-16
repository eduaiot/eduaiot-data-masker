import { findDictHits } from './dict.js'
import { findFieldHits } from './field-rules.js'
import { mergeHits } from './merge.js'
import { findNerHits, getNerStatus } from './ner.js'
import { findRuleHits } from './rules.js'
import type { DictEntry, MaskResult, MappingTable } from './types.js'
import { applyUnmask, loadMapping, saveMapping, upsertPlaceholders } from '../storage/mapping-store.js'
import { loadDict } from '../storage/dict-store.js'

export function maskText(input: string, dict?: readonly DictEntry[]): MaskResult {
  const dictionary = dict ?? loadDict()
  const ner = getNerStatus()
  const hits = mergeHits([
    ...findDictHits(input, dictionary),
    ...findFieldHits(input),
    ...findRuleHits(input),
    ...findNerHits(input),
  ])

  const table = loadMapping()
  const { table: nextTable, resolved } = upsertPlaceholders(
    table,
    hits.map((hit) => ({ kind: hit.kind, original: hit.text })),
  )

  let out = ''
  let cursor = 0
  const used: MaskResult['mapping'] = []
  for (const hit of hits) {
    out += input.slice(cursor, hit.start)
    const key = `${hit.kind}\0${hit.text}`
    const entry = resolved.get(key)!
    out += entry.placeholder
    used.push(entry)
    cursor = hit.end
  }
  out += input.slice(cursor)

  saveMapping(nextTable)
  return {
    text: out,
    replacements: hits.length,
    mapping: uniqueMapping(used),
    nerAvailable: ner.available,
  }
}

function uniqueMapping(entries: MaskResult['mapping']): MaskResult['mapping'] {
  const seen = new Set<string>()
  const out: MaskResult['mapping'] = []
  for (const entry of entries) {
    const key = `${entry.kind}\0${entry.original}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(entry)
  }
  return out
}

export function unmaskText(input: string, table?: MappingTable): string {
  return applyUnmask(input, table ?? loadMapping())
}

export function maskStatus() {
  const table = loadMapping()
  const dict = loadDict()
  const ner = getNerStatus()
  return {
    dataRoot: process.env.EDUAIOT_MASKER_HOME ?? '~/.eduaiot-masker',
    mappingCount: table.entries.length,
    dictCount: dict.length,
    ner,
  }
}
