// Drive the installed Chrome without a window, over the DevTools protocol.
// No dependencies: Node's own WebSocket talks to Chrome. CHROME_BIN overrides
// the path. The render tests and the render command both use this.
import {spawn} from 'node:child_process';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

export const chrome =
    process.env.CHROME_BIN ??
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// A minimal client for the DevTools protocol.
export async function launchChrome({software = false} = {}){
    const profile = mkdtempSync(path.join(tmpdir(), 'pathtracer-'));
    const flags = [
        '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
        '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio',
        '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader',
        ...(software ? ['--use-angle=swiftshader'] : process.platform === 'darwin' ? ['--use-angle=metal'] : []),
        // GitHub's Ubuntu runners restrict the user namespaces that Chrome's
        // sandbox needs. CI only loads the project's own pages from localhost.
        ...(process.env.CI ? ['--no-sandbox'] : []),
        'about:blank',
    ];
    const proc = spawn(chrome, flags, {stdio: ['ignore', 'ignore', 'pipe']});
    const wsUrl = await new Promise((resolve, reject) => {
        let err = '';
        const t = setTimeout(() => reject(new Error('Chrome did not start: ' + err.slice(-500))), 20000);
        proc.stderr.on('data', (d) => {
            err += d;
            const m = err.match(/DevTools listening on (ws:\/\/\S+)/);
            if(m){
                clearTimeout(t);
                resolve(m[1]);
            }
        });
        proc.on('exit', (code) => reject(new Error(`Chrome exited (${code}): ` + err.slice(-500))));
    });
    const ws = new WebSocket(wsUrl);
    await new Promise((res, rej) => {
        ws.onopen = res;
        ws.onerror = () => rej(new Error('DevTools connection failed'));
    });
    let nextId = 1;
    const waiting = new Map(), listeners = [];
    ws.onmessage = (ev) => {
        const msg = JSON.parse(ev.data);
        if(msg.id && waiting.has(msg.id)){
            const {resolve, reject} = waiting.get(msg.id);
            waiting.delete(msg.id);
            msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
        }else if(msg.method){
            for(const fn of listeners) fn(msg);
        }
    };
    const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
        const id = nextId++;
        waiting.set(id, {resolve, reject});
        ws.send(JSON.stringify({id, method, params, ...(sessionId ? {sessionId} : {})}));
    });
    const close = () => {
        try{
            ws.close();
        }catch{}
        proc.kill();
        try{
            rmSync(profile, {recursive: true, force: true});
        }catch{}
    };
    return {send, listeners, close};
}

// Evaluate an expression in a page session and return its value.
export async function evaluate(cdp, sessionId, expression){
    const r = await cdp.send('Runtime.evaluate', {expression, returnByValue: true, awaitPromise: true}, sessionId);
    if(r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
