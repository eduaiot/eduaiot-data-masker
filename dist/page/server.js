import { execFile } from 'node:child_process';
import { createServer, get } from 'node:http';
import { writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { maskText } from '../engine/mask.js';
import { maskPath } from '../io/path-mask.js';
import { dataRoot, ensureDir } from '../storage/paths.js';
const execFileAsync = promisify(execFile);
const PAGE_NAME = 'eduaiot-data-masker';
const DEFAULT_PORT = 47321;
let currentUrl = null;
export function pageUrl() {
    return currentUrl;
}
function pageHtml() {
    return `<!doctype html>
<html lang="zh">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>脱敏</title>
<style>
  body{margin:0;font:14px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:#f6f7f9;color:#1f2328}
  main{max-width:760px;margin:0 auto;padding:28px 20px 48px}
  h1{font-size:20px;margin:0 0 8px}
  p{margin:0;color:#667085}
  section{margin-top:16px;background:#fff;border:1px solid #e6e8ec;border-radius:12px;padding:14px}
  h2{font-size:14px;margin:0 0 8px}
  textarea,input{width:100%;box-sizing:border-box;border:1px solid #d0d5dd;border-radius:8px;padding:10px;font:inherit}
  textarea{min-height:140px;resize:vertical}
  .row{display:flex;gap:8px;margin-top:10px}
  button{height:34px;padding:0 12px;border-radius:8px;border:1px solid #d0d5dd;background:#fff;font:inherit;cursor:pointer}
  button.primary{background:#4d6bfe;border-color:transparent;color:#fff}
  button:disabled{opacity:.5;cursor:default}
  pre{white-space:pre-wrap;overflow-wrap:anywhere;margin:10px 0 0;background:#f6f7f9;border-radius:8px;padding:10px}
  .err{color:#d4380d;margin-top:8px}
</style>
</head>
<body>
<main>
  <h1>脱敏</h1>
  <p>这个页面由本机脱敏服务提供，只在这台电脑上处理。不要把原文贴进对话。</p>
  <section>
    <h2>文件或文件夹</h2>
    <input id="path" placeholder="选择文件夹，或粘贴路径">
    <div class="row">
      <button id="pick" type="button">选择文件夹</button>
      <button id="maskPath" class="primary" type="button">脱敏这个路径</button>
    </div>
    <pre id="pathOut" hidden></pre>
  </section>
  <section>
    <h2>一段文字</h2>
    <textarea id="text" placeholder="粘贴客户资料原文…"></textarea>
    <div class="row"><button id="maskText" class="primary" type="button">脱敏这段文字</button></div>
    <pre id="textOut" hidden></pre>
  </section>
  <p class="err" id="err"></p>
</main>
<script>
const err = document.getElementById('err')
function showError(error){ err.textContent = error instanceof Error ? error.message : String(error) }
async function post(url, body){
  err.textContent = ''
  const response = await fetch(url, { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify(body) })
  const data = await response.json()
  if (!response.ok || data.ok === false) throw new Error(data.message || '脱敏失败')
  return data
}
document.getElementById('pick').onclick = async () => {
  try {
    const data = await post('/api/pick-folder', {})
    if (data.path) document.getElementById('path').value = data.path
  } catch (error) { showError(error) }
}
document.getElementById('maskPath').onclick = async () => {
  const path = document.getElementById('path').value.trim()
  if (!path) return
  try {
    const data = await post('/api/mask-path', { path })
    const out = document.getElementById('pathOut')
    out.hidden = false
    out.textContent = '文本 ' + data.textCount + ' 个，文档 ' + data.officeCount + ' 个，跳过 ' + data.skipped + ' 个，替换 ' + data.replacements + ' 处\\n' + data.outputDir + (data.officeMessage ? '\\n' + data.officeMessage : '')
  } catch (error) { showError(error) }
}
document.getElementById('maskText').onclick = async () => {
  const text = document.getElementById('text').value
  if (!text.trim()) return
  try {
    const data = await post('/api/mask-text', { text })
    const out = document.getElementById('textOut')
    out.hidden = false
    out.textContent = data.text
  } catch (error) { showError(error) }
}
</script>
</body>
</html>`;
}
function send(res, status, body, type = 'application/json; charset=utf-8') {
    const payload = typeof body === 'string' ? body : JSON.stringify(body);
    res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
    res.end(payload);
}
function isLocal(req) {
    const host = req.headers.host ?? '';
    return host.startsWith('127.0.0.1:') || host.startsWith('localhost:');
}
async function readJson(req) {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        size += buf.length;
        if (size > 8_000_000)
            throw new Error('内容过大');
        chunks.push(buf);
    }
    if (chunks.length === 0)
        return {};
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
async function pickFolder() {
    if (process.platform !== 'darwin')
        throw new Error('请把路径粘贴到输入框');
    try {
        const { stdout } = await execFileAsync('osascript', [
            '-e',
            'POSIX path of (choose folder with prompt "选择要脱敏的文件夹")',
        ]);
        const path = stdout.trim().replace(/\/$/, '');
        return path === '' ? null : path;
    }
    catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (message.includes('User canceled') || message.includes('-128'))
            return null;
        throw new Error('无法打开选择文件夹窗口');
    }
}
async function handle(req, res) {
    if (!isLocal(req)) {
        send(res, 403, { ok: false, message: '只允许本机访问' });
        return;
    }
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    if (req.method === 'GET' && url.pathname === '/') {
        send(res, 200, pageHtml(), 'text/html; charset=utf-8');
        return;
    }
    if (req.method === 'GET' && url.pathname === '/api/health') {
        send(res, 200, { ok: true, name: PAGE_NAME });
        return;
    }
    if (req.method !== 'POST') {
        send(res, 404, { ok: false, message: '没有这个地址' });
        return;
    }
    const body = await readJson(req);
    if (url.pathname === '/api/pick-folder') {
        const path = await pickFolder();
        send(res, 200, { ok: true, path });
        return;
    }
    if (url.pathname === '/api/mask-text') {
        if (typeof body.text !== 'string' || body.text.trim() === '') {
            send(res, 400, { ok: false, message: '缺少 text' });
            return;
        }
        const result = maskText(body.text);
        send(res, 200, { ok: true, text: result.text, replacements: result.replacements });
        return;
    }
    if (url.pathname === '/api/mask-path') {
        if (typeof body.path !== 'string' || body.path.trim() === '') {
            send(res, 400, { ok: false, message: '缺少路径' });
            return;
        }
        send(res, 200, { ok: true, ...await maskPath(body.path) });
        return;
    }
    send(res, 404, { ok: false, message: '没有这个地址' });
}
async function listen(port) {
    const server = createServer((req, res) => {
        void handle(req, res).catch((error) => {
            const message = error instanceof Error ? error.message : String(error);
            if (!res.headersSent)
                send(res, 400, { ok: false, message });
        });
    });
    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, '127.0.0.1', () => resolve());
    });
    currentUrl = `http://127.0.0.1:${port}/`;
    writeFileSync(join(ensureDir(dataRoot()), 'page.url'), `${currentUrl}\n`);
}
function health(port) {
    return new Promise((resolve) => {
        const req = get({ hostname: '127.0.0.1', port, path: '/api/health', timeout: 800 }, (res) => {
            const chunks = [];
            res.on('data', (chunk) => chunks.push(chunk));
            res.on('end', () => {
                try {
                    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
                    resolve(res.statusCode === 200 && body.name === PAGE_NAME);
                }
                catch {
                    resolve(false);
                }
            });
        });
        req.on('timeout', () => {
            req.destroy();
            resolve(false);
        });
        req.on('error', () => resolve(false));
    });
}
export async function startMaskerPage() {
    try {
        const preferred = Number(process.env.EDUAIOT_MASKER_PAGE_PORT ?? DEFAULT_PORT);
        const first = Number.isInteger(preferred) && preferred > 0 ? preferred : DEFAULT_PORT;
        for (let port = first; port < first + 10; port += 1) {
            try {
                await listen(port);
                return currentUrl;
            }
            catch (error) {
                const code = error.code;
                if (code !== 'EADDRINUSE')
                    throw error;
                if (await health(port)) {
                    currentUrl = `http://127.0.0.1:${port}/`;
                    writeFileSync(join(ensureDir(dataRoot()), 'page.url'), `${currentUrl}\n`);
                    return currentUrl;
                }
            }
        }
        return null;
    }
    catch {
        return null;
    }
}
export function openMaskerPage() {
    if (currentUrl === null)
        return false;
    const command = process.platform === 'win32' ? 'cmd' : process.platform === 'darwin' ? 'open' : 'xdg-open';
    const args = process.platform === 'win32' ? ['/c', 'start', '', currentUrl] : [currentUrl];
    const child = spawn(command, args, { detached: true, stdio: 'ignore' });
    child.unref();
    return true;
}
//# sourceMappingURL=server.js.map