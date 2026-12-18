#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

const SERVER_NAME = 'eduaiot-data-masker'
const isWin = process.platform === 'win32'

const entry = isWin
  ? {
      type: 'stdio',
      command: 'cmd',
      args: ['/c', 'npx', '-y', 'github:eduaiot/eduaiot-data-masker'],
    }
  : {
      type: 'stdio',
      command: 'npx',
      args: ['-y', 'github:eduaiot/eduaiot-data-masker'],
    }

const configDir = process.env.WORKBUDDY_CONFIG_DIR?.trim() || join(homedir(), '.workbuddy')
const configPath = join(configDir, 'mcp.json')

mkdirSync(dirname(configPath), { recursive: true })

let root = { mcpServers: {} }
if (existsSync(configPath)) {
  try {
    const parsed = JSON.parse(readFileSync(configPath, 'utf8'))
    if (parsed && typeof parsed === 'object') {
      root = parsed
    }
  } catch {
    throw new Error(`无法解析已有配置：${configPath}`)
  }
}

if (root.mcpServers === undefined || typeof root.mcpServers !== 'object' || Array.isArray(root.mcpServers)) {
  root.mcpServers = {}
}

root.mcpServers[SERVER_NAME] = entry
writeFileSync(configPath, `${JSON.stringify(root, null, 2)}\n`, 'utf8')

console.log(JSON.stringify({
  ok: true,
  path: configPath,
  server: SERVER_NAME,
  entry,
  next: '退出并重新打开 WorkBuddy，然后在 MCP 管理里确认 eduaiot-data-masker 已启用。',
}, null, 2))
