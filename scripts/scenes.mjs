// The gallery, CLI, generator and render tests all use the same scene list.
// Read it on demand so a new scene appears without restarting Vite.
import {existsSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

export const root = fileURLToPath(new URL('../', import.meta.url));
const directory = path.join(root, 'scenes');

export function validSceneName(name){
    return typeof name === 'string' && /^[A-Za-z0-9_-]+$/.test(name);
}

function sourceFiles(name){
    if(!validSceneName(name)) return [];
    const src = path.join(directory, name, 'src');
    return ['scene.js', 'scene.glsl'].filter(file => existsSync(path.join(src, file)));
}

// Only reject conflicting files when loading that scene. The gallery
// should still work while someone is editing a scene folder.
export function sceneSource(name){
    const files = sourceFiles(name);
    if(files.length > 1) throw new Error(`Choose either scene.js or scene.glsl in scenes/${name}/src. Found both.`);
    return files[0] ?? null;
}

export function hasScene(name){
    return sourceFiles(name).length > 0;
}

export function listScenes(){
    return readdirSync(directory).filter(hasScene).sort();
}
