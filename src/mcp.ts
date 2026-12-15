import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'
import { maskStatus, maskText, unmaskText } from './engine/mask.js'
import { maskFile, maskFiles } from './io/files.js'
import { addDictTerms, loadDict, removeDictTerms } from './storage/dict-store.js'
import { dataRoot } from './storage/paths.js'
import type { EntityKind } from './engine/types.js'

const KindSchema = z.enum(['客户', '公司', '手机', '邮箱', '身份证', '银行卡', '地址', '项目', '其他'])

function json(data: unknown) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
  }
}

function errorResult(error: unknown) {
  const message = error instanceof Error ? error.message : String(error)
  return {
    isError: true,
    content: [{ type: 'text' as const, text: message }],
  }
}

const server = new McpServer({
  name: 'eduaiot-data-masker',
  version: '0.1.0',
})

server.tool(
  'mask_text',
  '对一段文本做本地脱敏（规则+词典+NER），返回脱敏文本与本次映射。映射表仅存本机。',
  { text: z.string().describe('待脱敏原文') },
  async ({ text }) => {
    try {
      const result = maskText(text)
      return json({
        masked: result.text,
        replacements: result.replacements,
        mapping: result.mapping,
        ner: maskStatus().ner,
      })
    } catch (error) {
      return errorResult(error)
    }
  },
)

server.tool(
  'mask_file',
  '脱敏单个本地文本文件，保持原扩展名，写入新输出目录（默认 ~/.eduaiot-masker/output/<时间戳>/）。',
  {
    path: z.string().describe('源文件绝对或相对路径'),
    outputDir: z.string().optional().describe('可选：指定输出目录'),
  },
  async ({ path, outputDir }) => {
    try {
      const result = maskFile(path, outputDir)
      return json(result)
    } catch (error) {
      return errorResult(error)
    }
  },
)

server.tool(
  'mask_files',
  '批量脱敏多个本地文本文件，同一批共用映射表，保持各自原扩展名，写入同一新目录。',
  {
    paths: z.array(z.string()).min(1).describe('源文件路径列表'),
    outputDir: z.string().optional().describe('可选：指定输出目录'),
  },
  async ({ paths, outputDir }) => {
    try {
      const result = maskFiles(paths, outputDir)
      return json(result)
    } catch (error) {
      return errorResult(error)
    }
  },
)

server.tool(
  'unmask_text',
  '按本机映射表把占位符还原为原文。',
  { text: z.string().describe('含占位符的文本') },
  async ({ text }) => {
    try {
      return json({ text: unmaskText(text) })
    } catch (error) {
      return errorResult(error)
    }
  },
)

server.tool(
  'dict_list',
  '列出本机专名词典。',
  {},
  async () => json({ entries: loadDict(), path: `${dataRoot()}/dictionary.json` }),
)

server.tool(
  'dict_add',
  '向本机专名词典添加词条（客户名/公司名/项目名等）。',
  {
    entries: z
      .array(z.object({ term: z.string(), kind: KindSchema }))
      .min(1)
      .describe('词条列表'),
  },
  async ({ entries }) => {
    try {
      const next = addDictTerms(entries.map((e) => ({ term: e.term, kind: e.kind as EntityKind })))
      return json({ ok: true, count: next.length, entries: next })
    } catch (error) {
      return errorResult(error)
    }
  },
)

server.tool(
  'dict_remove',
  '从本机专名词典删除词条。',
  { terms: z.array(z.string()).min(1).describe('要删除的原词') },
  async ({ terms }) => {
    try {
      const next = removeDictTerms(terms)
      return json({ ok: true, count: next.length, entries: next })
    } catch (error) {
      return errorResult(error)
    }
  },
)

server.tool(
  'mask_status',
  '查看脱敏引擎状态：映射条数、词典规模、NER 模式、数据目录。',
  {},
  async () => json({ ...maskStatus(), dataRoot: dataRoot() }),
)

const transport = new StdioServerTransport()
await server.connect(transport)
