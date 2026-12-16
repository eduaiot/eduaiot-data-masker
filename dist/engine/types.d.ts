export type EntityKind = '客户' | '公司' | '手机' | '邮箱' | '身份证' | '银行卡' | '地址' | '项目' | '信用代码' | '联行号' | '合同' | '其他';
export interface SpanHit {
    readonly start: number;
    readonly end: number;
    readonly text: string;
    readonly kind: EntityKind;
    readonly source: 'dict' | 'rule' | 'ner' | 'field';
}
export interface MappingEntry {
    readonly kind: EntityKind;
    readonly original: string;
    readonly placeholder: string;
    readonly createdAt: string;
}
export interface MappingTable {
    readonly version: 1;
    readonly entries: MappingEntry[];
}
export interface DictEntry {
    readonly term: string;
    readonly kind: EntityKind;
}
export interface MaskResult {
    readonly text: string;
    readonly replacements: number;
    readonly mapping: MappingEntry[];
    readonly nerAvailable: boolean;
}
