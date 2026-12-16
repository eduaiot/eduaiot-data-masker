import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { generateFake, parseFakeSeq } from '../engine/fake.js';
import { decryptJson, encryptJson } from './crypto.js';
import { mappingPath } from './paths.js';
function emptyTable() {
    return { version: 1, entries: [] };
}
export function loadMapping() {
    const path = mappingPath();
    if (!existsSync(path))
        return emptyTable();
    try {
        const raw = readFileSync(path, 'utf8').trim();
        if (raw === '')
            return emptyTable();
        const parsed = JSON.parse(raw);
        if (typeof parsed === 'object' && parsed !== null && 'payload' in parsed) {
            const payload = parsed.payload;
            return decryptJson(payload);
        }
        // 兼容未加密调试文件
        return parsed;
    }
    catch {
        return emptyTable();
    }
}
export function saveMapping(table) {
    const payload = encryptJson(table);
    writeFileSync(mappingPath(), `${JSON.stringify({ version: 1, encrypted: true, payload }, null, 2)}\n`, 'utf8');
}
export function upsertPlaceholders(table, items) {
    const byOriginal = new Map();
    const counters = new Map();
    for (const entry of table.entries) {
        byOriginal.set(`${entry.kind}\0${entry.original}`, entry);
        const seq = parseFakeSeq(entry.kind, entry.placeholder);
        counters.set(entry.kind, Math.max(counters.get(entry.kind) ?? 0, seq));
    }
    const resolved = new Map();
    const nextEntries = [...table.entries];
    const usedFakes = new Set(table.entries.map((e) => `${e.kind}\0${e.placeholder}`));
    for (const item of items) {
        const key = `${item.kind}\0${item.original}`;
        const existing = byOriginal.get(key);
        if (existing) {
            resolved.set(key, existing);
            continue;
        }
        let n = (counters.get(item.kind) ?? 0) + 1;
        let fake = generateFake(item.kind, n);
        // 避免与已有替身撞车（旧占位符混用时）
        while (usedFakes.has(`${item.kind}\0${fake}`)) {
            n += 1;
            fake = generateFake(item.kind, n);
        }
        counters.set(item.kind, n);
        usedFakes.add(`${item.kind}\0${fake}`);
        const entry = {
            kind: item.kind,
            original: item.original,
            placeholder: fake,
            createdAt: new Date().toISOString(),
        };
        byOriginal.set(key, entry);
        resolved.set(key, entry);
        nextEntries.push(entry);
    }
    return { table: { version: 1, entries: nextEntries }, resolved };
}
export function applyUnmask(text, table) {
    const sorted = [...table.entries].sort((a, b) => b.placeholder.length - a.placeholder.length);
    let out = text;
    for (const entry of sorted) {
        out = out.split(entry.placeholder).join(entry.original);
    }
    return out;
}
//# sourceMappingURL=mapping-store.js.map