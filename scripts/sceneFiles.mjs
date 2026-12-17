// The gallery and the renderer show the same source files. Follow static
// imports inside scenes/, stopping at the public library and renderer.
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {normalizePath, parseAst} from 'vite';
import {root, sceneSource} from './scenes.mjs';

const directory = path.join(root, 'scenes');

export function sceneFiles(name){
    const entry = sceneSource(name);
    if(!entry) throw new Error(`Unknown scene '${name}'`);
    const local = name + '/src/';
    const files = new Set([local + entry, local + 'settings.js']);

    // Set iteration visits new imports once, even for cycles and diamonds.
    for(const file of files){
        if(!file.endsWith('.js')) continue;
        const source = readFileSync(path.join(directory, file), 'utf8');
        for(const statement of parseAst(source).body){
            const spec = statement.source?.value;
            if(!spec || !(spec.startsWith('.') || spec.startsWith('/'))) continue;
            const base = spec.startsWith('/') ? root : path.join(directory, path.dirname(file));
            const target = path.resolve(base, spec.split('?')[0].replace(/^\//, ''));
            const relative = normalizePath(path.relative(directory, target));
            if(relative.startsWith('../')) continue;

            const shared = relative.startsWith('shared/') || !relative.includes('/');
            if(!shared && !(file.startsWith(local) && relative.startsWith(local))){
                throw new Error(`${file} imports ${relative}. Move common code into scenes/shared/.`);
            }
            files.add(relative);
        }
    }
    return [...files];
}
