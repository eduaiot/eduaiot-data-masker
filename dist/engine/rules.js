function push(hits, start, end, text, kind) {
    if (end <= start)
        return;
    hits.push({ start, end, text, kind, source: 'rule' });
}
function luhnOk(digits) {
    let sum = 0;
    let alt = false;
    for (let i = digits.length - 1; i >= 0; i -= 1) {
        let n = Number(digits[i]);
        if (alt) {
            n *= 2;
            if (n > 9)
                n -= 9;
        }
        sum += n;
        alt = !alt;
    }
    return sum % 10 === 0;
}
function idCardOk(id) {
    if (!/^\d{17}[\dXx]$/.test(id))
        return false;
    const weights = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
    const checks = '10X98765432';
    let sum = 0;
    for (let i = 0; i < 17; i += 1)
        sum += Number(id[i]) * weights[i];
    return checks[sum % 11] === id[17].toUpperCase();
}
export function findRuleHits(text) {
    const hits = [];
    for (const match of text.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)) {
        if (match.index === undefined)
            continue;
        push(hits, match.index, match.index + match[0].length, match[0], '邮箱');
    }
    for (const match of text.matchAll(/(?<![0-9])1[3-9]\d{9}(?![0-9])/g)) {
        if (match.index === undefined)
            continue;
        push(hits, match.index, match.index + match[0].length, match[0], '手机');
    }
    for (const match of text.matchAll(/(?<![0-9])\d{17}[\dXx](?![0-9A-Za-z])/g)) {
        if (match.index === undefined)
            continue;
        if (!idCardOk(match[0]))
            continue;
        push(hits, match.index, match.index + match[0].length, match[0], '身份证');
    }
    for (const match of text.matchAll(/(?<![0-9])\d{16,19}(?![0-9])/g)) {
        if (match.index === undefined)
            continue;
        if (!luhnOk(match[0]))
            continue;
        // skip if looks like phone already covered (11 digits)
        if (match[0].length === 11 && /^1[3-9]/.test(match[0]))
            continue;
        push(hits, match.index, match.index + match[0].length, match[0], '银行卡');
    }
    // 省市区 + 门牌粗规则
    for (const match of text.matchAll(/[\u4e00-\u9fff]{2,8}(?:省|自治区|特别行政区)?[\u4e00-\u9fff]{1,8}(?:市|州|盟)[\u4e00-\u9fff]{1,12}(?:区|县|旗)[\u4e00-\u9fff0-9\-号栋单元室楼层]{2,30}/g)) {
        if (match.index === undefined)
            continue;
        push(hits, match.index, match.index + match[0].length, match[0], '地址');
    }
    return hits;
}
//# sourceMappingURL=rules.js.map