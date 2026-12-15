import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { maskText, unmaskText } from '../engine/mask.js'
import { defaultOutputRoot, ensureDir } from '../storage/paths.js'

const TEXT_EXT = new Set([
  '.txt', '.md', '.markdown', '.json', '.csv', '.tsv', '.yml', '.yaml',
  '.xml', '.html', '.htm', '.css', '.js', '.ts', '.tsx', '.jsx', '.py',
  '.java', '.go', '.rs', '.sql', '.log', '.ini', '.conf', '.cfg', '.env',
])

export function isTextFile(path: string): boolean {
  const ext = extname(path).toLowerCase()
  return TEXT_EXT.has(ext) || ext === ''
}

export function createOutputDir(custom?: string): string {
  if (custom && custom.trim() !== '') {
    return ensureDir(resolve(custom.trim()))
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').replace('T', '_').slice(0, 19)
  return ensureDir(join(defaultOutputRoot(), stamp))
}

function outPathFor(outputDir: string, sourcePath: string): string {
  const base = basename(sourcePath)
  return join(outputDir, base)
}

export function maskFile(sourcePath: string, outputDir?: string): {
  source: string
  output: string
  replacements: number
  mapping: ReturnType<typeof maskText>['mapping']
} {
  const abs = resolve(sourcePath)
  if (!isTextFile(abs)) {
    throw new Error(`暂不支持该文件类型（保持原格式的文本类）：${extname(abs) || '(无扩展名)'}`)
  }
  const raw = readFileSync(abs, 'utf8')
  const result = maskText(raw)
  const dir = createOutputDir(outputDir)
  const output = outPathFor(dir, abs)
  mkdirSync(dirname(output), { recursive: true })
  writeFileSync(output, result.text, 'utf8')
  return {
    source: abs,
    output,
    replacements: result.replacements,
    mapping: result.mapping,
  }
}

export function maskFiles(sourcePaths: readonly string[], outputDir?: string): {
  outputDir: string
  files: Array<{ source: string; output: string; replacements: number }>
  mapping: ReturnType<typeof maskText>['mapping']
} {
  const dir = createOutputDir(outputDir)
  const files: Array<{ source: string; output: string; replacements: number }> = []
  const mappingAcc: ReturnType<typeof maskText>['mapping'] = []
  const seen = new Set<string>()

  for (const sourcePath of sourcePaths) {
    const one = maskFile(sourcePath, dir)
    files.push({ source: one.source, output: one.output, replacements: one.replacements })
    for (const entry of one.mapping) {
      const key = `${entry.kind}\0${entry.original}`
      if (seen.has(key)) continue
      seen.add(key)
      mappingAcc.push(entry)
    }
  }

  // 写一份映射摘要（仅占位符列表，不含还原密钥材料之外的加密表仍在 dataRoot）
  const summary = join(dir, '_masking-summary.json')
  writeFileSync(
    summary,
    `${JSON.stringify({ generatedAt: new Date().toISOString(), files, mapping: mappingAcc }, null, 2)}\n`,
    'utf8',
  )

  return { outputDir: dir, files, mapping: mappingAcc }
}

export function unmaskFile(sourcePath: string, outputDir?: string): { source: string; output: string } {
  const abs = resolve(sourcePath)
  const raw = readFileSync(abs, 'utf8')
  const text = unmaskText(raw)
  const dir = createOutputDir(outputDir)
  const output = join(dir, basename(abs).replace(/(\.[^.]+)?$/, '.unmasked$1'))
  writeFileSync(output, text, 'utf8')
  return { source: abs, output }
}

export function copySidecar(sourcePath: string, outputDir: string): string {
  const dest = join(outputDir, basename(sourcePath))
  copyFileSync(sourcePath, dest)
  return dest
}
