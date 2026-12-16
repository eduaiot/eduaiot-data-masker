/** Markdown / 文本表：标签单元格右侧（或下方）值按类别扫描。 */
const FIELD_RULES = [
    {
        labels: [
            '姓名', '联系人', '负责人', '经办人', '法定代表人', '法人代表', '委托代理人',
            '财务联系人', '收件人', '收货人', '采购联系人', '销售联系人', '项目经理', '客户经理',
            '紧急联系人', '应急联系人',
        ],
        kind: '客户',
        pattern: /[\u4e00-\u9fff]{2,4}/,
    },
    {
        labels: [
            '手机', '手机号', '电话', '联系电话', '联系手机', '联系方式', '财务手机', '收件电话',
            '开票电话', '传真', '座机', '固定电话',
        ],
        kind: '手机',
        pattern: /(?<![0-9])(?:\+?86[- ]?)?1[3-9](?:[- ]?\d){9}(?![0-9])/,
    },
    {
        labels: ['邮箱', '电子邮箱', '工作邮箱', '联系邮箱', '开票邮箱', 'Email', 'E-mail'],
        kind: '邮箱',
        pattern: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/,
    },
    {
        labels: ['身份证', '身份证号', '证件号'],
        kind: '身份证',
    },
    {
        labels: ['银行卡', '银行卡号', '账号', '收款账号', '付款账号'],
        kind: '银行卡',
    },
    {
        labels: ['地址', '住址', '收件地址', '注册地址', '经营地址', '通讯地址'],
        kind: '地址',
    },
    {
        labels: ['公司', '单位', '企业名称', '甲方', '乙方', '开户名'],
        kind: '公司',
    },
    {
        labels: ['统一社会信用代码', '社会信用代码', '信用代码'],
        kind: '信用代码',
    },
    {
        labels: ['联行号', '行号', '支付行号', '开户行号'],
        kind: '联行号',
    },
    {
        labels: ['合同编号', '合同号', '协议编号'],
        kind: '合同',
    },
];
function normalizeLabel(cell) {
    return cell.replace(/\s+/g, '').replace(/[:：]/g, '').trim();
}
function ruleForLabel(label) {
    const n = normalizeLabel(label);
    if (n === '')
        return undefined;
    return FIELD_RULES.find((rule) => rule.labels.some((l) => normalizeLabel(l) === n || n.includes(normalizeLabel(l))));
}
function pushValueHit(hits, fullText, value, absoluteStart, kind, pattern) {
    const trimmed = value.trim();
    if (trimmed === '')
        return;
    const localOffset = value.indexOf(trimmed);
    const start = absoluteStart + Math.max(0, localOffset);
    if (pattern) {
        for (const match of trimmed.matchAll(new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`))) {
            if (match.index === undefined)
                continue;
            hits.push({
                start: start + match.index,
                end: start + match.index + match[0].length,
                text: match[0],
                kind,
                source: 'field',
            });
        }
        return;
    }
    hits.push({
        start,
        end: start + trimmed.length,
        text: trimmed,
        kind,
        source: 'field',
    });
}
/**
 * 扫描 Markdown 管道表：`| 法定代表人 | 张三 |` 以及简易 `标签：值` / `标签\t值`。
 */
export function findFieldHits(text) {
    const hits = [];
    // 管道表行
    for (const match of text.matchAll(/^\|(.+)\|$/gm)) {
        if (match.index === undefined)
            continue;
        const row = match[1];
        if (/^\s*[-:| ]+\s*$/.test(row))
            continue; // 分隔行
        const cells = [];
        let cursor = match.index + 1; // after leading |
        for (const part of row.split('|')) {
            cells.push({ raw: part, start: cursor });
            cursor += part.length + 1;
        }
        for (let i = 0; i < cells.length - 1; i += 1) {
            const rule = ruleForLabel(cells[i].raw);
            if (!rule)
                continue;
            pushValueHit(hits, text, cells[i + 1].raw, cells[i + 1].start, rule.kind, rule.pattern);
        }
    }
    // 标签：值
    for (const rule of FIELD_RULES) {
        for (const label of rule.labels) {
            const re = new RegExp(`${escapeRegExp(label)}\\s*[:：]\\s*([^\\n|]+)`, 'g');
            for (const match of text.matchAll(re)) {
                if (match.index === undefined)
                    continue;
                const value = match[1] ?? '';
                const valueStart = match.index + match[0].length - value.length;
                pushValueHit(hits, text, value, valueStart, rule.kind, rule.pattern);
            }
        }
    }
    return hits;
}
function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
//# sourceMappingURL=field-rules.js.map