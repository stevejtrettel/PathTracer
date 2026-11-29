// Drives the Denoise tab the way a person would (clicking its real buttons and
// pressing V) and checks what happens at each step.
//   node scripts/denoise-test.mjs [scene] [--shots dir]
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { startServer, launchChrome, openScene } from '../render-tests/denoise/browser.mjs';

const args = process.argv.slice(2);
const scene = args.find((a) => !a.startsWith('--')) ?? 'cocktail';
const shotsAt = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;

const { server, port } = await startServer();
const cdp = await launchChrome();
let failures = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${what}`); if (!ok) failures++; };

try {
  const p = await openScene(cdp, port, scene, 1280, 800, shotsAt ? 2 : 1);
  const { ev, waitFor, frames } = p;
  const shot = async (name) => {
    if (!shotsAt) return;
    mkdirSync(shotsAt, { recursive: true });
    await frames(2);
    writeFileSync(path.join(shotsAt, name + '.png'), await p.screenshot());
  };
  const state = () => ev(`(() => { const d = __pt.denoise; return {
    showing: d.showing, wanted: d.wanted, busy: d.busy, paused: __pt.paused, spp: Math.floor(__pt.frameCount),
    results: Object.keys(d.results), status: d.status,
    buttons: [...document.querySelectorAll('.gui-seg-btn')].map((b) => b.textContent + (b.classList.contains('on') ? '*' : '') + (b.classList.contains('working') ? '~' : '')).join(' '),
    sppLine: document.querySelector('.gui-body.active .gui-pose')?.textContent,
  }; })()`);
  const click = (label) => ev(`(() => {
    const b = [...document.querySelectorAll('.gui-seg-btn, .gui-btn')].find((b) => b.offsetParent && b.textContent === ${JSON.stringify(label)});
    if (!b) throw new Error('no visible button ' + ${JSON.stringify(label)}); b.click(); return true; })()`);
  const key = (k) => ev(`(window.dispatchEvent(new KeyboardEvent('keydown', {key: '${k}'})), true)`);

  //open the panel on the Denoise tab
  await ev(`(() => { if (!document.querySelector('.gui').classList.contains('open')) document.querySelector('.gui-hamburger').click();
    [...document.querySelectorAll('.gui-tab')].find((b) => b.textContent === 'Denoise').click(); return true; })()`);
  await waitFor(`__pt.frameCount >= 20`, '20 spp');
  let s = await state();
  check(!s.paused && s.showing === 'raw' && s.buttons.startsWith('Raw*'), `live, raw shown: ${s.buttons} · "${s.status}"`);
  await shot('1-live');

  //pick Standard while live: pauses, makes guides, then shows it
  await click('Standard');
  await frames(3);
  s = await state();
  check(s.paused && s.busy && /guide images/.test(s.status) && /denoising/.test(s.sppLine), `Standard picked: paused + busy · "${s.status}" · "${s.sppLine}"`);
  await shot('2-guides');
  const spp = s.spp;
  await waitFor(`__pt.denoise.showing === 'standard' && !__pt.denoise.busy`, 'standard');
  await frames(2); //the UI refresh runs on rAF, after network completion
  s = await state();
  check(s.spp === spp && s.buttons.includes('Standard*'), `Standard shown, still ${s.spp} spp: ${s.buttons} · "${s.status}"`);
  await shot('3-standard');

  //pick Small, then Raw before Small is done: Small is made but Raw stays on screen
  await click('Small');
  await frames(1);
  s = await state();
  check(s.busy && s.buttons.includes('Small~'), `Small being made (no new guides): ${s.buttons} · "${s.status}"`);
  await click('Raw');
  await waitFor(`!__pt.denoise.busy`, 'small done');
  s = await state();
  check(s.showing === 'raw' && s.results.includes('small'), `Raw picked meanwhile stays shown; Small kept: ${s.results}`);

  //switching between made ones is instant
  await click('Small');
  s = await state();
  check(s.showing === 'small' && !s.busy, `Small shows at once`);
  await click('Standard');
  s = await state();
  check(s.showing === 'standard' && !s.busy, `Standard shows at once`);

  //V flips to Raw and back to the last pick
  await key('v'); s = await state();
  check(s.showing === 'raw', `V -> raw`);
  await key('v'); s = await state();
  check(s.showing === 'standard', `V -> standard again`);

  //Resume: back to live raw, results dropped, samples keep counting from where they were
  await click('Resume');
  await frames(5);
  s = await state();
  check(!s.paused && s.showing === 'raw' && s.results.length === 0 && s.spp > spp, `Resume: live again at ${s.spp} spp, results dropped`);

  //Auto Denoise: pauses once at N with the model last picked (Standard)
  const n = s.spp + 40;
  await ev(`(() => { const rows = [...document.querySelectorAll('.gui-body.active .knob')];
    const at = rows.find((r) => r.textContent.startsWith('At (spp)')).querySelector('.knob-num');
    at.value = ${n}; at.dispatchEvent(new Event('change'));
    const box = rows.find((r) => r.textContent.startsWith('Auto Denoise')).querySelector('.knob-check');
    box.checked = true; box.dispatchEvent(new Event('change')); return true; })()`);
  await waitFor(`__pt.denoise.showing === 'standard' && !__pt.denoise.busy`, 'auto denoise');
  s = await state();
  check(s.paused && s.spp === n, `auto: paused at ${s.spp} (asked ${n}) and showing Standard`);

  //Resume after the automatic stop carries on (it fires once)
  await click('Resume');
  await frames(10);
  s = await state();
  check(!s.paused && s.spp > n && s.showing === 'raw', `resumed past it: ${s.spp} spp, not stopped again`);

  //Restart drops everything and re-arms the automatic stop
  await click('Restart');
  await frames(3);
  s = await state();
  check(s.spp < 10 && s.showing === 'raw', `Restart: ${s.spp} spp`);

  //changing a guide setting drops what was made with the old guides
  //(and the automatic stop is off again, so it can't pause the render first)
  await ev(`(() => { const box = [...document.querySelectorAll('.gui-body.active .knob')]
    .find((r) => r.textContent.startsWith('Auto Denoise')).querySelector('.knob-check');
    box.checked = false; box.dispatchEvent(new Event('change')); return true; })()`);
  await click('Pause');
  await click('Small');
  await waitFor(`__pt.denoise.showing === 'small' && !__pt.denoise.busy`, 'small again');
  await ev(`(() => { const row = [...document.querySelectorAll('.knob-numrow')].find((r) => r.textContent.startsWith('Guide Samples'));
    const input = row.querySelector('.knob-num'); input.value = 16; input.dispatchEvent(new Event('change')); return true; })()`);
  s = await state();
  check(s.showing === 'raw' && s.results.length === 0, `Guide Samples changed: results dropped`);
  await click('Small');
  await waitFor(`__pt.denoise.showing === 'small' && !__pt.denoise.busy`, 'small with 16 guide samples');
  check(true, `remade with 16 guide samples: "${(await state()).status}"`);
  await shot('4-small');

  //Restart while the network runs: that run finishes quietly and frees its
  //memory; the next denoise must start cleanly after it
  await click('Clean');
  await waitFor(`/^denoising/.test(__pt.denoise.status)`, 'Clean reaches the network');
  await click('Restart');
  await frames(3);
  s = await state();
  check(!s.busy && s.showing === 'raw' && s.results.length === 0, `Restart mid-network: dropped (${s.spp} spp)`);
  await click('Resume');   //(the render was paused before; Restart keeps that)
  await waitFor(`__pt.frameCount >= 10`, '10 spp', 120000);
  await click('Pause');
  await click('Clean');
  await waitFor(`__pt.denoise.showing === 'clean' && !__pt.denoise.busy || !!__pt.denoise.error`, 'Clean after the cancelled run');
  s = await state();
  check(s.showing === 'clean', `the next denoise after it works: "${s.status}"`);


  // Keep additional regression probes small. Downloads are intercepted at the
  // application's boundary; no test writes files into the user's Downloads.
  await ev(`(() => {
    __pt.denoise.auto=false; __pt.autoSave=false; __pt.paused=false;
    __pt.resize({x:512,y:320}); __pt.reset(); __pt.stopAt=8;
    __pt.denoise.guideSamples=2;
    window.__exports=[];
    __pt.download=(blob,name)=>__exports.push({blob,name});
    return true;
  })()`);
  await waitFor('__pt.frameCount===8','8 samples');
  const failure = await ev(`(async () => {
    const source=await (await fetch('/js/denoise/OIDN.js')).text();
    const {NativeUNetExecutor:UNet}=await import(source.split('import("')[1].split('"')[0]);
    window.__UNet=UNet;
    const execute=UNet.prototype.executeCPU, dispose=UNet.prototype.dispose;
    let disposed=0;
    UNet.prototype.dispose=function(){disposed++;return dispose.call(this);};
    UNet.prototype.executeCPU=async function(){throw new Error('injected asynchronous failure');};
    let message;
    try { await __pt.denoise.finish('small'); } catch(err){message=err.message;}
    finally {UNet.prototype.executeCPU=execute;UNet.prototype.dispose=dispose;}
    return {message,disposed,busy:__pt.denoise.busy};
  })()`);
  check(!failure.busy && failure.disposed===1 && /asynchronous failure/.test(failure.message), `async failure rejects and disposes: ${JSON.stringify(failure)}`);
  await ev(`__pt.denoise.finish('small').then(()=>true)`);
  check(await ev(`__pt.denoise.showing==='small' && !__pt.denoise.error`), 'retry after async failure succeeds without reload');

  const lost = await ev(`(async () => {
    const execute=__UNet.prototype.executeCPU;
    __UNet.prototype.executeCPU=async function(...args){__pt.denoise.net.device.destroy();return execute.apply(this,args);};
    let failed=false;
    try {await __pt.denoise.finish('standard');} catch {failed=true;}
    finally {__UNet.prototype.executeCPU=execute;}
    return {failed,busy:__pt.denoise.busy};
  })()`);
  check(lost.failed && !lost.busy, 'device loss settles the finishing operation');
  await ev(`__pt.denoise.finish('standard').then(()=>true)`);
  check(await ev(`__pt.denoise.showing==='standard'`), 'retry reacquires the lost GPU device');

  const missing = await ev(`(async () => {
    const fetchOriginal=window.fetch;
    delete __pt.denoise.net.weights.cleanLarge;
    window.fetch=(url,...rest)=>String(url).includes('rt_hdr_calb_cnrm_large.tza')
      ? Promise.resolve(new Response('missing',{status:404})) : fetchOriginal(url,...rest);
    let message='';
    try {await __pt.denoise.finish('cleanLarge');} catch(err){message=err.message;}
    finally {window.fetch=fetchOriginal;}
    return message;
  })()`);
  check(/setup:oidn/.test(missing) && !(await ev('__pt.denoise.busy')), 'missing model fails with the installer command, without wedging');

  const cancelled = await ev(`(async () => {
    __pt.denoise.setGuideSamples(64);
    const pending=__pt.denoise.finish('small').then(()=>false,err=>err.name==='AbortError');
    __pt.reset();
    return await pending;
  })()`);
  check(cancelled, 'restart during guide capture rejects the snapshot completion');

  // Same-threshold automatic finishing must save the denoised image, once.
  await ev(`(__pt.stopAt=0,__pt.paused=false,__pt.reset(),__pt.denoise.guideSamples=2,
    __pt.denoise.model='small',__pt.denoise.auto=true,__pt.denoise.autoAt=8,
    __pt.autoSave=true,__pt.autoSaveSPP=8,__exports=[],true)`);
  await waitFor(`__exports.some(e=>e.name.endsWith('.json')) || !!__pt.exportError`, 'automatic print save');
  const automatic = await ev(`({names:__exports.map(e=>e.name),error:__pt.exportError,spp:__pt.frameCount})`);
  check(!automatic.error && automatic.spp===8 && automatic.names.filter(n=>n.endsWith('.png')).length===1 && automatic.names.some(n=>n.endsWith('_raw.pfm')), `Auto Save waits for denoise and retains raw HDR: ${automatic.names.join(', ')}`);
  const depth = await ev(`__exports.find(e=>e.name.endsWith('.png')).blob.arrayBuffer().then(b=>new Uint8Array(b)[24])`);
  check(depth===16, 'automatic print PNG is 16-bit');

  // Full image and overlapping tiles use the same per-pixel random sequence.
  // Compare both raw float masters and denoised assembled PNGs.
  await ev(`(__pt.denoise.auto=false,__pt.autoSave=false,__pt.stopAt=0,__exports=[],
    __pt.startHDRender(513,321,8,{denoise:true,maxTile:1024,inputScale:1,format:'png16'}),true)`);
  await waitFor('!__pt.rendering','untiled HD');
  const whole = await ev(`({names:__exports.map(e=>e.name),error:__pt.exportError})`);
  check(!whole.error && whole.names.some(n=>n.includes('denoised_small.png')), 'HD awaits denoising before export');
  await ev(`(window.__whole=__exports,__exports=[],__pt.startHDRender(513,321,8,
    {denoise:true,maxTile:260,inputScale:1,format:'png16'}),true)`);
  await waitFor('!__pt.rendering','four-tile HD');
  const tiled = await ev(`({names:__exports.map(e=>e.name),error:__pt.exportError})`);
  check(!tiled.error && tiled.names.filter(n=>n.endsWith('_raw.pfm')).length===4, `HD exports all four raw/denoised tiles and stitches (${tiled.names.length} files)`);
  const equivalence = await ev(`(async () => {
    const {stitchPNG16}=await import('/js/export/images.js');
    const pfm=async blob=>{
      const bytes=new Uint8Array(await blob.arrayBuffer());let p=0,n=0;
      while(n<3){if(bytes[p++]===10)n++;}
      const header=new TextDecoder().decode(bytes.subarray(0,p)).split('\\n');
      const [w,h]=header[1].split(' ').map(Number);
      return {w,h,view:new DataView(bytes.buffer,p)};
    };
    const whole=await pfm(__whole.find(e=>e.name.endsWith('_raw.pfm')).blob);
    let max=0,sum=0,n=0;
    for(const entry of __exports.filter(e=>e.name.endsWith('.json'))){
      const meta=JSON.parse(await entry.blob.text()),win=meta.window;
      const stem=entry.name.replace('_denoised_small.json','_raw.pfm');
      const tile=await pfm(__exports.find(e=>e.name===stem).blob);
      const bottom=321-win.outputY-tile.h;
      for(let y=0;y<tile.h;y++)for(let x=0;x<tile.w;x++)for(let c=0;c<3;c++){
        const a=whole.view.getFloat32((((bottom+y)*513+win.outputX+x)*3+c)*4,true);
        const b=tile.view.getFloat32(((y*tile.w+x)*3+c)*4,true);
        const d=Math.abs(a-b)/(1+Math.abs(a));max=Math.max(max,d);sum+=d;n++;
      }
    }
    const decode=async blob=>{
      const b=new Uint8Array(await blob.arrayBuffer()),v=new DataView(b.buffer),idat=[];
      for(let p=8;p<b.length;){let len=v.getUint32(p);
        if(String.fromCharCode(...b.subarray(p+4,p+8))==='IDAT')idat.push(b.subarray(p+8,p+8+len));p+=len+12;}
      return new DataView(await new Response(new Blob(idat).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
    };
    const A=await decode(__whole.find(e=>e.name.endsWith('_denoised_small.png')).blob);
    const final=__exports.find(e=>e.name==='hd_8spp_513x321_denoised_small.png');
    const B=await decode(final.blob);
    let pngMean=0,pngMax=0;
    for(let y=0;y<321;y++)for(let x=0;x<513*3;x++){
      const p=y*(513*6+1)+1+x*2,d=Math.abs(A.getUint16(p)-B.getUint16(p))/65535;
      pngMean+=d;pngMax=Math.max(pngMax,d);
    }
    return {rawMax:max,rawMean:sum/n,pngMean:pngMean/(513*321*3),pngMax};
  })()`);
  check(equivalence.rawMax===0, `overlapping tile raw pixels match whole image: ${JSON.stringify(equivalence)}`);
  check(equivalence.pngMax<=1/65535, 'denoised tiling agrees with whole-image inference within one 16-bit level');

  // Cancel while guides are pending: the raw recovery master may be saved;
  // no completed/denoised artifact from that cancelled job may arrive later.
  await ev(`(__exports=[],__pt.denoise.guideSamples=128,__pt.startHDRender(320,200,2,
    {denoise:true,maxTile:400,inputScale:1}),true)`);
  await waitFor(`__pt.denoise.busy`,'HD guides');
  await ev(`(__pt.stopHDRender(),true)`);
  await frames(10);
  check(await ev(`!__pt.rendering && !__pt.denoise.busy && !__exports.some(e=>e.name.includes('denoised'))`), 'cancelling HD prevents late denoised exports and unlocks the render');

  check(p.errors.length === 0, `no page errors${p.errors.length ? ': ' + p.errors[0] : ''}`);
  await p.close();
} catch (err) {
  console.log('FAIL  ' + err.message);
  failures++;
} finally {
  await cdp.close();
  await server.close();
}
console.log(failures ? `${failures} failed` : 'all ok');
process.exit(failures ? 1 : 0);
