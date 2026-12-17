// Runs Vite for the scenes.
//
//   npm run dev              serve every scene, with the live gallery at /
//   npm run dev <name>       serve everything and open /scenes/<name>/
//   npm run build <name>     build only that scene into dist/<name>/
//   npm run preview <name>   preview dist/<name>/
import {spawn} from 'node:child_process';
import {root, hasScene, listScenes} from './scenes.mjs';

const [, , mode, scene] = process.argv;
const scenesList = () => listScenes().map(name => `  ${name}`).join('\n');

if((mode === 'build' || mode === 'preview') && !scene){
    console.error(`Usage: npm run ${mode} <scene>\n\nScenes:\n${scenesList()}`);
    process.exit(1);
}
if(scene && !hasScene(scene)){
    console.error(`Scene not found: ${scene}\n\nScenes:\n${scenesList()}`);
    process.exit(1);
}

const env = {...process.env};
let viteArgs;
if(mode === 'build'){
    viteArgs = ['build'];
    env.SCENE = scene;
}else if(mode === 'preview'){
    viteArgs = ['preview'];
    env.SCENE = scene;
}else{
    viteArgs = ['--host', '127.0.0.1'];
    if(scene) viteArgs.push('--open', `/scenes/${scene}/`);
}

const child = spawn('npx', ['vite', ...viteArgs], {stdio: 'inherit', cwd: root, env});
child.on('exit', (code) => process.exit(code ?? 0));
