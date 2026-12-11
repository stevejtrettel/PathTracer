import { spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// Thin vite wrapper:
//   npm run dev            serve every scene (/ is the live gallery)
//   npm run dev <name>     serve everything and open /scenes/<name>/
//   npm run build <name>   build just that scene into dist/<name>/
//   npm run preview <name> preview dist/<name>/
const [, , mode, scene] = process.argv;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const hasScene = (name) => existsSync(path.join(root, 'scenes', name, 'src', 'scene.js'));

const scenesList = () =>
  readdirSync(path.join(root, 'scenes'), { withFileTypes: true })
    .filter((d) => d.isDirectory() && hasScene(d.name))
    .map((d) => `  ${d.name}`)
    .sort()
    .join('\n');

if ((mode === 'build' || mode === 'preview') && !scene) {
  console.error(`Usage: npm run ${mode} <scene>\n\nScenes:\n${scenesList()}`);
  process.exit(1);
}
if (scene && !hasScene(scene)) {
  console.error(`Scene not found: ${scene}\n\nScenes:\n${scenesList()}`);
  process.exit(1);
}

const env = { ...process.env };
let viteArgs;
if (mode === 'build')        { viteArgs = ['build'];   env.SCENE = scene; }
else if (mode === 'preview') { viteArgs = ['preview']; env.SCENE = scene; }
else {
  viteArgs = ['--host', '127.0.0.1'];
  if (scene) viteArgs.push('--open', `/scenes/${scene}/`);
}

const child = spawn('npx', ['vite', ...viteArgs], { stdio: 'inherit', cwd: root, env });
child.on('exit', (code) => process.exit(code ?? 0));
