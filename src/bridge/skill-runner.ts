import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { spawn } from 'node:child_process'

export type DocMode = 'scan' | 'anonymize' | 'verify'

export interface SkillRunOptions {
  readonly inputs: readonly string[]
  readonly mode: DocMode
  readonly outputDir?: string
  readonly report?: string
  readonly manifest?: string
  readonly terms?: string
  readonly seed?: string
  readonly recursive?: boolean
  readonly noInstall?: boolean
}

export interface SkillRunResult {
  readonly ok: boolean
  readonly exitCode: number
  readonly skillDir: string
  readonly stdout: string
  readonly stderr: string
  readonly command: string[]
}

const DEFAULT_SKILL_NAMES = ['anonymize-sensitive-files__skillhub', 'anonymize-sensitive-files'] as const

/** 定位本机已安装的「敏感文件脱敏」Skill（不复制其源码，仅调用）。 */
export function resolveSkillDir(explicit?: string): string | null {
  const fromEnv = explicit?.trim() || process.env.EDUAIOT_ANONYMIZE_SKILL_DIR?.trim()
  if (fromEnv) {
    const runner = join(fromEnv, 'scripts', 'run_anonymize.py')
    return existsSync(runner) ? fromEnv : null
  }
  const roots = [
    join(homedir(), '.workbuddy', 'skills'),
    join(homedir(), 'Library', 'Application Support', 'WorkBuddy', 'skills'),
  ]
  for (const root of roots) {
    for (const name of DEFAULT_SKILL_NAMES) {
      const dir = join(root, name)
      if (existsSync(join(dir, 'scripts', 'run_anonymize.py'))) return dir
    }
  }
  return null
}

export function skillStatus(): {
  available: boolean
  skillDir: string | null
  detail: string
} {
  const skillDir = resolveSkillDir()
  if (!skillDir) {
    return {
      available: false,
      skillDir: null,
      detail:
        '未找到本机「敏感文件脱敏」Skill。请安装到 ~/.workbuddy/skills/anonymize-sensitive-files__skillhub，或设置 EDUAIOT_ANONYMIZE_SKILL_DIR。Office/PDF 的 scan/anonymize/verify 需要它；纯文本仍可用 mask_*。',
    }
  }
  return {
    available: true,
    skillDir,
    detail: `已对接 Skill：${skillDir}（DOCX/Excel/PDF 走其引擎；文本另有规则+词典+NER）`,
  }
}

function pythonCandidates(): string[] {
  const fromEnv = process.env.EDUAIOT_PYTHON?.trim()
  if (fromEnv) return [fromEnv]
  return ['python3', 'python']
}

async function spawnCapture(command: string, args: string[], cwd: string): Promise<{
  exitCode: number
  stdout: string
  stderr: string
}> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, env: process.env })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString('utf8')
    })
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString('utf8')
    })
    child.on('error', reject)
    child.on('close', (code) => {
      resolve({ exitCode: code ?? 1, stdout, stderr })
    })
  })
}

/** 调用 Skill 的 run_anonymize.py，对齐 scan / anonymize / verify。 */
export async function runSkillCli(options: SkillRunOptions): Promise<SkillRunResult> {
  const skillDir = resolveSkillDir()
  if (!skillDir) {
    return {
      ok: false,
      exitCode: 2,
      skillDir: '',
      stdout: '',
      stderr: skillStatus().detail,
      command: [],
    }
  }

  const runner = join(skillDir, 'scripts', 'run_anonymize.py')
  const args = [runner, ...options.inputs, '--mode', options.mode]
  if (options.recursive) args.push('--recursive')
  if (options.outputDir) args.push('--output-dir', options.outputDir)
  if (options.report) args.push('--report', options.report)
  if (options.manifest) args.push('--manifest', options.manifest)
  if (options.terms) args.push('--terms', options.terms)
  if (options.seed) args.push('--seed', options.seed)
  if (options.noInstall) args.push('--no-install')

  let lastError = ''
  for (const python of pythonCandidates()) {
    try {
      const result = await spawnCapture(python, args, skillDir)
      return {
        ok: result.exitCode === 0,
        exitCode: result.exitCode,
        skillDir,
        stdout: result.stdout,
        stderr: result.stderr,
        command: [python, ...args],
      }
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error)
    }
  }

  return {
    ok: false,
    exitCode: 2,
    skillDir,
    stdout: '',
    stderr: `无法启动 Python 运行 Skill：${lastError}`,
    command: [],
  }
}
