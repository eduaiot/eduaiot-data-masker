import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dictPath } from './paths.js';
const KINDS = [
    '客户', '公司', '手机', '邮箱', '身份证', '银行卡', '地址', '项目', '信用代码', '联行号', '合同', '其他',
];
function isKind(value) {
    return typeof value === 'string' && KINDS.includes(value);
}
function normalize(entries) {
    const map = new Map();
    for (const entry of entries) {
        const term = entry.term.trim();
        if (term === '')
            continue;
        map.set(term.toLowerCase(), { term, kind: entry.kind });
    }
    return [...map.values()].sort((a, b) => b.term.length - a.term.length || a.term.localeCompare(b.term, 'zh'));
}
export function loadDict() {
    const path = dictPath();
    if (!existsSync(path))
        return [];
    try {
        const raw = JSON.parse(readFileSync(path, 'utf8'));
        if (!Array.isArray(raw))
            return [];
        const entries = [];
        for (const item of raw) {
            if (typeof item !== 'object' || item === null)
                continue;
            const row = item;
            if (typeof row.term !== 'string' || !isKind(row.kind))
                continue;
            entries.push({ term: row.term, kind: row.kind });
        }
        return normalize(entries);
    }
    catch {
        return [];
    }
}
export function saveDict(entries) {
    const next = normalize(entries);
    writeFileSync(dictPath(), `${JSON.stringify(next, null, 2)}\n`, 'utf8');
    return next;
}
export function addDictTerms(terms) {
    const current = loadDict();
    return saveDict([...current, ...terms]);
}
export function removeDictTerms(terms) {
    const remove = new Set(terms.map((t) => t.trim().toLowerCase()).filter(Boolean));
    return saveDict(loadDict().filter((entry) => !remove.has(entry.term.toLowerCase())));
}
//# sourceMappingURL=dict-store.js.map