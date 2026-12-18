---
name: install-eduaiot-data-masker
description: |
  当用户要安装、配置、启用脱敏 MCP、打开脱敏页面，或说「安装脱敏」「装 masker」「配置 eduaiot-data-masker」「打开脱敏页面」时使用。
  本 Skill 负责把本地 MCP 写进 WorkBuddy；真正脱敏在本机页面完成，不要把原文读进对话。
---

# 安装并使用 EduAIoT 脱敏 MCP

## 目标

把脱敏 MCP 安装到本机固定目录，并写入 WorkBuddy 的 `mcp.json`。用户用本机页面脱敏。不要用对话里的 `mask_text` 处理客户原文。

## 安装（用户说安装 / 配置 / 启用 / 仍然超时 时）

在 Skill 目录执行：

```bash
node scripts/install-mcp.mjs
```

脚本会：

1. 用 npm 把最新包装到 `~/.eduaiot-masker/runtime`
2. 合并写入 `~/.workbuddy/mcp.json`（Windows：`%USERPROFILE%\.workbuddy\mcp.json`）
3. 配置为直接 `node …/bin/mcp.mjs`，**不再用 npx 启动**（避免 Windows 初始化超时）

安装后告诉用户：

1. 完全退出并重新打开 WorkBuddy
2. 打开 MCP 管理，对 `eduaiot-data-masker` 点「重连」
3. 若仍失败：确认本机已装 Node.js 22+，并能访问 GitHub；再跑一次安装脚本

## 日常使用（用户说脱敏 / 打开页面时）

1. 若 MCP 未安装或仍超时，先跑上面的安装脚本
2. 调用 MCP 工具 `open_masker_page`
3. 告诉用户在本机页面操作：粘贴文字或填写路径
4. **禁止**：读取用户文件内容、要求用户把原文贴进对话、自行调用 `mask_text` / `mask_file` / `doc_anonymize` 处理客户资料

## 安全边界

- 原文只应出现在本机脱敏页面，不应进入对话上下文
- `@` 文件或把路径交给模型读取，都会让模型看到原文；应拒绝并指向页面
- 页面地址通常是 `http://127.0.0.1:47321/`
