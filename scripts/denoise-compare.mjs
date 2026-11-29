// Denoise comparison: render scenes, denoise at several sample counts with each
// model, and save everything next to a long reference render.
//
//   node scripts/denoise-compare.mjs [--size 800x600] [--spp 64,256,1024] [--ref 4096]
//        [--models standard,small,clean,cleanLarge] [--sky sky] [--guides 64] scene...
//
// Writes audit/denoise-quality/<scene>/: raw_<spp>.png, <model>_<spp>.png, ref_<N>.png,
// guide_normal.png, guide_albedo.png and stats.json (total guide + network seconds per model,
// and the RMS difference from the reference in display space, 0..1).
// Needs the GPU to itself: anything else rendering makes the timings meaningless.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { root, startServer, launchChrome, openScene } from '../render-tests/denoise/browser.mjs';

const args = process.argv.slice(2);
let W = 800, H = 600, spps = [64, 256, 1024], ref = 8192, guides = 64, sky = 'sky';
let models = ['standard', 'small', 'clean', 'cleanLarge'];
const scenes = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--size') [W, H] = args[++i].split('x').map(Number);
  else if (a === '--spp') spps = args[++i].split(',').map(Number);
  else if (a === '--ref') ref = Number(args[++i]);
  else if (a === '--models') models = args[++i].split(',');
  else if (a === '--sky') sky = args[++i];
  else if (a === '--guides') guides = Number(args[++i]);
  else scenes.push(a);
}
const png = (dataUrl) => Buffer.from(dataUrl.split(',')[1], 'base64');

//---- in the page ----
//float RGBA (GL rows, bottom first) -> PNG data URL, rows flipped to top first
const floatToPng = `(px, w, h) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = 4 * ((h - 1 - y) * w + x), d = 4 * (y * w + x);
    for (let k = 0; k < 3; k++) img.data[d + k] = Math.max(0, Math.min(255, Math.round(255 * px[s + k])));
    img.data[d + 3] = 255;
  }
  g.putImageData(img, 0, 0); return c.toDataURL('image/png');
}`;
//RMS difference of two PNG data URLs, 0..1 per channel
const rms = `async (a, b) => {
  const load = (u) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; });
  const [A, B] = await Promise.all([load(a), load(b)]);
  const c = document.createElement('canvas'); c.width = A.width; c.height = A.height;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(A, 0, 0); const da = g.getImageData(0, 0, c.width, c.height).data;
  g.drawImage(B, 0, 0); const db = g.getImageData(0, 0, c.width, c.height).data;
  let s = 0, n = 0;
  for (let i = 0; i < da.length; i += 4) for (let k = 0; k < 3; k++) { const d = (da[i + k] - db[i + k]) / 255; s += d * d; n++; }
  return Math.sqrt(s / n);
}`;

const { server, port } = await startServer();
const cdp = await launchChrome();
try {
  for (const scene of scenes) {
    const dir = path.join(root, 'audit', 'denoise-quality', scene);
    mkdirSync(dir, { recursive: true });
    const p = await openScene(cdp, port, scene, W, H);
    const { ev, waitFor, frames } = p;
    const shot = () => ev(`__pt.canvas.toDataURL('image/png')`);
    await ev(`(__pt.denoise.guideSamples = ${guides}, __pt.denoise.guideSky = '${sky}', __pt.reset(), true)`);

    const stats = { referenceSeed: 1, inputSeed: 0, referenceSPP: ref, scene, size: `${W}x${H}`, guides, sky, runs: [] };
    const shots = {};
    for (const spp of spps) {
      //Stop At holds the render there; raising it resumes (and drops the last results)
      await ev(`(__pt.stopAt = ${spp}, true)`);
      await waitFor(`__pt.frameCount >= ${spp} && __pt.holding`, `${spp} spp`);
      await frames(2);
      shots[`raw_${spp}`] = await shot();
      for (const model of models) {
        await ev(`(__pt.denoise.show('${model}'), true)`);
        await waitFor(`!__pt.denoise.busy && __pt.denoise.showing === '${model}' || !!__pt.denoise.error`, `denoise ${model} at ${spp}`);
        const err = await ev(`__pt.denoise.error`);
        if (err) throw new Error(err);
        await frames(2);
        shots[`${model}_${spp}`] = await shot();
        const secs = await ev(`__pt.denoise.results['${model}'].secs`);
        stats.runs.push({ spp, model, secs });
        console.log(`  ${spp} spp  ${model.padEnd(11)} ${secs.toFixed(2)} s`);
      }
      if (!shots.guide_normal) {
        const g = await ev(`(() => { const d = __pt.denoise, w = __pt.accumulate.b.w, h = __pt.accumulate.b.h, f = ${floatToPng};
          return {normal: f(d.guides.normal, w, h), albedo: f(d.guides.albedo, w, h)}; })()`);
        shots.guide_normal = g.normal; shots.guide_albedo = g.albedo;
      }
      await ev(`(__pt.denoise.show('raw'), true)`);
    }

    const t0 = Date.now();
    await ev(`(__pt.tracer.updateUniforms({sampleSeed:1}), __pt.reset(), __pt.stopAt = ${ref}, true)`);
    await waitFor(`__pt.frameCount >= ${ref} && __pt.holding`, `reference ${ref} spp`, 3600000);
    await frames(2);
    shots[`ref_${ref}`] = await shot();
    console.log(`  reference ${ref} spp in ${((Date.now() - t0) / 1000).toFixed(0)} s`);

    for (const [name, url] of Object.entries(shots)) writeFileSync(path.join(dir, `${name}.png`), png(url));
    stats.rmsVsRef = {};
    for (const name of Object.keys(shots)) {
      if (name.startsWith('guide') || name.startsWith('ref')) continue;
      stats.rmsVsRef[name] = await ev(`(${rms})(${JSON.stringify(shots[name])}, ${JSON.stringify(shots[`ref_${ref}`])})`);
    }
    writeFileSync(path.join(dir, 'stats.json'), JSON.stringify(stats, null, 2));
    for (const [k, v] of Object.entries(stats.rmsVsRef)) console.log(`  rms ${k.padEnd(18)} ${v.toFixed(4)}`);
    await p.close();
  }
} finally {
  await cdp.close();
  await server.close();
}
