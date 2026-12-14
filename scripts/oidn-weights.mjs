// Vite bundles these files with the scene. Only setup needs GitHub.
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';

const revision = '28883d1769d5930e13cf7f1676dd852bd81ed9e7';
const source = 'https://media.githubusercontent.com/media/RenderKit/oidn-weights/' + revision;
const directory = new URL('../weights/', import.meta.url);
const models = {
    'rt_hdr_alb_nrm.tza': 'e586ef2ff48d7fbb7611986405220ed8fc5c13ca79bfc40be4dc742fbf959e1a',
    'rt_alb_large.tza': 'a8efbe6eed511f41c8f5ff9145923214cefb0703cf91a3b00a1dc131ade1600a',
    'rt_nrm_large.tza': '8ac7705ec5ac303116b40ad2f0880cd741ed1f4280828bf2f18f7635c3377257',
    'rt_hdr_calb_cnrm_large.tza': '08130cdc4f33b7a513d0073757f089ac830f900613bb5bad72ca42c52b934465',
};

function sha256(bytes){
    return createHash('sha256').update(bytes).digest('hex');
}

mkdirSync(directory, {recursive: true});
for(const [name, expected] of Object.entries(models)){
    const file = new URL(name, directory);
    if(existsSync(file) && sha256(readFileSync(file)) === expected) continue;

    console.log('Downloading OIDN model ' + name);
    const response = await fetch(source + '/' + name, {signal: AbortSignal.timeout(60000)});
    if(!response.ok) throw Error('Could not download ' + name + ' (HTTP ' + response.status + ')');
    const bytes = new Uint8Array(await response.arrayBuffer());
    if(sha256(bytes) !== expected) throw Error('OIDN checksum mismatch for ' + name);
    writeFileSync(file, bytes);
}
