import type { EntityKind, SpanHit } from './types.js';
export interface NerStatus {
    readonly available: boolean;
    readonly mode: 'onnx' | 'heuristic' | 'off';
    readonly detail: string;
    readonly modelDir?: string;
}
/** 本地 ONNX 模型就绪时返回路径；模型暂不入库，由用户放到 vendor/ner */
export declare function resolveOnnxModel(): {
    dir: string;
    modelFile: string;
} | null;
export declare function getNerStatus(): NerStatus;
/**
 * 启发式 NER：在无 ONNX 时补漏非结构化专名。
 * 优先级低于词典与规则；仅作辅助。
 */
export declare function findNerHits(text: string): SpanHit[];
export declare function kindLabel(kind: EntityKind): string;
