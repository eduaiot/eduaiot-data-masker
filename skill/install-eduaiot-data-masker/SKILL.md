---
name: install-eduaiot-data-masker
description: |
  当用户要安装、配置、启用脱敏 MCP、打开脱敏页面，或说「安装脱敏」「装 masker」「配置 eduaiot-data-masker」「打开脱敏页面」时使用。
  本 Skill 负责把本地 MCP 写进 WorkBuddy；真正脱敏在本机页面完成，不要把原文读进对话。
---

# 安装并使用 EduAIoT 脱敏 MCP

## 目标

把 `@eduaiot/mcp-data-masker` 写进本机 WorkBuddy 的 `mcp.json`，让用户用本机页面脱敏。不要用对话里的 `mask_text` 处理客户原文。

## 安装（用户说安装 / 配置 / 启用时）

在 Skill 目录执行：

```bash
node scripts/install-mcp.mjs
```

脚本会：

1. 合并写入 `~/.workbuddy/mcp.json`（Windows 为 `%USERPROFILE%\.workbuddy\mcp.json`）
2. 保留已有其他 MCP
3. 写入 `eduaiot-data-masker`，用 `npx -y github:eduaiot/eduaiot-data-masker`

安装后告诉用户：

1. 完全退出并重新打开 WorkBuddy
2. 打开 MCP 管理，确认 `eduaiot-data-masker` 为已启用
3. 若显示初始化超时：先退出 WorkBuddy，在终端跑一次 `npx -y github:eduaiot/eduaiot-data-masker`，窗口停住后 `Ctrl+C`，再重连

Windows 额外说明：`npx` 走 `cmd /c`；第一次下载可能较慢。

## 日常使用（用户说脱敏 / 打开页面时）

1. 若 MCP 未安装，先跑上面的安装脚本
2. 调用 MCP 工具 `open_masker_page`
3. 告诉用户在本机页面操作：粘贴文字或填写路径
4. **禁止**：读取用户文件内容、要求用户把原文贴进对话、自行调用 `mask_text` / `mask_file` / `doc_anonymize` 处理客户资料

## 安全边界

- 原文只应出现在本机脱敏页面，不应进入对话上下文
- `@` 文件或把路径交给模型读取，都会让模型看到原文；应拒绝并指向页面
- 页面地址通常是 `http://127.0.0.1:47321/`
