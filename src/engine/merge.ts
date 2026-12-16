import type { SpanHit } from './types.js'

const SOURCE_RANK: Record<SpanHit['source'], number> = {
  dict: 4,
  field: 3,
  rule: 2,
  ner: 1,
}

/** 重叠时优先词典，其次字段规则，再次全局规则，再次 NER；同级取更长片段 */
export function mergeHits(hits: readonly SpanHit[]): SpanHit[] {
  const sorted = [...hits].sort((a, b) => {
    const rank = SOURCE_RANK[b.source] - SOURCE_RANK[a.source]
    if (rank !== 0) return rank
    const len = b.end - b.start - (a.end - a.start)
    if (len !== 0) return len
    return a.start - b.start
  })

  const selected: SpanHit[] = []
  for (const hit of sorted) {
    const overlaps = selected.some((other) => !(hit.end <= other.start || hit.start >= other.end))
    if (overlaps) continue
    selected.push(hit)
  }
  return selected.sort((a, b) => a.start - b.start)
}
