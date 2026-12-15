import type { EntityKind, MappingEntry, MappingTable } from '../engine/types.js';
export declare function loadMapping(): MappingTable;
export declare function saveMapping(table: MappingTable): void;
export declare function upsertPlaceholders(table: MappingTable, items: readonly {
    kind: EntityKind;
    original: string;
}[]): {
    table: MappingTable;
    resolved: Map<string, MappingEntry>;
};
export declare function applyUnmask(text: string, table: MappingTable): string;
