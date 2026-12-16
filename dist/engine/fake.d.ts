import type { EntityKind } from './types.js';
/** 一眼假的替身：手机形如 13000001111；同 kind 下序号稳定递增。 */
export declare function generateFake(kind: EntityKind, seq: number): string;
/** 从已有替身或旧版「种类_001」占位符解析序号，解析失败返回 0。 */
export declare function parseFakeSeq(kind: EntityKind, value: string): number;
