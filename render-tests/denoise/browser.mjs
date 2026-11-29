// Shared by the denoise test scripts: a vite server for the project, headless
// Chrome (Metal, WebGPU on) over the DevTools protocol, and a page on the
// denoise test page (/render-tests/denoise/?scene=<name>, which exposes window.__pt).
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createServer } from 'vite';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = process.env.CHROME_BIN ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

export async function startServer() {
  const server = await createServer({
    root, configFile: path.join(root, 'vite.config.js'), logLevel: 'error',
    cacheDir: path.join(root, 'render-tests', 'denoise', '.vite'), server: { port: 5191, strictPort: false, host: '127.0.0.1', hmr: false },
  });
  await server.listen();
  return { server, port: server.httpServer.address().port };
}

export async function launchChrome() {
  const profile = mkdtempSync(path.join(tmpdir(), 'oidn-test-'));
  const proc = spawn(chrome, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio',
    '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal', '--enable-unsafe-webgpu',
    'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsUrl = await new Promise((resolve, reject) => {
    let err = '';
    const t = setTimeout(() => reject(new Error('Chrome did not start: ' + err.slice(-500))), 20000);
    proc.stderr.on('data', (d) => {
      err += d;
      const m = err.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) { clearTimeout(t); resolve(m[1]); }
    });
  });
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let nextId = 1;
  const waiting = new Map(), listeners = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && waiting.has(msg.id)) {
      const { resolve, reject } = waiting.get(msg.id);
      waiting.delete(msg.id);
      msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
    } else if (msg.method) for (const fn of listeners) fn(msg);
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = nextId++;
    waiting.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  });
  //Browser.close, then make sure: a leftover headless Chrome once ran for hours
  const close = async () => {
    try { await Promise.race([send('Browser.close'), sleep(2000)]); } catch {}
    try { ws.close(); } catch {}
    try { proc.kill('SIGKILL'); } catch {}
    await sleep(300);
    try { rmSync(profile, { recursive: true, force: true }); } catch {}
  };
  return { send, listeners, close };
}

//a tab on the denoise test page for `scene`, at W x H; resolves once the scene
//runs and its sky is final. Page errors and warnings are printed.
export async function openScene(cdp, port, scene, W, H, scale = 1) {
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  const errors = [];
  cdp.listeners.push((msg) => {
    if (msg.sessionId !== sessionId) return;
    if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
    if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(msg.params.type)) {
      const text = msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ');
      console.log(`  [page ${msg.params.type}] ` + text.slice(0, 300));
      if (msg.params.type === 'error') errors.push(text);
    }
  });
  await cdp.send('Runtime.enable', {}, sessionId);
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: scale, mobile: false }, sessionId);
  await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/render-tests/denoise/?scene=${scene}` }, sessionId);

  const ev = async (expression) => {
    const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId);
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  const waitFor = async (expr, what, ms = 600000) => {
    const deadline = Date.now() + ms;
    while (!(await ev(expr))) {
      if (errors.length) throw new Error(errors[0]);
      if (Date.now() > deadline) throw new Error('timed out: ' + what);
      await sleep(50);
    }
  };
  const frames = (n) => ev(`new Promise((r) => { let k = ${n}; const f = () => (--k > 0 ? requestAnimationFrame(f) : r(true)); requestAnimationFrame(f); })`);
  const screenshot = async () => Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png' }, sessionId)).data, 'base64');
  const close = () => cdp.send('Target.closeTarget', { targetId }).catch(() => {});

  await waitFor(`!!(window.__pt && window.__skyReady)`, 'page load', 120000);
  return { ev, waitFor, frames, screenshot, close, errors };
}
