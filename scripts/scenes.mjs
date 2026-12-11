//The gallery, CLI, generator and render tests all use the same scene list.
//Read it on demand so a new scene appears without restarting Vite.
import {existsSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

export const root = fileURLToPath(new URL('../', import.meta.url));
const directory = path.join(root, 'scenes');

export function hasScene(name){
    return /^[A-Za-z0-9_-]+$/.test(name)
        && existsSync(path.join(directory, name, 'src', 'scene.js'));
}

export function listScenes(){
    return readdirSync(directory).filter(hasScene).sort();
}
