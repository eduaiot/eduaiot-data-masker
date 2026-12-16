const SURNAMES = ['赵', '钱', '孙', '李', '周', '吴', '郑', '王', '冯', '陈'];
const GIVEN = ['明', '芳', '强', '静', '伟', '丽', '勇', '敏', '磊', '娜'];
function idCardCheckDigit(body17) {
    const weights = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
    const checks = '10X98765432';
    let sum = 0;
    for (let i = 0; i < 17; i += 1)
        sum += Number(body17[i]) * weights[i];
    return checks[sum % 11];
}
function luhnCheckDigit(bodyWithoutCheck) {
    let sum = 0;
    let doubleIt = true;
    for (let i = bodyWithoutCheck.length - 1; i >= 0; i -= 1) {
        let n = Number(bodyWithoutCheck[i]);
        if (doubleIt) {
            n *= 2;
            if (n > 9)
                n -= 9;
        }
        sum += n;
        doubleIt = !doubleIt;
    }
    return String((10 - (sum % 10)) % 10);
}
/** 一眼假的替身：手机形如 13000001111；同 kind 下序号稳定递增。 */
export function generateFake(kind, seq) {
    const n = Math.max(1, Math.floor(seq));
    switch (kind) {
        case '手机':
            // 1300000 + 4 位序号 → 13000000001 … 13000009999；例：1111 → 13000001111
            return `1300000${String(((n - 1) % 10000) + 1).padStart(4, '0')}`;
        case '邮箱':
            return `fake${String(n).padStart(3, '0')}@example.com`;
        case '身份证': {
            const seq3 = String(((n - 1) % 999) + 1).padStart(3, '0');
            const body17 = `11010119000101${seq3}`;
            return `${body17}${idCardCheckDigit(body17)}`;
        }
        case '银行卡': {
            const body15 = `622202000000${String(((n - 1) % 1000) + 1).padStart(3, '0')}`;
            return `${body15}${luhnCheckDigit(body15)}`;
        }
        case '地址':
            return `示例省示例市脱敏区演示路${n}号`;
        case '客户': {
            const surname = SURNAMES[(n - 1) % SURNAMES.length];
            const given = GIVEN[Math.floor((n - 1) / SURNAMES.length) % GIVEN.length];
            return `${surname}${given}（示${String(n).padStart(3, '0')}）`;
        }
        case '公司':
            return `示例科技有限公司${String(n).padStart(2, '0')}`;
        case '项目':
            return `示例项目${String(n).padStart(2, '0')}`;
        case '信用代码':
            return `91110000MA00DEMO${String(((n - 1) % 100)).padStart(2, '0')}`;
        case '联行号':
            return `99000000${String(((n - 1) % 10000) + 1).padStart(4, '0')}`;
        case '合同':
            return `HT-2099-${String(n).padStart(6, '0')}`;
        case '其他':
        default:
            return `脱敏项${String(n).padStart(3, '0')}`;
    }
}
/** 从已有替身或旧版「种类_001」占位符解析序号，解析失败返回 0。 */
export function parseFakeSeq(kind, value) {
    const legacy = value.match(new RegExp(`^${kind}_(\\d+)$`));
    if (legacy)
        return Number(legacy[1]);
    switch (kind) {
        case '手机': {
            const m = value.match(/^1300000(\d{4})$/);
            return m ? Number(m[1]) : 0;
        }
        case '邮箱': {
            const m = value.match(/^fake(\d+)@example\.com$/i);
            return m ? Number(m[1]) : 0;
        }
        case '身份证': {
            const m = value.match(/^11010119000101(\d{3})[\dXx]$/);
            return m ? Number(m[1]) : 0;
        }
        case '银行卡': {
            const m = value.match(/^622202000000(\d{3})\d$/);
            return m ? Number(m[1]) : 0;
        }
        case '地址': {
            const m = value.match(/^示例省示例市脱敏区演示路(\d+)号$/);
            return m ? Number(m[1]) : 0;
        }
        case '客户': {
            const m = value.match(/（示(\d+)）$/);
            return m ? Number(m[1]) : 0;
        }
        case '公司': {
            const m = value.match(/^示例科技有限公司(\d+)$/);
            return m ? Number(m[1]) : 0;
        }
        case '项目': {
            const m = value.match(/^示例项目(\d+)$/);
            return m ? Number(m[1]) : 0;
        }
        case '信用代码': {
            const m = value.match(/^91110000MA00DEMO(\d{2})$/);
            return m ? Number(m[1]) + 1 : 0;
        }
        case '联行号': {
            const m = value.match(/^99000000(\d{4})$/);
            return m ? Number(m[1]) : 0;
        }
        case '合同': {
            const m = value.match(/^HT-2099-(\d+)$/);
            return m ? Number(m[1]) : 0;
        }
        case '其他': {
            const m = value.match(/^脱敏项(\d+)$/);
            return m ? Number(m[1]) : 0;
        }
        default:
            return 0;
    }
}
//# sourceMappingURL=fake.js.map