// Resolve links under a project subdirectory, as GitHub Pages does.
import assert from 'node:assert/strict';
import {readFileSync, statSync} from 'node:fs';
import path from 'node:path';
import {listScenes, root} from './scenes.mjs';
import {galleryRoutes} from './gallery.mjs';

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

const scenes = listScenes();
const routes = [...galleryRoutes, ...scenes.map(name => 'scenes/' + name)];
for(const route of routes){
    const page = new URL(route ? route + '/' : './', site);
    const html = readFileSync(check('index.html', page), 'utf8');
    for(const [, link] of html.matchAll(/(?:href|src)="([^"]+)"/g)) check(link, page);
    if(route.startsWith('scenes/')){
        assert(html.includes('<script type="module"'), `Missing viewer on ${route}`);
    }else{
        const index = JSON.parse(html.match(/id="scene-index">(.+?)<\/script>/)[1]);
        assert.deepEqual(index.map(([name]) => name), scenes);
        for(const [, image] of index) if(image) check(image);
    }
}
check('third-party-notices.txt');
console.log(`Checked ${galleryRoutes.length} gallery pages, ${scenes.length} scenes and search previews.`);
