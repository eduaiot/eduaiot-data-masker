#!/usr/bin/env node
/**
 * 把脱敏 MCP 安装到本机固定目录，并写入 WorkBuddy mcp.json。
 * 使用 GitHub 公开 zip + 公网 npm，不走 npx / git 依赖协议。
 */
import { spawnSync } from 'node:child_process'
import {
  createWriteStream,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

const SERVER_NAME = 'eduaiot-data-masker'
const ZIP_URL = 'https://github.com/eduaiot/eduaiot-data-masker/archive/refs/heads/main.zip'
const isWin = process.platform === 'win32'
const home = homedir()
const runtimeRoot = join(home, '.eduaiot-masker', 'runtime')
const entry = join(runtimeRoot, 'bin', 'mcp.mjs')
const configDir = process.env.WORKBUDDY_CONFIG_DIR?.trim() || join(home, '.workbuddy')
const configPath = join(configDir, 'mcp.json')

function run(command, args, opts = {}) {
  const result = spawnSync(command, args, {
    stdio: 'inherit',
    shell: isWin,
    ...opts,
  })
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(' ')} 失败（exit ${result.status ?? 'null'}）`)
  }
}

function resolveNode() {
  if (process.execPath && existsSync(process.execPath)) return process.execPath
  return isWin ? 'node.exe' : 'node'
}

async function downloadZip(targetFile) {
  const response = await fetch(ZIP_URL, { redirect: 'follow' })
  if (!response.ok || response.body === null) {
    throw new Error(`下载失败：HTTP ${response.status}`)
  }
  await pipeline(Readable.fromWeb(response.body), createWriteStream(targetFile))
}

function extractZip(zipFile, destDir) {
  mkdirSync(destDir, { recursive: true })
  if (isWin) {
    run('powershell', [
      '-NoProfile',
      '-Command',
      `Expand-Archive -LiteralPath '${zipFile.replace(/'/g, "''")}' -DestinationPath '${destDir.replace(/'/g, "''")}' -Force`,
    ])
    return
  }
  run('unzip', ['-o', zipFile, '-d', destDir])
}

function findExtractedRoot(extractDir) {
  for (const name of readdirSync(extractDir)) {
    const full = join(extractDir, name)
    if (
      statSync(full).isDirectory()
      && existsSync(join(full, 'package.json'))
      && existsSync(join(full, 'bin', 'mcp.mjs'))
    ) {
      return full
    }
  }
  throw new Error('解压后找不到包含 bin/mcp.mjs 的目录')
}

async function ensureRuntime() {
  const staging = join(tmpdir(), `eduaiot-masker-install-${Date.now()}`)
  const zipFile = join(staging, 'main.zip')
  mkdirSync(staging, { recursive: true })
  try {
    await downloadZip(zipFile)
    const extractDir = join(staging, 'extract')
    extractZip(zipFile, extractDir)
    const sourceRoot = findExtractedRoot(extractDir)
    if (existsSync(runtimeRoot)) rmSync(runtimeRoot, { recursive: true, force: true })
    mkdirSync(dirname(runtimeRoot), { recursive: true })
    cpSync(sourceRoot, runtimeRoot, { recursive: true })
    const lock = join(runtimeRoot, 'package-lock.json')
    if (existsSync(lock)) rmSync(lock, { force: true })
    const npm = isWin ? 'npm.cmd' : 'npm'
    run(npm, ['install', '--omit=dev', '--registry=https://registry.npmjs.org/'], { cwd: runtimeRoot })
    if (!existsSync(entry)) {
      throw new Error(`安装后找不到入口：${entry}`)
    }
  } finally {
    rmSync(staging, { recursive: true, force: true })
  }
}

function writeMcpConfig(nodeCommand) {
  mkdirSync(dirname(configPath), { recursive: true })
  let root = { mcpServers: {} }
  if (existsSync(configPath)) {
    try {
      const parsed = JSON.parse(readFileSync(configPath, 'utf8'))
      if (parsed && typeof parsed === 'object') root = parsed
    } catch {
      throw new Error(`无法解析已有配置：${configPath}`)
    }
  }
  if (root.mcpServers === undefined || typeof root.mcpServers !== 'object' || Array.isArray(root.mcpServers)) {
    root.mcpServers = {}
  }
  root.mcpServers[SERVER_NAME] = {
    type: 'stdio',
    command: nodeCommand,
    args: [entry],
  }
  writeFileSync(configPath, `${JSON.stringify(root, null, 2)}\n`, 'utf8')
}

await ensureRuntime()
const nodeCommand = resolveNode()
readFileSync(entry, 'utf8')
writeMcpConfig(nodeCommand)

console.log(JSON.stringify({
  ok: true,
  runtimeRoot,
  entry,
  configPath,
  command: nodeCommand,
  next: '完全退出并重新打开 WorkBuddy，在 MCP 管理里对 eduaiot-data-masker 点重连。',
}, null, 2))
