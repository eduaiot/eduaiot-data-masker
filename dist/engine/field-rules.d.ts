import type { SpanHit } from './types.js';
/**
 * 扫描 Markdown 管道表：`| 法定代表人 | 张三 |` 以及简易 `标签：值` / `标签\t值`。
 */
export declare function findFieldHits(text: string): SpanHit[];
