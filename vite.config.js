import glsl from 'vite-plugin-glsl';
import { createServer, defineConfig } from 'vite';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import {root as projectRoot, hasScene, sceneSource} from './scripts/scenes.mjs';
import {galleryPage} from './scripts/gallery.mjs';

const scene = process.env.SCENE;

const sceneHtml = (name) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>PathTracer · ${name}</title>
</head>
<body>
  <script type="module" src="/@scene/${name}"></script>
</body>
</html>
`;

// Load the scene with Vite so GLSL imports and import.meta.glob work just
// as they do in dev. The standalone viewer runs on the prepared data.
async function compileScene(source, settingsFile){
    const server = await createServer({
        root: projectRoot, mode: 'production', configFile: false, plugins: [glsl()],
        server: {middlewareMode: true, ws: false},
        optimizeDeps: {noDiscovery: true},
    });
    try{
        const {default: prepareScene} = await server.ssrLoadModule('/js/prepareScene.js');
        const {default: description} = await server.ssrLoadModule(source);
        const {default: settings} = await server.ssrLoadModule(settingsFile);
        return {prepared: prepareScene(description, settings), settings};
    }finally{
        await server.close();
    }
}

// Serves every scene folder (scenes/<name>/src/scene.js or scene.glsl, plus settings.js) without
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
        async load(id){
            const m = id.match(/^\0scene:([A-Za-z0-9_-]+)$/);
            if(!m) return null;
            const name = m[1];
            const source = sceneSource(name);
            if(!source) throw new Error(`Unknown scene '${name}'`);
            const folder = `/scenes/${name}/src`;
            // Keep the two authored files readable even in a minified standalone build.
            const entry = `
                import createScene from '/js/createScene.js';
                import sceneText from '${folder}/${source}?raw';
                import settingsText from '${folder}/settings.js?raw';
                const files = {'${source}': sceneText, 'settings.js': settingsText};`;
            if(!scene){
                return `${entry}
                    import prepareScene from '/js/prepareScene.js';
                    import description from '${folder}/${source}';
                    import settings from '${folder}/settings.js';
                    createScene(prepareScene(description, settings), settings, files);`;
            }

            const {prepared, settings} = await compileScene(`${folder}/${source}`, `${folder}/settings.js`);
            this.emitFile({
                type: 'asset', fileName: 'third-party-notices.txt',
                source: readFileSync(path.join(projectRoot, 'public', 'third-party-notices.txt')),
            });
            return `${entry}\ncreateScene(${JSON.stringify(prepared)}, ${JSON.stringify(settings)}, files);`;
        },
        transformIndexHtml: {
            order: 'pre',
            handler(html, ctx){
                if(scene) return sceneHtml(scene);
                if(!html.includes('<!-- GALLERY -->')) return html;
                const page = galleryPage(ctx.originalUrl ?? ctx.path);
                return html.replace('<!-- PAGE TITLE -->', page.title)
                    .replace('<!-- ARCHIVE -->', page.archiveLink)
                    .replace('<!-- GALLERY -->', () => page.html);
            },
        },
        configureServer(server){
            server.middlewares.use(async (req, res, next) => {
                const url = (req.url ?? '').split('?')[0];
                const m = url.match(/^\/scenes\/([A-Za-z0-9_-]+)(\/|\/index\.html)?$/);
                if(!m) return next();
                const name = m[1];
                if(!hasScene(name)) return next();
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
                        if(!hasScene(name)){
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
    base:      scene ? './' : '/',
    build:     scene ? { outDir: path.join(projectRoot, 'dist', scene), emptyOutDir: true, copyPublicDir: false } : {},
    server:    { fs: { allow: [projectRoot] } },
    optimizeDeps: { entries: ['index.html'] },
    plugins:   [glsl(), scenesPlugin(), saveSettingsPlugin()],
});
