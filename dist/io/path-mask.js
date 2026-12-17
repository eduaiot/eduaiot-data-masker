import { readdirSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { runSkillCli } from '../bridge/skill-runner.js';
import { maskFile } from './files.js';
import { defaultOutputRoot } from '../storage/paths.js';
const TEXT_EXT = new Set([
    '.txt', '.md', '.markdown', '.json', '.csv', '.tsv', '.yml', '.yaml',
    '.xml', '.html', '.htm', '.css', '.js', '.ts', '.tsx', '.jsx', '.py',
    '.java', '.go', '.rs', '.sql', '.log', '.ini', '.conf', '.cfg',
]);
const OFFICE_EXT = new Set(['.docx', '.xlsx', '.xlsm', '.xls', '.pdf']);
const SKIP_DIR = new Set(['node_modules', '.git']);
function collectFiles(target) {
    const stat = statSync(target);
    if (stat.isFile())
        return [target];
    if (!stat.isDirectory())
        return [];
    const found = [];
    for (const name of readdirSync(target)) {
        if (name.startsWith('.') || SKIP_DIR.has(name))
            continue;
        const child = join(target, name);
        const childStat = statSync(child);
        if (childStat.isDirectory())
            found.push(...collectFiles(child));
        else if (childStat.isFile())
            found.push(child);
    }
    return found;
}
export async function maskPath(target) {
    const abs = resolve(target.trim());
    let stat;
    try {
        stat = statSync(abs);
    }
    catch {
        throw new Error('路径不存在');
    }
    if (!stat.isFile() && !stat.isDirectory())
        throw new Error('请选择文件或文件夹');
    const files = collectFiles(abs);
    const textFiles = files.filter((file) => TEXT_EXT.has(extname(file).toLowerCase()));
    const officeFiles = files.filter((file) => OFFICE_EXT.has(extname(file).toLowerCase()));
    const skipped = files.length - textFiles.length - officeFiles.length;
    if (textFiles.length === 0 && officeFiles.length === 0) {
        throw new Error('这个路径里没有可脱敏的文本、Word、Excel 或 PDF');
    }
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').replace('T', '_').slice(0, 19);
    const outputDir = join(defaultOutputRoot(), stamp);
    let replacements = 0;
    const root = stat.isDirectory() ? abs : dirname(abs);
    for (const file of textFiles) {
        const relDir = dirname(relative(root, file));
        const dest = relDir === '.' ? outputDir : join(outputDir, relDir);
        replacements += maskFile(file, dest).replacements;
    }
    let officeMessage = '';
    if (officeFiles.length > 0) {
        const skill = await runSkillCli({
            inputs: officeFiles,
            mode: 'anonymize',
            outputDir,
            recursive: false,
        });
        officeMessage = skill.ok
            ? `文档 ${officeFiles.length} 个已写出`
            : (skill.stderr.trim().slice(0, 300) || skill.stdout.trim().slice(0, 300) || '文档脱敏失败');
        if (!skill.ok && textFiles.length === 0)
            throw new Error(officeMessage);
    }
    return {
        outputDir,
        textCount: textFiles.length,
        officeCount: officeFiles.length,
        skipped,
        replacements,
        officeMessage,
    };
}
//# sourceMappingURL=path-mask.js.map