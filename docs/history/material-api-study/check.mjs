// Run with node from the PathTracer root. The module edits live in Vite's memory.
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {root, listScenes, sceneSource} from '../../scripts/scenes.mjs';

// Compare the live examples with equivalent constructor or chain syntax.
const examples={
    roughness: [
        ['copper.with({roughness})', 'metal({specular: metals.copper, roughness})'],
    ],
    porcelainTeacup: [
        ['const porcelain = glaze.with({', 'const porcelain = glaze.with({ior: 1.4}).with({'],
        ['    ior: 1.4, scatter: 1,','    scatter: 1,'],
    ],
    coloredPencils: [
        ['gloss({diffuse: color, roughness: polish})','gloss({diffuse: color}).with({roughness: polish})'],
    ],
    glassFinishes: [
        ['clear.with({tint, depth})', 'glass({ior, tint, depth})'],
        ['tinted.with({roughness: frost})', 'glass({ior, tint, depth, roughness: frost})'],
    ],
    emissionStudy: [
        ['    roughness: 0.065,\n    glow:', '}).with({roughness: 0.065}).with({\n    glow:'],
    ],
    alabasterLight: [
        ['    gloss: 0.17,\n    roughness: 0.065,\n});','}).with({gloss: 0.17}).with({roughness: 0.065});'],
    ],
    honeyAgate: [
        ['tint: patterns.agate(cut).color, depth: 0.82', 'absorb: absorbFor(patterns.agate(cut).color, 0.82)'],
        ['solid, lib, knob','solid, lib, knob, absorbFor'],
    ],
};
function overlay(mode){
    return {name:'study',enforce:'pre',transform(code,id){
        // Force a round trip through an empty edit for every material leaf.
        if(mode==='unchanged' && id.endsWith('/js/scenegen/materials.js')){
            const hook = 'const base = asMaterial(value);\n        const {surface, medium}';
            assert(code.includes(hook));
            return code.replace(hook, hook.replace('asMaterial(value)', 'asMaterial(value).with({})'));
        }
        if(mode!=='examples')return;
        const scene=id.match(/\/scenes\/(\w+)\/src\/scene.js$/)?.[1];
        if(!examples[scene])return;
        for(const [find,replace] of examples[scene]){
            assert(code.includes(find),scene+' needs updating');
            code=code.replace(find,replace);
        }
        return code;
    }};
}
const setup=mode=>createServer({root,server:{middlewareMode:true,ws:false},logLevel:'silent',
    optimizeDeps:{noDiscovery:true},plugins:mode?[overlay(mode)]:[]});
const all=listScenes();
const names=all.filter(name=>sceneSource(name)==='scene.js');
console.log('Scenes',all.length,'JS',names.length,'GLSL',all.length-names.length);
const stats={};
const mark=(tag,n)=>{(stats[tag]??=new Set()).add(n)};
function scan(m,n){
    if(!m)return;
    if(m.body!==undefined){mark('raw body',n);return}
    if(m.branches){mark('choice',n); for(const {branch} of m.branches)scan(branch,n);return}
    if(m.bump)mark('bump',n);
    for(const field of ['surface','medium']){
        for(const key of Object.keys(m[field]??{}))mark(field+'.'+key,n);
    }
}
function visit(obj,n){
    for(const child of obj.objects??[])visit(child,n);
    for(const m of [obj.material,obj.front,obj.back,...Object.values(obj.materials??{})])scan(m,n);
}
const ref=new Map();
const normalize=s=>s.replace(/Material m = defaultMaterial\(\);  \/\/[^\n]*/g,'Material m = defaultMaterial();');
for(const mode of [null,'unchanged','examples']){
    const server=await setup(mode);
    const load=path=>server.ssrLoadModule(path);
    try{
        const api=await load('/js/scenegen/index.js');
        const presets=await load('/js/presets/index.js');
        let identical=0;
        const targets=mode==='examples'?Object.keys(examples):names;
        for(const n of targets){
            const d=(await load('/scenes/'+n+'/src/scene.js')).default;
            const result=api.emit(d);
            if(!mode){
                ref.set(n,result);
                for(const obj of d.objects)visit(obj,n);
            }else{
                const old=ref.get(n);
                if(old.glsl===result.glsl) identical++;
                else console.log('Changed name comments',n);
                const clean=s=>JSON.stringify({...s,glsl:mode==='examples'?normalize(s.glsl):s.glsl});
                assert(clean(old)===clean(result),n+' changed beyond a material name comment');
            }
        }
        if(!mode)console.log('Unique JS scenes using each property on an object',Object.fromEntries(Object.entries(stats).map(([k,s])=>[k,s.size])));
        else console.log(mode,'matched',targets.length,'including',identical,'with byte-identical GLSL');
        if(mode==='unchanged'){
            const {glsl,scene,solid,surface,trace,lib,emit,knob}=api;
            const {patterns,marble,walnut,metal,metals,lapis,glass,gradedIndex}=presets;

            const ball=lib.ball({radius:1});
            const make=m=>emit(scene({objects:[solid('sample',{shape:ball,material:m})]}));
            let count=0;
            for(const key of Object.keys(patterns)){
                const m=presets[key](), original=JSON.stringify(m);
                const polished=m.with({roughness: 0.08});
                make(polished);
                assert.equal(JSON.stringify(m),original);
                assert.deepEqual(Object.keys(m),Object.keys(polished));
                if(key!=='lapis') {
                    const a=make(m.with({transmit:1, ior:1.4, meanFreePath:0.07, scatter:1}));
                    const b=make(api.material({...m.surface, bump:m.bump, transmit:1, ior:1.4, meanFreePath:0.07, scatter:1}));
                    assert.equal(normalize(a.glsl),normalize(b.glsl));
                    count++;
                }
            }
            console.log('Polish:',Object.keys(patterns).length,'procedural presets, subsurface equivalent to flat material:', count);
            const gold=metal({specular:metals.gold}), original=marble(), mask=glsl`q.y>0.`;
            const v=original.where(mask,gold).with({roughness: 0.4});
            assert.equal(v.cases[0][1].surface.roughness,0.4);
            assert.equal(v.otherwise.surface.roughness,0.4);
            assert.equal(original.with({roughness: 0.4}).where(mask,gold).cases[0][1].surface.roughness,0.12);
            assert.equal(original.with({gloss: 0}).with({roughness: 0}).surface.gloss,0);
            const b=walnut({bump:0.01});
            assert.deepEqual(b.with({roughness: 0.1}).bump,b.bump);
            assert.equal(b.with({bump:null}).bump,null);
            const k=knob('shine',{value:0.2});
            assert.equal(make(original.with({gloss: k}).with({gloss: 0.15})).knobs.length,0);
            assert.equal(make(original.with({roughness: k})).knobs.length,1);
            assert.equal(original.with({meanFreePath:0.1}).surface.transmit,undefined);
            assert.equal(original.with({transmit:1, meanFreePath:0.1}).surface.transmit,1);
            assert.equal(original.with({transmit:1, meanFreePath:0.1}).medium.absorb,undefined);
            const keys = ['diffuse','specular','emit','roughness','gloss','transmit','ior','absorb','glow','meanFreePath','scatter'];
            for(const key of keys){
                const value=['diffuse','specular','emit','absorb','glow'].includes(key)?[0.1,0.2,0.3]:key==='ior'?1.5:0.5;
                const edited=original.with({[key]:value});
                const type=keys.indexOf(key)<6?'surface':'medium';
                assert.deepEqual(edited[type][key==='glow'?'emit':key],value);
                make(edited);
            }
            console.log('11 field routing tests passed');
            const clear=glass({ior:1.63,tint:[1,0.82,0.75],depth:0.5});
            const milk=clear.with({meanFreePath:0.4});
            assert.equal(milk.medium.ior,1.63);
            assert.deepEqual(milk.medium.absorb,clear.medium.absorb);
            assert.equal(milk.medium.meanFreePath,0.4);
            const both=original.with({emit:[1,0,0],glow:[0,1,0]});
            assert.deepEqual(both.surface.emit,[1,0,0]); assert.deepEqual(both.medium.emit,[0,1,0]);
            assert.equal(both.surface.transmit,undefined);
            const bad=[
                [()=>original.with({shinyness:0.5}),/unknown/],
                [()=>original.with({roughness:[1,2,3]}),/number/],
                [()=>lapis().with({width:0.3}),/width/],
                [()=>gold.with({tint:[1,2,3]}),/between/],
                [()=>make(gradedIndex({ior:glsl`1.+length(q)`}).with({transmit:1, meanFreePath:0.1})),/graded index/],
                [()=>make(marble().where(mask,gradedIndex({ior:glsl`1.+length(q)`}))),/branch/],
                [()=>trace.halfSpace('desk',{normal:[0,1,0],material:original.with({transmit:1, meanFreePath:0.1})}),/surface finish/],
                [()=>surface('s',{front:original.with({transmit:1, meanFreePath:0.1}),back:original,shape:ball}),/no inside/],
                [()=>original.where(mask,'return defaultMaterial();').with({roughness: 0.01}),/hand-written/],
            ];
            for(const [fn,reason] of bad)assert.throws(fn,reason);
            console.log('Order, knobs, bump, absorption, zeroes, both emitters and',bad.length,'rejection cases OK');
        }
    }finally{await server.close()}
}
