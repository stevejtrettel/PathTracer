import {sceneFiles} from './scripts/sceneFiles.mjs';
import glsl from 'vite-plugin-glsl';
import {createServer, defineConfig, normalizePath} from 'vite';
import {existsSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {root as projectRoot, hasScene, listScenes, sceneSource} from './scripts/scenes.mjs';
import {frontImage, galleryHtml, galleryRoutes} from './scripts/gallery.mjs';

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

// A single SSR server evaluates scene sources for an entire build. Rollup
// shares the viewer, shaders and denoising assets between the HTML entries.
function scenesPlugin(gallery){
    let compiler;
    const pages = new Map();
    return {
        name: 'pathtracer-scenes',
        config(){
            if(!gallery) return;
            for(const name of listScenes()){
                const id = normalizePath(path.join(projectRoot, 'scenes', name, 'index.html'));
                pages.set(id, name);
            }
            return {build: {rollupOptions: {input: [...pages.keys()]}}};
        },
        async buildStart(){
            if(!scene && !gallery) return;
            compiler = await createServer({
                root: projectRoot, mode: 'production', configFile: false, plugins: [glsl()],
                server: {middlewareMode: true, ws: false},
                optimizeDeps: {noDiscovery: true},
            });
            this.emitFile({
                type: 'asset', fileName: 'third-party-notices.txt',
                source: readFileSync(path.join(projectRoot, 'public', 'third-party-notices.txt')),
            });
        },
        async buildEnd(){
            await compiler?.close();
        },
        resolveId(id){
            if(pages.has(id)) return id;
            const m = id.match(/^\/@scene\/([A-Za-z0-9_-]+)$/);
            return m ? `\0scene:${m[1]}` : null;
        },
        async load(id){
            if(pages.has(id)) return sceneHtml(pages.get(id));
            const m = id.match(/^\0scene:([A-Za-z0-9_-]+)$/);
            if(!m) return null;
            const name = m[1];
            const source = sceneSource(name);
            if(!source) throw new Error(`Unknown scene '${name}'`);
            const folder = `/scenes/${name}/src`;
            // Include the shared construction in View source, even in standalone builds.
            const files = sceneFiles(name);
            const imports = files.map((file, i) => {
                this.addWatchFile(path.join(projectRoot, 'scenes', file));
                return `import text${i} from ${JSON.stringify('/scenes/' + file + '?raw')};`;
            });
            const labels = files.map((file, i) => {
                const label = file.replace(name + '/src/', '');
                return `${JSON.stringify(label)}: text${i}`;
            });
            const entry = `
                import createScene from '/js/createScene.js';
                ${imports.join('\n')}
                const files = {${labels.join(', ')}};`;
            if(!compiler){
                return `${entry}
                    import prepareScene from '/js/prepareScene.js';
                    import description from '${folder}/${source}';
                    import settings from '${folder}/settings.js';
                    createScene(prepareScene(description, settings), settings, files);`;
            }

            const {default: prepareScene} = await compiler.ssrLoadModule('/js/prepareScene.js');
            const {default: description} = await compiler.ssrLoadModule(`${folder}/${source}`);
            const {default: settings} = await compiler.ssrLoadModule(`${folder}/settings.js`);
            const prepared = prepareScene(description, settings);
            return `${entry}\ncreateScene(${JSON.stringify(prepared)}, ${JSON.stringify(settings)}, files);`;
        },
        transformIndexHtml: {
            order: 'pre',
            handler(html, ctx){
                if(scene) return sceneHtml(scene);
                if(!html.includes('<!-- GALLERY -->')) return html;
                return galleryHtml(html, ctx.originalUrl ?? ctx.path);
            },
        },
        generateBundle(){
            if(!gallery) return;
            const template = readFileSync(path.join(projectRoot, 'index.html'), 'utf8');
            // Gallery pages are emitted directly, outside Vite's HTML asset pipeline.
            const styles = path.join(projectRoot, 'public/gallery-style');
            for(const file of readdirSync(styles)){
                this.emitFile({type: 'asset', fileName: 'gallery-style/' + file,
                    source: readFileSync(path.join(styles, file))});
            }
            for(const route of [...galleryRoutes, 'light-and-optics']){
                const dir = route ? route + '/' : '';
                const prefix = route ? '../' : './';
                const html = galleryHtml(template, '/' + dir)
                    .replaceAll(/(href|src)="\//g, '$1="' + prefix);
                this.emitFile({type: 'asset', fileName: dir + 'index.html', source: html});
            }
            this.emitFile({
                type: 'asset', fileName: frontImage,
                source: readFileSync(path.join(projectRoot, frontImage)),
            });
            for(const name of pages.values()){
                for(const ext of ['jpg', 'png']){
                    const fileName = `docs/gallery/${name}.${ext}`;
                    const file = path.join(projectRoot, fileName);
                    if(!existsSync(file)) continue;
                    this.emitFile({type: 'asset', fileName, source: readFileSync(file)});
                    break;
                }
            }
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


// The dev server's endpoint for the GUI's "Save to Scene" button writes the
// posted text to scenes/<name>/src/settings.js. Only the GUI's own localhost
// page may write. Requiring JSON, a local Host and the same Origin blocks
// CSRF and DNS rebinding.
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


export default defineConfig(({mode}) => {
    const gallery = mode === 'gallery';
    const output = gallery ? 'gallery' : scene;
    return {
        root: projectRoot,
        base: output ? './' : '/',
        build: output ? {
            outDir: path.join(projectRoot, 'dist', output),
            emptyOutDir: true,
            copyPublicDir: false,
        } : {},
        server: {fs: {allow: [projectRoot]}},
        optimizeDeps: {entries: ['index.html']},
        plugins: [glsl(), scenesPlugin(gallery), saveSettingsPlugin()],
    };
});
