const COMPANY_SUFFIX = /^(?:有限责任公司|股份有限公司|集团有限公司|有限公司|集团公司|集团|公司)/;
export function findDictHits(text, dict) {
    if (dict.length === 0 || text === '')
        return [];
    const hits = [];
    const lower = text.toLowerCase();
    for (const entry of dict) {
        const needle = entry.term;
        if (needle === '')
            continue;
        const needleLower = needle.toLowerCase();
        let from = 0;
        while (from < text.length) {
            const idx = lower.indexOf(needleLower, from);
            if (idx < 0)
                break;
            let end = idx + needle.length;
            if (entry.kind === '公司') {
                const suffix = text.slice(end).match(COMPANY_SUFFIX);
                if (suffix)
                    end += suffix[0].length;
            }
            hits.push({
                start: idx,
                end,
                text: text.slice(idx, end),
                kind: entry.kind,
                source: 'dict',
            });
            from = idx + Math.max(1, end - idx);
        }
    }
    return hits;
}
//# sourceMappingURL=dict.js.map