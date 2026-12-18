#!/usr/bin/env node
/**
 * 把脱敏 MCP 安装到本机固定目录，并写入 WorkBuddy mcp.json。
 * 不使用 npx 热启动，避免 Windows 首次下载导致 initialize timed out。
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

const SERVER_NAME = 'eduaiot-data-masker'
const SPEC = 'github:eduaiot/eduaiot-data-masker'
const isWin = process.platform === 'win32'
const home = homedir()
const runtimeRoot = join(home, '.eduaiot-masker', 'runtime')
const pkgRoot = join(runtimeRoot, 'node_modules', '@eduaiot', 'mcp-data-masker')
const entry = join(pkgRoot, 'bin', 'mcp.mjs')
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

function ensureRuntime() {
  mkdirSync(runtimeRoot, { recursive: true })
  const pkgJson = join(runtimeRoot, 'package.json')
  if (!existsSync(pkgJson)) {
    writeFileSync(pkgJson, `${JSON.stringify({
      name: 'eduaiot-masker-runtime',
      private: true,
      version: '0.0.0',
    }, null, 2)}\n`)
  }
  const npm = isWin ? 'npm.cmd' : 'npm'
  // 每次安装都刷新到 GitHub 最新版，但启动 MCP 时只跑本地 node，不再走 npx。
  run(npm, ['install', '--omit=dev', '--registry=https://registry.npmjs.org/', SPEC], { cwd: runtimeRoot })
  if (!existsSync(entry)) {
    throw new Error(`安装后找不到入口：${entry}`)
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

ensureRuntime()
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
