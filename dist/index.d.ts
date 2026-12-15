export { maskText, unmaskText, maskStatus } from './engine/mask.js';
export { maskFile, maskFiles, unmaskFile } from './io/files.js';
export { loadDict, addDictTerms, removeDictTerms } from './storage/dict-store.js';
export { loadMapping } from './storage/mapping-store.js';
export { dataRoot, nerVendorDir } from './storage/paths.js';
export type { DictEntry, EntityKind, MappingEntry, MaskResult } from './engine/types.js';
