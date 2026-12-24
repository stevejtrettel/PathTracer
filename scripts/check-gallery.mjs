// Resolve links under a project subdirectory, as GitHub Pages does.
import assert from 'node:assert/strict';
import {readFileSync, statSync} from 'node:fs';
import path from 'node:path';
import {listScenes, root} from './scenes.mjs';
import {galleryRoutes} from './gallery.mjs';
import {predecessors} from './gallery-predecessors.mjs';

const site = new URL('https://example.org/PathTracer/');
const directory = path.join(root, 'dist/gallery');

function check(link, base = site){
    const url = new URL(link, base);
    assert(url.href.startsWith(site.href), `Link leaves gallery: ${link} on ${base.pathname}`);
    const file = path.join(directory, url.pathname.slice(site.pathname.length),
        url.pathname.endsWith('/') ? 'index.html' : '');
    assert(statSync(file, {throwIfNoEntry: false})?.isFile(), `Missing ${file} on ${base.pathname}`);
    return file;
}

const externalLinks = new Set([
    'https://stevejtrettel.site/',
    'https://github.com/stevejtrettel/PathTracer',
    'https://github.com/stevejtrettel/PathTracer/blob/main/docs/scene-authoring.md',
]);
const scenes = listScenes();
const featured = new Set();
const archive = new Set();
const routes = [...galleryRoutes, ...scenes.map(name => 'scenes/' + name)];
for(const route of routes){
    const page = new URL(route ? route + '/' : './', site);
    const html = readFileSync(check('index.html', page), 'utf8');
    for(const [, attr, link] of html.matchAll(/(href|src)="([^"]+)"/g)){
        if(attr === 'href' && externalLinks.has(link)) continue;
        const file = check(link, page);
        if(link.endsWith('#scenes')) assert(readFileSync(file, 'utf8').includes('id="scenes"'));
    }
    if(route.startsWith('scenes/')){
        assert(html.includes('<script type="module"'), `Missing viewer on ${route}`);
    }else{
        const cards = route === 'archive' ? archive : featured;
        for(const [, name] of html.matchAll(/<li data-name="([^"]+)"/g)) cards.add(name);
        const index = JSON.parse(html.match(/id="scene-index">(.+?)<\/script>/)[1]);
        assert.deepEqual(index.map(([name]) => name), scenes);
        for(const [, image] of index) if(image) check(image);
    }
}
// Check the rendered cards independently of the gallery's selection logic.
const replaced = new Set();
for(const [current, earlier] of Object.entries(predecessors)){
    if(featured.has(current)) for(const name of earlier) replaced.add(name);
}
for(const name of scenes){
    const expected = !featured.has(name) && !replaced.has(name);
    assert.equal(archive.has(name), expected, `Incorrect archive listing for ${name}`);
}
check('third-party-notices.txt');
console.log(`Checked ${galleryRoutes.length} gallery pages, ${scenes.length} scenes and search previews.`);
