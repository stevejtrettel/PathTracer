// Reproducible optional assets. No install hook, no unpinned "latest" URLs.
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile, rename} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const revision = 'a1cee632a1370aebf1fbb884e5b563bf36ab19da';
const hashes = {
    'LICENSE.txt': 'cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30',
    'rt_hdr_alb_nrm.tza': 'e586ef2ff48d7fbb7611986405220ed8fc5c13ca79bfc40be4dc742fbf959e1a',
    'rt_hdr_alb_nrm_small.tza': '980ea307e7825cae23ed8b1addf8de62ece84b61094795a5631ebf1c91b2e1a7',
    'rt_hdr_calb_cnrm.tza': 'd0057057bd76c64e3e67b449728ef8f4fd2f11ccfb74c1e59b9d50dafd50ee0e',
    'rt_hdr_calb_cnrm_large.tza': '08130cdc4f33b7a513d0073757f089ac830f900613bb5bad72ca42c52b934465',
};
const dir = process.env.OIDN_ASSET_DIR ?? fileURLToPath(new URL('../public/assets/oidn/', import.meta.url));
const digest = data => createHash('sha256').update(data).digest('hex');
await mkdir(dir, {recursive: true});
for(const [file, sha] of Object.entries(hashes)){
    const dest = `${dir}/${file}`;
    const existing = await readFile(dest).catch(() => null);
    if(existing && digest(existing) === sha){ console.log(`verified ${file}`); continue; }
    const url = `https://media.githubusercontent.com/media/pissang/oidn-web/${revision}/weights/${file}`;
    // Models are Git LFS objects; the license is an ordinary git blob.
    const source = file.endsWith('.tza') ? url : `https://raw.githubusercontent.com/pissang/oidn-web/${revision}/weights/${file}`;
    const response = await fetch(source, {signal: AbortSignal.timeout(120000)});
    if(!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if(digest(bytes) !== sha) throw new Error(`${file}: checksum mismatch; existing file was not replaced`);
    await writeFile(dest + '.download', bytes); await rename(dest + '.download', dest);
    console.log(`installed ${file}`);
}
