import type { DictEntry, MaskResult, MappingTable } from './types.js';
export declare function maskText(input: string, dict?: readonly DictEntry[]): MaskResult;
export declare function unmaskText(input: string, table?: MappingTable): string;
export declare function maskStatus(): {
    dataRoot: string;
    mappingCount: number;
    dictCount: number;
    ner: import("./ner.js").NerStatus;
};
