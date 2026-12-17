import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { nerVendorDir } from '../storage/paths.js'
import type { EntityKind, SpanHit } from './types.js'

export interface NerStatus {
  readonly available: boolean
  readonly mode: 'onnx' | 'heuristic' | 'off'
  readonly detail: string
  readonly modelDir?: string
}

interface NerManifest {
  readonly engine?: string
  readonly modelFile?: string
  readonly note?: string
}

function readManifest(dir: string): NerManifest | null {
  const path = join(dir, 'manifest.json')
  if (!existsSync(path)) return null
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as NerManifest
  } catch {
    return null
  }
}

/** 本地 ONNX 模型就绪时返回路径；模型暂不入库，由用户放到 vendor/ner */
export function resolveOnnxModel(): { dir: string; modelFile: string } | null {
  const dir = nerVendorDir()
  const manifest = readManifest(dir)
  const modelFile = manifest?.modelFile ?? 'model.onnx'
  const full = join(dir, modelFile)
  if (!existsSync(full)) return null
  return { dir, modelFile }
}

export function getNerStatus(): NerStatus {
  const onnx = resolveOnnxModel()
  if (onnx) {
    return {
      available: true,
      mode: 'onnx',
      detail: `已检测到本地模型 ${onnx.modelFile}（推理适配后续接入，当前仍用启发式 NER）`,
      modelDir: onnx.dir,
    }
  }
  return {
    available: true,
    mode: 'heuristic',
    detail: '未放置 ONNX 模型，使用内置启发式 NER（公司名/称呼等）。将模型放到 vendor/ner/ 后可升级。',
  }
}

/**
 * 启发式 NER：在无 ONNX 时补漏非结构化专名。
 * 优先级低于词典与规则；仅作辅助。
 */
export function findNerHits(text: string): SpanHit[] {
  const hits: SpanHit[] = []

  for (const match of text.matchAll(
    /(?<![\u4e00-\u9fffA-Za-z0-9])(?![各本该此])[\u4e00-\u9fffA-Za-z0-9（）()]{2,40}(?:有限责任公司|股份有限公司|集团有限公司|有限公司|分公司|子公司|集团|事务所|研究院|科技公司)/g,
  )) {
    if (match.index === undefined) continue
    hits.push({
      start: match.index,
      end: match.index + match[0].length,
      text: match[0],
      kind: '公司',
      source: 'ner',
    })
  }

  for (const match of text.matchAll(/([\u4e00-\u9fff]{2,4})(?:先生|女士|老师|总|经理)/g)) {
    if (match.index === undefined || match[1] === undefined) continue
    const name = match[1]
    hits.push({
      start: match.index,
      end: match.index + name.length,
      text: name,
      kind: '客户',
      source: 'ner',
    })
  }

  for (const match of text.matchAll(/(?:项目|课题)[「『“"]([^」』”"]{2,40})[」』”"]/g)) {
    if (match.index === undefined || match[1] === undefined) continue
    const inner = match[1]
    const start = text.indexOf(inner, match.index)
    if (start < 0) continue
    hits.push({
      start,
      end: start + inner.length,
      text: inner,
      kind: '项目',
      source: 'ner',
    })
  }

  return hits
}

export function kindLabel(kind: EntityKind): string {
  return kind
}
