const COMPANY_SUFFIX = /^(?:有限责任公司|股份有限公司|集团有限公司|有限公司|集团公司|分公司|子公司|集团|公司)/;
function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
/** 词典写了「集团/股份」，正文常省略。两种写法都算同一条公司名。 */
function looseCompanyPattern(term) {
    if (!/集团|股份/.test(term))
        return null;
    const parts = term.split(/集团|股份/).filter((part) => part !== '');
    if (parts.length < 2)
        return null;
    return new RegExp(parts.map(escapeRegExp).join('(?:集团|股份)?'), 'gi');
}
export function findDictHits(text, dict) {
    if (dict.length === 0 || text === '')
        return [];
    const hits = [];
    const lower = text.toLowerCase();
    for (const entry of dict) {
        const needle = entry.term;
        if (needle === '')
            continue;
        const loose = entry.kind === '公司' ? looseCompanyPattern(needle) : null;
        if (loose) {
            for (const match of text.matchAll(loose)) {
                if (match.index === undefined)
                    continue;
                let end = match.index + match[0].length;
                const suffix = text.slice(end).match(COMPANY_SUFFIX);
                if (suffix)
                    end += suffix[0].length;
                hits.push({
                    start: match.index,
                    end,
                    text: text.slice(match.index, end),
                    kind: entry.kind,
                    source: 'dict',
                });
            }
            continue;
        }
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