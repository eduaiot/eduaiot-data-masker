import type { SpanHit } from './types.js';
/** 重叠时优先词典，其次字段规则，再次全局规则，再次 NER；同级取更长片段 */
export declare function mergeHits(hits: readonly SpanHit[]): SpanHit[];
