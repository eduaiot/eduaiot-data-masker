import type { DictEntry, EntityKind } from '../engine/types.js';
export declare function loadDict(): DictEntry[];
export declare function saveDict(entries: DictEntry[]): DictEntry[];
export declare function addDictTerms(terms: readonly {
    term: string;
    kind: EntityKind;
}[]): DictEntry[];
export declare function removeDictTerms(terms: readonly string[]): DictEntry[];
