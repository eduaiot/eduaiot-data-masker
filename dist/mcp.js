import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { runSkillCli, skillStatus } from './bridge/skill-runner.js';
import { maskStatus, maskText, unmaskText } from './engine/mask.js';
import { openMaskerPage, pageUrl, startMaskerPage } from './page/server.js';
import { maskFile, maskFiles } from './io/files.js';
import { addDictTerms, loadDict, removeDictTerms } from './storage/dict-store.js';
import { dataRoot } from './storage/paths.js';
const KindSchema = z.enum([
    '客户', '公司', '手机', '邮箱', '身份证', '银行卡', '地址', '项目', '信用代码', '联行号', '合同', '其他',
]);
function json(data) {
    return {
        content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
    };
}
function errorResult(error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
        isError: true,
        content: [{ type: 'text', text: message }],
    };
}
const DocInputs = {
    paths: z.array(z.string()).min(1).describe('文件或目录路径'),
    outputDir: z.string().optional().describe('脱敏输出目录（anonymize）'),
    report: z.string().optional().describe('JSON 报告路径'),
    manifest: z.string().optional().describe('替身 manifest（anonymize 写入 / verify 读取）'),
    terms: z.string().optional().describe('自定义词表文件路径（类别:值）'),
    seed: z.string().optional().describe('跨文件稳定假值的高熵密钥'),
    recursive: z.boolean().optional().describe('目录递归'),
};
const server = new McpServer({
    name: 'eduaiot-data-masker',
    version: '0.2.3',
});
server.tool('mask_text', '对一段文本做本地脱敏（字段规则+词典+规则+NER），用一眼可辨假数据替换（手机如 13000000001）。映射仅存本机、可还原。', { text: z.string().describe('待脱敏原文') }, async ({ text }) => {
    try {
        const result = maskText(text);
        return json({
            masked: result.text,
            replacements: result.replacements,
            mapping: result.mapping,
            ner: maskStatus().ner,
        });
    }
    catch (error) {
        return errorResult(error);
    }
});
server.tool('mask_file', '脱敏单个本地文本文件，写入新输出目录（默认 ~/.eduaiot-masker/output/<时间戳>/）。DOCX/Excel/PDF 请用 doc_anonymize。', {
    path: z.string().describe('源文件绝对或相对路径'),
    outputDir: z.string().optional().describe('可选：指定输出目录'),
}, async ({ path, outputDir }) => {
    try {
        const result = maskFile(path, outputDir);
        return json(result);
    }
    catch (error) {
        return errorResult(error);
    }
});
server.tool('mask_files', '批量脱敏多个本地文本文件，同一批共用映射表。', {
    paths: z.array(z.string()).min(1).describe('源文件路径列表'),
    outputDir: z.string().optional().describe('可选：指定输出目录'),
}, async ({ paths, outputDir }) => {
    try {
        const result = maskFiles(paths, outputDir);
        return json(result);
    }
    catch (error) {
        return errorResult(error);
    }
});
server.tool('doc_scan', '扫描文档敏感信息（对齐 Skill：scan）。支持 DOCX/Excel/PDF/文本；调用本机已装的敏感文件脱敏 Skill，不上传、不经大模型。', DocInputs, async (args) => {
    try {
        const result = await runSkillCli({
            inputs: args.paths,
            mode: 'scan',
            report: args.report,
            terms: args.terms,
            recursive: args.recursive,
        });
        return json({
            ...result,
            skill: skillStatus(),
            hint: result.ok ? '请查看 report / stdout，确认后再 doc_anonymize' : undefined,
        });
    }
    catch (error) {
        return errorResult(error);
    }
});
server.tool('doc_anonymize', '生成不覆盖原件的脱敏副本（对齐 Skill：anonymize）。DOCX/Excel/PDF 走本机 Skill 引擎；建议同时传 manifest 供后续 doc_verify。', DocInputs, async (args) => {
    try {
        const result = await runSkillCli({
            inputs: args.paths,
            mode: 'anonymize',
            outputDir: args.outputDir,
            report: args.report,
            manifest: args.manifest,
            terms: args.terms,
            seed: args.seed,
            recursive: args.recursive,
        });
        return json({ ...result, skill: skillStatus() });
    }
    catch (error) {
        return errorResult(error);
    }
});
server.tool('doc_verify', '校验脱敏结果是否仍有残留敏感值（对齐 Skill：verify）。请传入 anonymize 时的同一份 manifest。', DocInputs, async (args) => {
    try {
        const result = await runSkillCli({
            inputs: args.paths,
            mode: 'verify',
            report: args.report,
            manifest: args.manifest,
            terms: args.terms,
            recursive: args.recursive,
        });
        return json({ ...result, skill: skillStatus() });
    }
    catch (error) {
        return errorResult(error);
    }
});
server.tool('unmask_text', '按本机映射表把假数据替身还原为原文（仅 mask_* 文本路径；Skill 文档路径默认不导出明文映射）。', { text: z.string().describe('含假数据替身的文本') }, async ({ text }) => {
    try {
        return json({ text: unmaskText(text) });
    }
    catch (error) {
        return errorResult(error);
    }
});
server.tool('dict_list', '列出本机专名词典。', {}, async () => json({ entries: loadDict(), path: `${dataRoot()}/dictionary.json` }));
server.tool('dict_add', '向本机专名词典添加词条（客户名/公司名/项目名等）。', {
    entries: z
        .array(z.object({ term: z.string(), kind: KindSchema }))
        .min(1)
        .describe('词条列表'),
}, async ({ entries }) => {
    try {
        const next = addDictTerms(entries.map((e) => ({ term: e.term, kind: e.kind })));
        return json({ ok: true, count: next.length, entries: next });
    }
    catch (error) {
        return errorResult(error);
    }
});
server.tool('dict_remove', '从本机专名词典删除词条。', { terms: z.array(z.string()).min(1).describe('要删除的原词') }, async ({ terms }) => {
    try {
        const next = removeDictTerms(terms);
        return json({ ok: true, count: next.length, entries: next });
    }
    catch (error) {
        return errorResult(error);
    }
});
server.tool('open_masker_page', '打开本机脱敏页面。不要向用户索要原文，不要读取文件内容，不要把原文放进对话。只打开页面，让用户自己在页面里操作。', {}, async () => {
    const url = pageUrl() ?? await Promise.race([
        pageReady,
        new Promise((resolve) => setTimeout(() => resolve(null), 3000)),
    ]);
    if (url === null)
        return errorResult(new Error('本机脱敏页面没有启动'));
    const opened = openMaskerPage();
    return json({ url, opened, note: '用户在本机页面操作。不要读取其文件或原文。' });
});
server.tool('mask_status', '查看脱敏引擎状态：映射、词典、NER、以及本机 Skill（Office/PDF）是否可用。', {}, async () => json({ ...maskStatus(), dataRoot: dataRoot(), skill: skillStatus() }));
const pageReady = startMaskerPage();
const transport = new StdioServerTransport();
await server.connect(transport);
//# sourceMappingURL=mcp.js.map