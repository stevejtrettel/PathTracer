import glsl from 'vite-plugin-glsl';
import { defineConfig } from 'vite';
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const scene = process.env.SCENE;

function listScenes(){
    const dir = path.join(projectRoot, 'scenes');
    if(!existsSync(dir)) return [];
    return readdirSync(dir, { withFileTypes: true })
        .filter((d) => d.isDirectory() && existsSync(path.join(dir, d.name, 'src', 'scene.js')))
        .map((d) => d.name)
        .sort();
}

const sceneHtml = (name) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>PathTracer · ${name}</title>
</head>
<body>
  <script type="module" src="/@scene/${name}"></script>
</body>
</html>
`;

// Serves every scene folder (scenes/<name>/src/scene.js + settings.js) without
// per-scene main.js or index.html boilerplate, and populates the root gallery
// dynamically in dev. With SCENE=<name> set (npm run build <name>), turns
// index.html into that scene's standalone build entry.
function scenesPlugin(){
    return {
        name: 'pathtracer-scenes',
        resolveId(id){
            const m = id.match(/^\/@scene\/([A-Za-z0-9_-]+)$/);
            return m ? `\0scene:${m[1]}` : null;
        },
        load(id){
            const m = id.match(/^\0scene:([A-Za-z0-9_-]+)$/);
            if(!m) return null;
            const name = m[1];
            const abs = (...parts) => JSON.stringify(path.join(projectRoot, ...parts));
            return [
                `import createScene from ${abs('js/createScene.js')};`,
                `import {emit} from ${abs('js/scenegen/index.js')};`,
                `import description from ${abs('scenes', name, 'src/scene.js')};`,
                `import settings from ${abs('scenes', name, 'src/settings.js')};`,
                `createScene(emit(description, settings));`,
            ].join('\n');
        },
        transformIndexHtml: {
            order: 'pre',
            handler(html){
                if(scene) return sceneHtml(scene);
                const items = listScenes()
                    .map((n) => `      <li><a href="./scenes/${n}/">${n}</a></li>`)
                    .join('\n');
                return html.replace('<!-- SCENES -->', items);
            },
        },
        configureServer(server){
            server.middlewares.use(async (req, res, next) => {
                const url = (req.url ?? '').split('?')[0];
                const m = url.match(/^\/scenes\/([A-Za-z0-9_-]+)(\/|\/index\.html)?$/);
                if(!m) return next();
                const name = m[1];
                if(!existsSync(path.join(projectRoot, 'scenes', name, 'src', 'scene.js'))) return next();
                if(!m[2]){
                    res.statusCode = 301;
                    res.setHeader('Location', `/scenes/${name}/`);
                    res.end();
                    return;
                }
                const html = await server.transformIndexHtml(req.url, sceneHtml(name));
                res.statusCode = 200;
                res.setHeader('Content-Type', 'text/html');
                res.end(html);
            });
        },
    };
}


// Dev-only endpoint for the GUI's "Save to Scene" button: writes the posted
// settings.js contents to scenes/<name>/src/settings.js. Only the GUI's own
// localhost page may write (JSON + local Host + same Origin blocks CSRF / DNS
// rebinding).
function isOwnPage(req){
    let host   = req.headers.host ?? '';
    let local  = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
    let json   = /^application\/json\b/.test(req.headers['content-type'] ?? '');
    let origin = req.headers.origin;
    let same   = !origin || origin === `http://${host}` || origin === `https://${host}`;
    return local && json && same;
}

function saveSettingsPlugin(){
    return {
        name: 'save-settings',
        configureServer(server){
            server.middlewares.use('/__save-settings', (req, res, next) => {
                if(req.method !== 'POST') return next();
                if(!isOwnPage(req)){
                    res.statusCode = 403;
                    res.end(JSON.stringify({ ok: false, error: 'refused: not a same-origin JSON request from localhost' }));
                    return;
                }
                let body = '';
                req.on('data', (chunk) => { body += chunk; });
                req.on('end', () => {
                    try {
                        let { scene: name, contents } = JSON.parse(body);
                        if(!/^[A-Za-z0-9_-]+$/.test(name ?? '')) throw new Error('invalid scene name');
                        if(typeof contents !== 'string')         throw new Error('missing contents');
                        if(!existsSync(path.join(projectRoot, 'scenes', name, 'src', 'scene.js'))){
                            throw new Error(`unknown scene '${name}'`);
                        }
                        writeFileSync(path.join(projectRoot, 'scenes', name, 'src', 'settings.js'), contents, 'utf8');
                        res.statusCode = 200;
                        res.end(JSON.stringify({ ok: true, path: `scenes/${name}/src/settings.js` }));
                    } catch(err){
                        res.statusCode = 400;
                        res.end(JSON.stringify({ ok: false, error: String(err.message ?? err) }));
                    }
                });
            });
        },
    };
}


export default defineConfig({
    root:      projectRoot,
    publicDir: path.join(projectRoot, 'public'),                    // shared assets, copied into every build
    build:     scene ? { outDir: path.join(projectRoot, 'dist', scene), emptyOutDir: true } : {},
    server:    { fs: { allow: [projectRoot] } },
    optimizeDeps: { entries: ['index.html'] },
    plugins:   [glsl(), scenesPlugin(), saveSettingsPlugin()],
});
