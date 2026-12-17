// Scene construction, dependencies and the options passed to the renderer.
import './library.mjs';
import assert from 'node:assert/strict';
import {scene, solid, surface, group, emit, lib, trace, shapes, knob, glsl, field, material, absorbFor,
        variety, varieties, formulas, profile, lit} from '../../js/scenegen/index.js';
import {sphereLight, quadLight, windowRoom, studio, portraitStudio, rakingLight, room, matte, gloss, metal, metals, glass, subsurface, gradedIndex, fog} from '../../js/presets/index.js';
import {fbm2Height, recipe, patterns, walnut, maple, marble, slate, granite, lapis, agate} from '../../js/presets/index.js';
import * as finishes from '../../js/presets/procedural.js';
import {sceneKnobs, knobUniforms, knobUniformDecls} from '../../js/shaderData/knobs.js';
import {prepareKnobs} from '../../js/shaderData/engineKnobs.js';
import buildShaders, {skyUniforms} from '../../js/shaderData/buildShaders.js';

import prepareScene from '../../js/prepareScene.js';
import Camera, {orbitView} from '../../js/Camera.js';
import {settingsText} from '../../js/saveSettings.js';
import manifest from '../../glsl/library/library.glsl?raw';

// New files must be available to handwritten scenes as well as generated ones.
const files = import.meta.glob('../../glsl/library/**/*.glsl', {query: '?raw'});
const sharedFiles = Object.keys(files).filter(f => !f.includes('/varieties/') && !f.endsWith('/library.glsl'));
const includes = [...manifest.matchAll(/^#include \.\/(.*)$/gm)].map(m => '../../glsl/library/' + m[1]);
assert.deepEqual(includes.sort(), sharedFiles.sort());

// The trace library supplies its own normals, even for shapes with SDF names.
const tracedFiles = import.meta.glob('../../glsl/library/shapes/trace/**/*.glsl',
                                     {query: '?raw', import: 'default', eager: true});
for(const [file, source] of Object.entries(tracedFiles)){
    assert.doesNotMatch(source, /\b(?:\w+Distance|sdfOf|sdf_Scene|normalOf)\s*\(/, file);
}

const clay = matte({diffuse: [0.7, 0.7, 0.7]});
const sphere = lib.ball({radius: 1});
const ball = (name, options) => solid(name, {shape: sphere, material: clay, ...options});
const generate = (...objects) => emit(scene({objects}));
const controls = shape => generate(ball('a', {shape})).knobs;

// A view supplies the same orbit pivot to JS and handwritten scenes.
const pivot = [1, 2, 3];
const orbit = orbitView({target: pivot, distance: 8, azimuth: 30, elevation: 25});
const camera = new Camera(orbit);
const center = camera.position.clone().addScaledVector(camera.forward(), 8);
assert.ok(Math.hypot(center.x-1, center.y-2, center.z-3) < 1e-12);
assert.ok(Math.abs(camera.right().y) < 1e-12);
assert.deepEqual(orbitView({distance: 6}).position, [0,0,6]);
assert.throws(() => orbitView({distance: 0}), /distance/);
assert.throws(() => orbitView({distance: 2, elevation: 100}), /elevation/);
for(const source of [scene({objects: [ball('orb')]}), '// handwritten']){
    assert.deepEqual(prepareScene(source, {camera: orbit}).target, pivot);
    assert.deepEqual(prepareScene(source, {scene: {target: pivot}}).target, pivot);
}
const savedPose = settingsText({camera: orbit, scene: {target: [0,0,0]}});
assert.match(savedPose, /target: \[1, 2, 3\]/);
assert.equal(savedPose.match(/target:/g).length, 1);

// The sky is two linear colors, ready on the first frame.
const dark = skyUniforms();
assert.deepEqual(dark.skyTop, dark.skyBottom);
assert.ok(dark.skyTop.z > dark.skyTop.x);
const white = skyUniforms({type: 'solid', color: [1,1,1]});
assert.deepEqual(white.skyTop, white.skyBottom);
assert.equal(white.skyTop.x, 1);
const horizon = skyUniforms({type: 'gradient', top: [1,0.5,0], bottom: [0,0,1]});
assert.ok(Math.abs(horizon.skyTop.y - 0.21404114) < 1e-7);
assert.equal(horizon.skyBottom.z, 1);
assert.throws(() => skyUniforms('old-path'), /Scene sky/);
assert.throws(() => skyUniforms({type: 'image'}), /Scene sky/);
assert.throws(() => skyUniforms({type: 'gradient', top: [1,1,1]}), /RGB/);

// Reject invalid march constants before handing the program to WebGL.
const shaderFor = march => buildShaders({glsl: '', march}, camera, {}).tracer.shader;
for(const maxSteps of [0, 1.5, Infinity, 2**31]){
    assert.throws(() => shaderFor({maxSteps}), /maxSteps.*integer/);
}
for(const epsilon of [Infinity, 1e-80, 1e80, -1, '0.01']){
    assert.throws(() => shaderFor({epsilon}), /epsilon.*positive finite/);
}
assert.match(shaderFor({maxSteps: 4}), /const int\s+maxMarchSteps = 4;/);
assert.match(shaderFor({maxDist: 1e21}), /maxDist\s*= 1e\+21;/);

// Check mistakes at the point the author makes them.
assert.throws(() => solid('a', {material: clay}), /needs shape/);
assert.throws(() => solid('a', {shape: sphere}), /needs a material/);
assert.throws(() => surface('s', {shape: sphere, front: clay}), /needs back/);
assert.throws(() => ball('a', {rotat: 90}), /no key 'rotat'/);
assert.throws(() => material({surface: {difuse: [1, 0, 0]}}), /no key 'difuse'/);
assert.throws(() => lib.ball(), /missing parameter 'radius'/);
assert.equal(lit('float', 1.00000001), '1.0');
assert.equal(lit('float', -1.99999999), '-2.0');
assert.equal(lit('float', 1e-8), '1e-8');
assert.throws(() => lit('float', 1e80), /too large/);
assert.equal(lit('int', 1), '1');
assert.equal(lit('bool', false), 'false');
assert.equal(lit(null, true), 'true');
assert.throws(() => lit('float', true), /cannot write/);
assert.throws(() => lit('mat4', [[1,2,3,4]]), /four columns/);
// Only definitions count. Names and helper arguments must agree before GLSL compilation.
const orbSource = `
    // float fakeDistance(vec3 p, float r){ return r; }
    /* float orbBound(vec3 p, vec3 r){ return r.x; } */
    float orbDistance(vec3 p, float r);
    float orbDistance(vec3 p, float r){ return ballDistance(p, r); }
`;
assert.throws(() => shapes('float ballDistance(vec3 p, float radius){ return length(p)-radius; }'), /ballDistance already exists/);
assert.throws(() => shapes(orbSource + 'float orbBound(vec3 p, vec3 r){ return r.x; }'), /orbBound.*float r/);
assert.throws(() => shapes(orbSource + 'vec3 orbBound(vec3 p){ return p; }'), /orbBound must return float/);
assert.throws(() => shapes(orbSource + 'float orbTrace(vec3 p, vec3 centre){ return 0.; }'), /orbTrace.*shapes\/trace/);
assert.throws(() => shapes(orbSource + 'int orbFaceData(vec3 q, int r){ return r; }'), /orbFaceData.*float r/);
assert.throws(() => shapes('void pairDistance(vec3 p, out vec3 a){ a = p; }'), /trailing out float/);
assert.throws(() => shapes(orbSource + orbSource), /orbDistance.*twice/);
// The extra parameter belongs only to the longer shape name.
const family = shapes(orbSource + `
    float orbRingDistance(vec3 p, float width){ return length(p.xy) - width; }
    float orbRingWidthData(vec3 q, float width){ return width; }
`);
assert.deepEqual(family.orb({r: 1}).data, []);
const stripedRing = ball('ring', {shape: family.orbRing({width: 0.3}),
    material: matte({diffuse: glsl`vec3(widthData)`})});
assert.match(generate(stripedRing).glsl, /float widthData = orbRingWidthData\(q, 0.3\)/);
const localShapes = shapes(orbSource);
assert.deepEqual(Object.keys(localShapes), ['orb']);
const {orb} = localShapes;
assert.throws(() => orb({radius: 1}), /no parameter 'radius'/);
const smallOrb = orb({r: 0.4});
const custom = generate(ball('a', {shape: sphere.engrave(smallOrb)}),
                        ball('b', {shape: smallOrb.scale(2).union(sphere)})).glsl;
assert.equal(custom.match(/float orbDistance\([^)]*\)\s*\{/g).length, 1);
const otherOrb = shapes('float orbDistance(vec3 p){ return length(p); }').orb();
assert.throws(() => generate(ball('a', {shape: smallOrb.union(otherOrb)})), /orbDistance.*twice/);
assert.doesNotMatch(custom, /float ballDistance\(/);
assert.throws(() => generate(), /objects is a list/);

// Singular transforms and operations with no safe distance bound.
assert.throws(() => controls(sphere.rotate([0, 0, 0], 45)), /nonzero axis/);
assert.throws(() => sphere.scale(0), /greater than 0/);
assert.throws(() => sphere.scale(knob('size', {min: 0, value: 1})), /positive minimum/);
assert.throws(() => generate(ball('a', {scale: [-1, 1, 1]})), /greater than 0/);
assert.throws(() => sphere.repeat({spacing: 0, limit: [2,0,0]}), /spacing/);
assert.throws(() => sphere.repeat({spacing: 3, limit: [1.5,0,0]}), /limit/);
assert.throws(() => sphere.repeat({spacing: 3, limit: [-1,0,0]}), /limit/);
assert.throws(() => sphere.radial(knob('folds', {type: 'int', min: 2, max: 6, value: 0})), /radial/);
const disk = profile.circle({radius: 1});
const badBlend = knob('width', {min: -1, max: 1, value: 0.5});
for(const shape of [disk, sphere]){
    assert.throws(() => shape.shell(), /width/);
    assert.throws(() => shape.shell({inside: 0.1}), /inside/);
    for(const op of ['union', 'subtract', 'intersect']){
        assert.throws(() => shape[op](shape, {blend: -0.1}), /blend/);
        assert.throws(() => shape[op](shape, {blend: badBlend}), /blend/);
    }
}
assert.throws(() => sphere.carve({erosion:1.1}), /erosion/);
assert.throws(() => sphere.carve({erosion:knob('e', {min:-1, max:1, value:0.8})}), /erosion/);
assert.throws(() => sphere.carve({gain:-0.1}), /gain/);
assert.throws(() => sphere.carve({blend:-0.1}), /blend/);
assert.throws(() => sphere.carve({depth:-1}), /depth/);
assert.throws(() => sphere.carve({depth:knob('depth', {min:-1, max:1, value:0.1})}), /depth/);
assert.throws(() => sphere.carve({scale: 0}), /scale/);
assert.doesNotMatch(generate(ball('a')).glsl, /glsl\/library\/modifiers/);
assert.throws(() => sphere.hammer({scale:0}), /scale/);
assert.throws(() => sphere.hammer({depth:-1}), /depth/);
assert.throws(() => sphere.flute({spacing:knob('pitch', {min:0, max:1, value:0.1})}), /spacing/);
assert.throws(() => sphere.flute({direction:[0,0,0]}), /direction/);
assert.throws(() => sphere.flute({direction:[1,0]}), /direction/);
assert.throws(() => sphere.weather({direction:[0,0,0]}), /direction/);
assert.throws(() => sphere.weather({scale:0}), /scale/);
assert.throws(() => sphere.weather({depth:-0.2}), /depth/);
assert.throws(() => sphere.weather({layers:knob('beds', {min:0, max:1.1, value:0.5})}), /layers/);
const wearDepth = knob('wearDepth', {min:0, max:0.1, value:0.04});
const worn = generate(ball('a', {shape:sphere.weather({depth:wearDepth})}),
                      ball('b', {shape:sphere.weather({direction:[1,2,3]})}));
assert.match(worn.glsl, /opWeather\(/);
assert.doesNotMatch(worn.glsl, /float opWeather\(/);
assert.match(worn.glsl, /opWeather\([^;]*wearDepth/);
const worked = generate(ball('a', {shape:sphere.hammer().flute()}), ball('b', {shape:sphere.flute().hammer()})).glsl;
assert.match(worked, /opHammer\(/);
assert.doesNotMatch(worked, /float opHammer\(/);
assert.match(worked, /opFlute\(/);
assert.doesNotMatch(worked, /float opFlute\(/);
assert.doesNotMatch(worked, /opCarveFbm|opWeather/);
const lattice = generate(ball('a', {shape: sphere.carve().carve({depth:0.01})})).glsl;
assert.match(lattice, /opCarveFbm\(/);
assert.doesNotMatch(lattice, /float opCarveCell\(/);
assert.doesNotMatch(lattice, /opHammer|opFlute/);
const wobble = field(glsl`float wobble(vec3 q){ return sin(q.x); }`);
assert.throws(() => sphere.engrave(wobble), /gradBound/);
assert.throws(() => sphere.engrave(sphere, {width:-1}), /width/);
assert.throws(() => sphere.crack({through:true, depth:0.1}), /choose depth/);
assert.throws(() => sphere.crack({scale:0}), /scale/);
assert.throws(() => sphere.crack({through:1}), /true or false/);
assert.throws(() => sphere.crack({depth:knob('gouge', {min:-1, max:1, value:0.2})}), /depth/);
const crackSize = knob('crackSize', {min:0.1, max:1, value:0.3});
const split = generate(ball('a', {shape:sphere.crack({through:true, scale:crackSize})}));
assert.doesNotMatch(split.glsl, /opEngrave/);
assert.deepEqual(split.knobs.map(k => k.name), ['crackSize']);
const incised = generate(ball('a', {shape:sphere.crack().engrave(sphere.translate([1,0,0]))}),
                         ball('b', {shape:sphere.crack({through:true})})).glsl;
assert.match(incised, /opEngrave\(/);
assert.doesNotMatch(incised, /float opEngrave\(/);
assert.match(incised, /crackEdge\(/);
assert.doesNotMatch(incised, /float crackEdge\(/);
assert.doesNotMatch(worked, /opEngrave|crackEdge/);
assert.throws(() => sphere.displace(wobble, 0.2), /positive gradBound/);
assert.throws(() => sphere.modify(glsl`d = d - 0.1;`), /one expression/);

// Geometry requires conservative bounds. Shading can use any scalar pattern.
const frequency = knob('poreFrequency', {min:1, max:50, value:12});
const pits = fbm2Height('pits', frequency);
const quiet = sphere.engrave(fbm2Height('quietField', 0));
assert.match(generate(ball('quiet', {shape: quiet})).glsl, /max\(2\.33\*abs\(0\.0\), 1e-6\)/);
assert.throws(() => sphere.displace(field('float bad(vec3 q){return q.x;}', {gradBound:-1, range:[0,1]}), 1), /steep/);
assert.throws(() => sphere.displace(field('float badRange(vec3 q){return sin(q.x);}', {
    gradBound:1, range:[1,-1],
}), 1), /range/);
assert.equal(sphere.displace(wobble, 0), sphere);
assert.throws(() => sphere.displace(pits), /depth/);
for(const depth of [Infinity, NaN, knob('badDepth', {type:'bool',value:true})]){
    assert.throws(() => sphere.displace(pits, depth), /depth/);
    assert.throws(() => gloss({bump:{pattern:pits, depth}}), /depth|float/);
}
const adjustable = knob('adjustable', {min:-0.1, max:0.1, value:0});
const live = generate(ball('live', {shape:sphere.displace(pits, adjustable)}));
assert.deepEqual(live.knobs.map(k => k.name), ['poreFrequency','adjustable']);
assert.match(live.glsl, /abs\(ptKnob_adjustable\)/);
assert.match(live.glsl, /adjustable == 0\.0 \? d\w*\s+: [^;]*pits\(q\)/);
assert.match(live.glsl, /b_live > HIT_TOLERANCE/);

const h = glsl`${pits}(q)`;
const finish = gloss({
    diffuse: glsl`vec3(0.5 - ${h})`, roughness: glsl`0.3 + 0.2 * ${h}`,
    bump: {pattern: pits, depth: 0.002},
});
const textured = generate(ball('first', {material:finish}), ball('second', {material:finish}));
assert.deepEqual(textured.knobs.map(k => k.name), ['poreFrequency']);
assert.equal(textured.glsl.match(/float pits\(/g).length, 1);
assert.match(textured.glsl, /diffuse\s*= vec3\(0\.5 - pits\(q\)\)/);
assert.match(textured.glsl, /roughness\s*= 0\.3 \+ 0\.2 \* pits\(q\)/);
assert.match(textured.glsl, /abs\(sdf_first\(/);
assert.match(textured.glsl, /abs\(sdf_second\(/);
assert.throws(() => ball('bad', {bump:{pattern:wobble, depth:0.1}}), /bump/);
assert.throws(() => gloss({bump:{pattern:1, depth:0.1}}), /scalar field/);
const painted = gloss({bump:{pattern:wobble, depth:adjustable}});
const bumpSample = generate(ball('painted', {material:painted}));
assert.deepEqual(bumpSample.knobs.map(k => k.name), ['adjustable']);
assert.match(bumpSample.glsl, /bumpNormal_0_painted\(p, n, ptKnob_adjustable\)/);
assert.match(bumpSample.glsl, /float wobble\(/);
const flat = gloss({bump:{pattern:pits, depth:0}});
assert.deepEqual(generate(ball('plain', {material:flat})), generate(ball('plain', {material:gloss()})));

// A real engraving and an inlay can share the same field explicitly.
const band = field('float band(vec3 q){ return q.x; }', {gradBound: 1});
const inlay = clay.where(glsl`abs(${band}(q)) < 0.01`, metal({specular: metals.gold}));
const engraved = generate(ball('coin', {shape:sphere.engrave(band), material:inlay})).glsl;
assert.match(engraved, /opEngrave\(.*band\(q\)/);
assert.match(engraved, /abs\(band\(q\)\) < 0\.01/);

// Decorating a material leaves earlier versions reusable. The last
// decoration is checked first, even on a preset with its own inclusions.
const stripeMask = glsl`q.x > 0.0`;
const rimMask = glsl`q.y > 0.0`;
const silver = metal();
const gold = metal({specular: metals.gold});
const striped = clay.where(stripeMask, silver);
const decorated = striped.where(rimMask, gold);
assert.equal(clay.cases, undefined);
assert.deepEqual(striped.cases, [[stripeMask, silver]]);
assert.deepEqual(decorated.cases, [[rimMask, gold], [stripeMask, silver]]);
assert.equal(decorated.otherwise, clay);
const blue = lapis();
assert.deepEqual(blue.where(rimMask, gold).cases, [[rimMask, gold], ...blue.cases]);
assert.deepEqual(inlay, clay.where(glsl`abs(${band}(q)) < 0.01`, gold));
assert.throws(() => clay.where(0.7, gold), /boolean/);
assert.throws(() => clay.where(stripeMask), /second argument/);
assert.throws(() => clay.where(stripeMask, [1,0,0]), /second argument/);
assert.throws(() => surface('sheet', {shape:sphere, front:clay.where(rimMask, glass()), back:clay}),
              /no inside/);

// The RGB shorthand and the named channel produce identical shaders.
for(const [name, pattern] of Object.entries(patterns)){
    const cut = pattern();
    const tint = value => generate(ball('tinted', {material: glass({tint: value})})).glsl;
    const code = tint(cut.color);
    assert.equal(code, tint(cut));
    assert.ok(code.includes(name + 'Color('));
    assert.doesNotMatch(code, /Height\(|lapisPyrite\(/);
}

// A local recipe brings its shader once, even if only the bump survives.
{
    const source = `
        float tileHeight(vec3 q, float pitch){ return sin(pitch*q.x); }
        vec3 tileColor(vec3 q, float pitch){ return vec3(0.5 + 0.5*tileHeight(q, pitch)); }
    `;
    const tile = recipe(source, {pitch: 3, roughness: 0.2}, {height: 'tileHeight', variation: 0.1});
    const pitch = knob('tilePitch', {min:1, max:6, value:3});
    const relief = tile({pitch, bump:0.001}).with({diffuse:[1,1,1]});
    const raised = generate(ball('raised', {material:relief}));
    assert.deepEqual(raised.knobs, [pitch]);
    assert.match(raised.glsl, /float tileHeight\(vec3 q, float pitch\)/);
    assert.doesNotMatch(generate(ball('flat', {material:relief.with({bump:null})})).glsl, /tileHeight/);
    assert.equal(tile().surface.roughness, 0.2);
    assert.equal(tile({roughness:0}).surface.roughness, 0);
    assert.throws(() => recipe(source, {pitc: 1}), /pitc/);
    assert.throws(() => recipe(source, {}, {height:'tileColor'}), /must return float/);
    assert.throws(() => marble({tint:[0,1,0]}), /tint/);
    const a = tile.pattern({scale:2}), b = tile.pattern({scale:3});
    const pair = gloss({diffuse:a.color, roughness:b.roughness()});
    const code = generate(ball('tiles', {material:pair})).glsl;
    assert.match(code, /vec3 patternPoint = /);
    assert.match(code, /vec3 patternPoint2 = /);
    assert.equal(code.split('vec3 tileColor(').length - 1, 1);
    const named = pair.with({gloss:glsl`relief(q) + patternPoint(q)`});
    const collision = generate(ball('tiles', {material:named})).glsl;
    assert.match(collision, /float relief2 = /);
    assert.match(collision, /vec3 patternPoint3 = /);
}

// The complete finish stays aligned with the independently usable channels.
// On lapis, the metal keeps its own surface as the stone is textured.
for(const [name, pattern] of Object.entries(patterns)){
    const options = {point:glsl`q.zxy`, scale:1.7, offset:[1,2,3], pigment:[0.5,1,0.9]};
    const cut = pattern(options);
    const plain = finishes[name](options);
    const host = plain.otherwise ?? plain;
    assert.deepEqual(host.surface.diffuse, cut.color, name);
    assert.equal(host.bump, null);
    if(!cut.height) continue;
    const textured = finishes[name]({...options, textured:true, bump:0.002});
    const relief = finishes[name]({...options, bump:0.002});
    const flat = finishes[name]({...options, textured:true});
    assert.deepEqual((relief.otherwise ?? relief).surface, host.surface);
    assert.deepEqual(textured.with({bump:null}), flat);
    assert.deepEqual(finishes[name]({...options, textured:true, bump:0}), flat);
    const face = textured.otherwise ?? textured;
    assert.deepEqual(face.surface.diffuse, cut.texturedColor ?? cut.color, name);
    assert.deepEqual(face.surface.roughness, cut.roughness(host.surface.roughness), name);
    assert.deepEqual(face.bump, {pattern:cut.height, depth:0.002}, name);
    if(cut.pyrite){
        assert.deepEqual(textured.cases, [[cut.pyrite, metal({
            specular: metals.gold, roughness: host.surface.roughness,
        })]]);
    }
}

const customBump = {pattern: glsl`sin(q.x)`, depth:0.003};
assert.deepEqual(walnut({bump: customBump}), {...walnut(), bump: customBump});
assert.throws(() => patterns.agate({bump: 0.1}), /patterns.agate.*no key 'bump'/);
assert.throws(() => patterns.walnut({roughness: 0.4}), /no key 'roughness'/);
assert.throws(() => patterns.marble({scale: 0}), /positive/);

// Unused channels have no shader calls or controls, even on a branching preset.
const fleckSize = knob('fleckSize', {value: 0.8});
const veinWidth = knob('veinWidth', {value: 0.05});
const blueStone = patterns.lapis({flecks: fleckSize, calcite: veinWidth});
const hostOnly = generate(ball('host', {material: matte({diffuse: blueStone.color})}));
assert.deepEqual(hostOnly.knobs.map(k => k.name), ['veinWidth']);
const inlayOnly = generate(ball('inlay', {material: clay.where(blueStone.pyrite, metal())}));
assert.deepEqual(inlayOnly.knobs.map(k => k.name), ['fleckSize']);
assert.match(inlayOnly.glsl, /lapisPyrite\(/);
assert.doesNotMatch(inlayOnly.glsl, /lapisColor\(|lapisHeight\(/);

// Both shader calls use the same coordinates, ring spacing and figure.
for(const [species, wood] of [['maple',maple], ['walnut',walnut]]){
    const cut = wood({point:glsl`q.zyx`, offset:[1,2,3], scale:2, ringsPerUnit:9, figure:0.4, textured:true, bump:0.001});
    const code = generate(ball('turned', {material:cut})).glsl;
    const args = '((q.zyx - vec3(1.0, 2.0, 3.0)) / 2.0, 9.0, 0.4)';
    assert.ok(code.includes(species + 'Height' + args));
    assert.ok(code.includes(species + 'Color(patternPoint, 9.0, 0.4)'));
    assert.ok(code.includes('float relief = ' + species + 'Height(patternPoint, 9.0, 0.4)'));
    assert.equal(code.split(species + 'Height(').length - 1, 2); // bump helper and material
    assert.match(code, /roughness\s*= [^;]*smoothstep\(0.01, 0.21, relief\)/);
    const channels = patterns[species]({point:glsl`q.zyx`, offset:[1,2,3], scale:2, ringsPerUnit:9, figure:0.4});
    assert.deepEqual(channels.texturedColor, cut.surface.diffuse);
    assert.deepEqual(channels.roughness(), cut.surface.roughness);
    assert.deepEqual(channels.height, cut.bump.pattern);
    const polishOnly = gloss({roughness: channels.roughness(0.08)});
    assert.equal(polishOnly.bump, null);
    const reflected = generate(ball('flat', {material: polishOnly})).glsl;
    assert.ok(reflected.includes(species + 'Height(patternPoint, 9.0, 0.4)'));
    assert.ok(!reflected.includes(species + 'Color('));
    assert.doesNotMatch(generate(ball('plain', {material: wood()})).glsl, /Height\(/);
    assert.throws(() => wood({scale:0, bump:0.001}), /positive/);
}

assert.throws(() => marble({bump:0.001}), /bump/);
const stoneScale = knob('stoneScale', {min:0.5, max:4, value:2});
const density = knob('density', {type:'int', min:0, max:24, value:8});
for(const [name, preset, option] of [
    ['granite',granite,'grains'], ['slate',slate,'layers'],
    ['lapis',lapis,'calcite'], ['agate',agate,'bands'],
]){
    const options = {scale:stoneScale, offset:[1,2,3], [option]:density};
    const sample = preset({...options, textured:true, bump:0.002});
    const {glsl: shader, knobs} = generate(ball('stone', {material:sample}));
    const code = shader.replace(/\s+/g, ' ');
    assert.deepEqual(knobs.map(k => k.name), ['stoneScale','density']);
    const args = code.split(name+'Height(')[1].split(';')[0];
    assert.ok(args.includes('float(ptKnob_density)') && args.includes('stoneScale'));
    const shared = code.split('float relief = ' + name + 'Height(')[1].split(';')[0];
    assert.ok(shared.startsWith('patternPoint, '));
    assert.ok(code.includes(name+'Color('+shared));
    assert.match(code, /abs\(sdf_stone\(/);
    assert.match(code, /roughness\s*= [^;]*smoothstep\(0.01, 0.21, relief\)/);
    if(name === 'lapis') assert.match(code, /lapisPyrite\(.*stoneScale/);
    for(const plain of [preset(options), preset({...options, bump:0})]){
        assert.doesNotMatch(generate(ball('plain',{material:plain})).glsl, /Height\(/);
    }
}

// A region has one material and at most one enclosing solid.
const film = surface('film', {shape: sphere, front: clay, back: clay});
const cup = lib.filledPint({height: 2, base: 0.75, flare: 1.5, thickness: 0.01, level: 1});
const materials = {glass: clay, liquid: clay};
assert.throws(() => ball('a', {materials}), /either material.*or materials/);
assert.throws(() => ball('a', {shape: cup}), /needs materials/);
assert.throws(() => solid('cup', {shape: cup, materials: {glass: clay, drink: clay}}), /liquid.*drink/);
assert.throws(() => solid('cup', {shape: cup, materials: {...materials, foam: clay}}), /foam/);
assert.throws(() => solid('cup', {shape: cup, materials, nestedIn: 'shell'}), /nestedIn/);
assert.throws(() => surface('cup', {shape: cup, front: clay, back: clay}), /several regions/);
assert.throws(() => ball('a', {clip: cup}), /one region/);
assert.throws(() => ball('a', {nestedIn: 'a'}), /inside itself/);
assert.throws(() => generate(ball('a', {nestedIn: 'film'}), film), /no interior/);
const core = ball('core', {nestedIn: 'shell'});
assert.throws(() => generate(core), /no object/);
assert.throws(() => generate(ball('shell'), core), /comes after/);
generate(core, ball('shell'));

// Shared placement methods never modify their source. A repeated object
// gets a fresh ID. A repeated group gets a fresh scope for all its parts.
const turn = knob('turnAssembly', {min:-180, max:180, value:35});
const assemblyOffset = knob('shiftAssembly', {min:1, max:5, value:3});
const original = ball('bead');
const firstPlacement = generate(original).glsl;
const repeated = generate(original.rotateZ(turn), original.translate([assemblyOffset,0,0]), ball('bead_2'));
assert.match(repeated.glsl, /ID_BEAD_3 = 1/);
assert.deepEqual(repeated.knobs.map(k => k.name), ['turnAssembly', 'shiftAssembly']);
assert.equal(generate(original).glsl, firstPlacement);
const tray = group('tray', [
    solid('drink', {shape:cup, materials}),
    film.rotateX(90),
]).rotateY(turn);
const twoTrays = scene({objects:[tray, tray.translate([assemblyOffset,0,0])]});
const trays = emit(twoTrays);
assert.equal(trays.glsl, emit(twoTrays).glsl);
assert.match(trays.glsl, /ID_TRAY_DRINK_GLASS/);
assert.match(trays.glsl, /ID_TRAY_2_DRINK_LIQUID/);
assert.match(trays.glsl, /ID_TRAY_2_FILM/);
assert.match(trays.glsl, /const int N_OBJ = 6;/);
assert.deepEqual(trays.knobs.map(k => k.name), ['turnAssembly', 'shiftAssembly']);
const container = ball('shell');
generate(group('case', [group('inclusions', [core]), container]));
assert.throws(() => generate(core, container, container.translate([5,0,0])), /ambiguous/);
assert.throws(() => group('empty', []), /at least one/);
assert.throws(() => group('invalid', [sphere]), /objects is a list/);
assert.throws(() => group('invalid', [studio()]), /traced entries/);
assert.throws(() => group('invalid', [sphereLight({at:[1,0,0], radius:1})]), /traced entries/);
assert.throws(() => scene({objects:[original], lights:[tray]}), /takes traced entries/);
assert.throws(() => scene({objects:[original], environment:tray}), /takes traced entries/);
assert.throws(() => tray.scale([1,-1,1]), /greater than 0/);
assert.throws(() => film.rotate([0,0,0], 20), /nonzero axis/);
assert.throws(() => original.translate([1,2]), /at is/);
for(const [method, axis] of [['rotateX',[1,0,0]], ['rotateY',[0,1,0]], ['rotateZ',[0,0,1]]]){
    assert.equal(generate(tray[method](30)).glsl, generate(tray.rotate(axis, 30)).glsl);
    assert.equal(generate(ball('s', {shape:sphere[method](turn)})).glsl,
                 generate(ball('s', {shape:sphere.rotate(axis, turn)})).glsl);
}

// Names shared by different objects, uniforms and formulas.
assert.throws(() => generate(ball('a'), ball('a')), /name of 2 objects/);
assert.throws(() => generate(ball('a'), ball('A')), /differ only by case/);
assert.throws(() => generate(ball('none')), /ID_NONE/);
assert.throws(() => generate(solid('cup', {shape: cup, materials}), ball('cup_glass')), /cup_glass.*used by both/);
for(const name of ['scatter', 'sdf_a', 'flat', 'p', 'a', 'fov']){
    const radius = knob(name, {value: 1, max: 2});
    const result = generate(ball('a', {shape: lib.ball({radius})}));
    assert.ok(result.glsl.includes('ptKnob_' + name));
    assert.equal(result.knobs[0].name, name);
    const active = sceneKnobs(result.knobs, {[name]: 2});
    assert.equal(knobUniforms(active)['ptKnob_' + name], 2);
    assert.equal(knobUniformDecls(active), 'uniform float ptKnob_' + name + ';');
}
generate(ball('flat'));
assert.throws(() => controls(sphere.modify(glsl`d + ${wobble}(q)*${knob('wobble', {value: 1})}`)), /knob and a field/);
assert.throws(() => generate(ball('a', {material: glsl`vec3 q = p; return defaultMaterial();`})), /'q'.*already provided/);
const local = glsl`int faceData = 0; return defaultMaterial();`;
const marked = shapes(orbSource + 'int orbFaceData(vec3 q){ return 0; }');
assert.throws(() => generate(ball('a', {shape: marked.orb({r: 1}), material: local})), /faceData.*already provided/);
generate(ball('a', {material: local}));

const blob = body => formulas(`float blobG(float x, float y, float z){ return ${body}; }`).blobG();
const first = ball('a', {shape: blob('x*y')});
assert.throws(() => generate(first, ball('b', {shape: blob('x*z')})), /different GLSL functions.*blobG/);
const shared = generate(first, ball('b', {shape: blob('x*y')}));
assert.equal([...shared.glsl.matchAll(/\bvec4\s+blobG\s*\([^)]*\)\s*\{/g)].length, 1, 'share one formula definition');
assert.throws(() => varieties.kummer({params: {mu: 2}}), /no parameter 'mu'/);
assert.throws(() => controls(variety('x-r')), /needs a value for 'r'/);
assert.throws(() => controls(variety('x+y', {view: 'stereo'})), /needs a formula in x, y, z, w/);

// A shell after a cut encloses the whole cut solid. Only a shell on the
// equation itself can use its gradient to place the walls.
const sheet = varieties.gyroid();
const sourceOf = shape => generate(ball('a', {shape})).glsl;
assert.equal(sourceOf(sheet.shell(0.1)), sourceOf(sheet.shell({inward: 0.1, outward: 0.1})));
assert.match(sourceOf(sheet.shell(0.1).intersect(sphere)), /varietyShell\(/);
for(const changed of [sheet.intersect(sphere), sheet.round(0.2), sheet.scale([1,2,3]), sheet.invert()]){
    assert.doesNotMatch(sourceOf(changed.shell(0.1)), /varietyShell\(/);
}

// Subjects and traced entries have disjoint APIs, even for the same primitive.
assert.equal(sphere.trace, undefined);
assert.equal(sphere.normal, undefined);
assert.equal(sphere.light, undefined);
assert.equal(lib.quad, undefined);
assert.equal(lib.room, undefined);
assert.equal(lib.cove, undefined);
assert.equal(typeof trace.room, 'function');
assert.equal(typeof trace.cove, 'function');
assert.equal(trace.torus, undefined);
const backdrop = trace.halfSpace('paper', {normal: [0,1,0], material: clay});
assert.equal(backdrop.dist, undefined);
assert.equal(backdrop.scale, undefined);
assert.equal(backdrop.shape, undefined);
const lampRadius = knob('lampRadius', {value: 0.5});
const litBall = emit(scene({
    objects: [ball('orb')],
    lights: sphereLight({name: 'orb', radius: lampRadius, at: [0,3,0]}),
}));
assert.deepEqual(litBall.knobs.map(k => k.name), ['lampRadius']);
assert.match(litBall.glsl, /ballDistance\(q, 1\.0\)/);
assert.match(litBall.glsl, /ballTrace\(ray, ENV1_ORB_P, ptKnob_lampRadius\)/);
assert.match(litBall.glsl, /n = ballNormal\(p - ENV1_ORB_P\)/);
assert.match(litBall.glsl, /SphereLight\(ENV1_ORB_P, ptKnob_lampRadius\)/);
assert.doesNotMatch(litBall.glsl, /sdf_env1_orb|gSDF\[ID_ENV1_ORB\]/);
const withPaper = emit(scene({objects: [ball('a')], environment: backdrop})).glsl;
assert.match(withPaper, /#define SCENE_ENVIRONMENT/);
assert.match(withPaper, /const int N_OBJ = 1;/);
assert.match(withPaper, /n = halfSpaceNormal/);
assert.doesNotMatch(withPaper, /sdf_paper|gSDF\[ID_PAPER\]/);
assert.throws(() => scene({objects: [backdrop]}), /objects is a list/);
assert.throws(() => ball('b', {shape: backdrop}), /Use an SDF/);
assert.throws(() => emit(scene({objects: [ball('a', {nestedIn: 'paper'})], environment: backdrop})), /no object/);
assert.throws(() => trace.ball('bulb', {radius: 1, material: glass()}), /surface finish/);
assert.throws(() => trace.ball('bulb', {radius: 1, material: clay, scale: 2}), /no key 'scale'/);
assert.throws(() => trace.ball('bulb', {radius: 1, material: clay, shape: sphere}), /no key 'shape'/);
assert.throws(() => shapes('float paperTrace(Ray r, vec3 c){ return 1.; }'), /shapes\/trace/);
for(const entry of [ball('b'), ball('c', {shape: sphere.shell(0.1)}), solid('bottle', {shape: cup, materials})]){
    for(const role of ['lights', 'environment']){
        assert.throws(() => scene({objects: [ball('a')], [role]: entry}), /takes traced entries/);
        assert.throws(() => scene({objects: [ball('a')], environment: {...studio(), [role]: [entry]}}), /takes traced entries/);
    }
}

assert.throws(() => trace.quad('q', {u:[1,0,0], v:[2,0,0], material: clay}), /nonparallel/);
assert.throws(() => trace.quad('q', {u:[1,0,0], v:[0,0,0], material: clay}), /nonzero/);

// Each table counts only its own entries. The tracer combines them.
const lamps = [
    quadLight({name:'strip', at:[1,2,3], u:[0,1,0], v:[0,0,1]}),
    sphereLight({name:'key', at:[3,2,1], radius:1}),
    sphereLight({name:'rim', at:[3,2,-1], radius:2}),
];
const litScene = lights => emit(scene({objects:[ball('a')], lights})).glsl;
assert.doesNotMatch(litScene(lamps[0]), /numSphereLights|lightSphere/);
assert.doesNotMatch(litScene(lamps[1]), /numQuadLights|lightQuad/);
assert.match(litScene(lamps), /int numSphereLights\(\)\{ return 2; \}/);
assert.match(litScene(lamps), /int numQuadLights\(\)\{ return 1; \}/);
assert.doesNotMatch(litScene(lamps), /int numLights/);

// The renderer decides visibility at draw time. Lamps from both sources
// belong to the same list, separate from the backdrop and its material.
const lightVisibility = uiParams => knobUniforms(prepareKnobs([], {uiParams}).render).cameraVisibleLights;
assert.equal(lightVisibility({}), true);
assert.equal(lightVisibility({cameraVisibleLights: false}), false);
const staged = emit(scene({objects: [ball('a')], lights: lamps[1],
    environment: {environment: backdrop, lights: [lamps[0]]}})).glsl;
const lightTrace = staged.split('int trace_Lights(')[1].split('int trace_Environment(')[0];
assert.match(lightTrace, /quadTrace/);
assert.match(lightTrace, /ballTrace/);
assert.doesNotMatch(lightTrace, /ID_PAPER/);
assert.match(staged.split('int trace_Environment(')[1], /id = ID_PAPER/);

// A visible emitter becomes a sampling target only through the lights list.
const background = emit(scene({objects: [ball('a')], environment: lamps})).glsl;
assert.match(background, /ballTrace/);
assert.match(background, /quadTrace/);
assert.match(background, /surface\.emit/);
assert.doesNotMatch(background, /numSphereLights|numQuadLights/);
assert.throws(() => sphereLight({radius: 1, enabled: knob('brightness', {value: 1})}), /bool knob/);
const patterned = trace.ball('striped', {
    radius: 1,
    material: clay.where(glsl`q.x > 0.`, material({surface: {emit: [1,1,1]}})),
});
assert.match(litScene(patterned), /int numSphereLights\(\)\{ return 1; \}/);
assert.throws(() => trace.roomPanel('ceiling', {
    halfSize: [5,2,7], outward: [0,1,1], material: clay,
}), /unit coordinate axis/);

// The daylight preset uses two aimable windows. Its frame and walls use
// exact intersections and the sky needs no image.
const daylight = emit(scene({objects: [ball('subject')], ...windowRoom({table: clay, power: 4, fill: 0})}));
assert.equal(daylight.sky.type, 'gradient');
assert.equal(daylight.sky.src, undefined);
assert.match(daylight.glsl, /int numQuadLights\(\)\{ return 2; \}/);
assert.match(daylight.glsl, /const int N_OBJ = 1;/);
assert.doesNotMatch(daylight.glsl, /SCENE_EXACT/);
assert.deepEqual(daylight.knobs.map(k => [k.name,k.value]), [['daylight',4],['skyFill',0]]);
assert.throws(() => windowRoom(), /needs table/);
assert.throws(() => windowRoom({table: clay, size: 0}), /size must be positive/);
assert.throws(() => windowRoom({table: clay, fill: -1}), /power and fill/);

assert.throws(() => portraitStudio({size: 0}), /size must be positive/);
assert.throws(() => portraitStudio({floor: 'table'}), /floor must be a number/);

// The preset never supplies subjects. Adding lamps preserves the author's
// lamps and keeps their names out of the subject namespace.
for(const preset of [studio(), portraitStudio(), portraitStudio({floor: -2}),
                     rakingLight(), windowRoom({table: clay}),
                     room({center:[0,0,0], half:[5,5,5]})]){
    const objects = [ball('key'), ball('backdrop')];
    assert.equal(preset.objects, undefined);
    assert.deepEqual(emit(scene({objects, environment: preset})), emit(scene({objects, ...preset})));
    const combined = emit(scene({objects, environment: preset, lights: lamps[1]}));
    assert.match(combined.glsl, /const int N_OBJ = 2;/);
    assert.doesNotMatch(combined.glsl, /trace_Scene|SCENE_EXACT/);
    assert.match(combined.glsl, /ID_ENV1_KEY/);
}
const customSky = {type: 'solid', color: [0.5, 0.5, 0.5]};
const table = windowRoom({table: clay});
assert.equal(scene({objects: [ball('a')], environment: table, sky: customSky}).sky, customSky);
assert.throws(() => scene({objects: [ball('a')], environment: [table, table]}), /two environments/);
assert.throws(() => scene({objects: [ball('a')], environment: {...studio(), objects: []}}), /no key 'objects'/);
assert.throws(() => emit(scene({objects:[ball('a')], environment: ball('b', {rotate:{axis:[0,1,0],angle:15}})})), /takes traced entries/);

// Composing a finish preserves its fields. Tint and glow are explicit.
const polished = agate({bump: 0.002, roughness: 0.17});
for(const preset of [glass, subsurface]){
    const composed = polished.with({transmit: 0.7, ...preset().medium});
    assert.deepEqual(composed.surface, {...polished.surface, transmit: 0.7});
    assert.deepEqual(composed.bump, polished.bump);
    assert.equal(composed.medium.absorb, undefined);
    const glowing = composed.with({
        bump: null, roughness: 0, gloss: 0, tint: polished.surface.diffuse,
        depth: 0.7, glow: [1, 0.2, 0],
    });
    assert.equal(glowing.surface.roughness, 0);
    assert.equal(glowing.surface.gloss, 0);
    assert.equal(glowing.bump, null);
    assert.deepEqual(glowing.medium.emit, [1, 0.2, 0]);
    assert.deepEqual(glowing.medium.absorb, absorbFor(polished.surface.diffuse, 0.7));
    assert.throws(() => preset({finish: polished}), /finish/);
}
assert.ok(polished.bump);

// Short forms generate the same material as the explicit optical parameters.
const makeBall = material => generate(ball('a', {material}));
const plainBall = makeBall(clay).glsl;
assert.match(plainBall, /#define SCENE_MARCH\nfloat sdf_Scene/);
assert.match(plainBall, /abs\(sdf_a\(p\)\)/);
assert.doesNotMatch(plainBall, /SCENE_EXACT|trace_Scene|ballTrace|SCENE_ENVIRONMENT|SCENE_SPHERES/);
assert.match(daylight.glsl, /SCENE_MARCH/);
const marchOnly = generate(ball('a', {shape: sphere.shell(0.1)})).glsl;
assert.match(marchOnly, /#define SCENE_MARCH\nfloat sdf_Scene/);
assert.doesNotMatch(marchOnly, /SCENE_EXACT|trace_Scene/);
assert.doesNotMatch(makeBall(material({surface: {emit: [1,1,1]}})).glsl, /SCENE_SPHERES/);
assert.deepEqual(matte(), matte({diffuse:[0.5,0.5,0.5]}));
assert.deepEqual(gloss(), gloss({diffuse:[0.5,0.5,0.5], gloss:0.06, roughness:0.22}));
assert.deepEqual(metal(), metal({specular:metals.silver, roughness:0.12}));
assert.deepEqual(metal({specular:metals.gold}), metal({specular:metals.gold, roughness:0.12}));
assert.equal(glass().medium.ior, 1.5);
assert.throws(() => glass({ior: 0}), /positive/);
assert.throws(() => glass({transmit: 2}), /transmit/);
assert.throws(() => material({medium: {meanFreePath: -1}}), /nonnegative/);
assert.throws(() => subsurface({scatter: -0.1}), /scatter/);
assert.throws(() => walnut().with({roughness: adjustable}), /roughness/);
assert.throws(() => walnut({textured: 1}), /boolean/);
assert.throws(() => marble({textured: true}), /height/);
assert.throws(() => walnut({textured: true, roughness: -1}), /roughness/);
assert.throws(() => walnut(null), /options object/);
assert.ok(!makeBall(glass()).glsl.includes('#define SCENE_SUBSURFACE'));
assert.ok(makeBall(subsurface()).glsl.includes('#define SCENE_SUBSURFACE'));
const color = knob('glassTint', {type:'color', value:[0.25,0.5,1]});
const depth = knob('glassDepth', {min:0.1, max:3, value:2});
for(const finish of [glass, subsurface]){
    assert.deepEqual(makeBall(finish({tint:color, depth})), makeBall(finish({absorb:absorbFor(color,depth)})));
    assert.deepEqual(makeBall(finish({tint:color})), makeBall(finish({absorb:absorbFor(color,1)})));
    assert.throws(() => finish({tint:color, absorb:[0,0,0]}), /tint or absorb/);
    assert.throws(() => finish({depth:2}), /depth needs a tint/);
    assert.throws(() => finish({tint:[1,2,3]}), /between 0 and 1/);
    assert.throws(() => finish({tint:color, depth:0}), /depth must be positive/);
    assert.throws(() => finish({tint:color, depth:knob('badDepth', {min:0, value:1})}), /depth must be positive/);
}

// Construction and editing use the same keys. A knob left on
// an earlier version must disappear when its property is replaced.
{
    const stone = marble({width: 0.05});
    const before = JSON.stringify(stone);
    const rgb = [0.3, 0.5, 0.7];
    const surface = {diffuse: rgb, specular: rgb, emit: rgb, roughness: 0, gloss: 0.3, transmit: 1};
    const medium = {absorb: rgb, ior: 1.45, meanFreePath: 0.2, scatter: 0};
    const patch = {...surface, ...medium, glow: [1, 0, 0]};
    const flat = material({...patch, bump: customBump, name: 'test'});
    const nested = material({surface, medium: {...medium, emit: patch.glow}, bump: customBump, name: 'test'});
    assert.deepEqual(flat, nested);
    assert.deepEqual(makeBall(flat), makeBall(nested));
    assert.deepEqual(material(patch), material().with(patch));
    assert.deepEqual(material({tint: color, depth}), material().with({tint: color, depth}));
    assert.throws(() => material({medium: {ior: color}}), /float/);
    assert.throws(() => material({surface: {diffuse: 1}}), /3 numbers/);
    assert.deepEqual(material({emit: rgb}).medium, {});
    assert.deepEqual(material({glow: rgb}).surface, {});
    assert.throws(() => material({roughnes: 0.1}), /roughnes/);
    assert.throws(() => material({roughnes: undefined}), /roughnes/);
    assert.throws(() => material({roughness: 0.1, surface: {}}), /roughness/);
    assert.throws(() => material({tint: rgb, absorb: rgb}), /tint or absorb/);
    assert.throws(() => material({depth: 0.2}), /depth needs/);
    assert.throws(() => material({ior: color}), /float/);
    assert.throws(() => material({diffuse: 0.2}), /3 numbers/);
    assert.throws(() => material(null), /options object/);
    let chained = stone;
    for(const [key, value] of Object.entries(patch)) chained = chained.with({[key]: value});
    assert.deepEqual(chained, stone.with(patch));
    assert.deepEqual(chained.surface, surface);
    assert.deepEqual(chained.medium, {...medium, emit: patch.glow});
    assert.equal(JSON.stringify(stone), before);
    assert.deepEqual(Object.keys(chained), Object.keys(stone));
    assert.deepEqual(material({...chained}), chained);
    assert.deepEqual(makeBall(stone.with({roughness: veinWidth})).knobs, [veinWidth]);
    assert.deepEqual(makeBall(stone.with({roughness: veinWidth}).with({roughness: 0})).knobs, []);
    assert.equal(stone.with({meanFreePath: 0.1}).surface.transmit, undefined);
    assert.throws(() => stone.with({width: 0.15}), /unknown material property/);
    assert.throws(() => stone.with(null), /options object/);
    assert.throws(() => stone.with({gloss: undefined}), /missing value/);
    assert.throws(() => stone.with({roughness: color}), /float/);
    assert.throws(() => stone.with({diffuse: 1}), /3 numbers/);
    assert.throws(() => stone.with({depth: 2}), /tint/);
    assert.throws(() => stone.with({tint: rgb, depth: 0}), /positive/);
    assert.throws(() => stone.with({tint: [2, 0, 0]}), /between 0 and 1/);
    assert.throws(() => stone.with({bump: {depth: 0.2}}), /pattern/);
}

// Zero is an explicit value. Changing transmission never rewrites the interior.
{
    const base = gloss({bump: {pattern: wobble, depth: adjustable}, emit: [1, 0, 0]});
    const crystal = base.with({transmit: 1, ior: 1.61, tint: color, depth, glow: [0, 1, 0]});
    const milk = crystal.with({transmit: 0.6, meanFreePath: 0.03, scatter: 0});
    assert.deepEqual(milk.medium, {...crystal.medium, meanFreePath: 0.03, scatter: 0});
    assert.deepEqual(milk.with({transmit: 0}).medium, milk.medium);
    assert.equal(milk.with({transmit: 0}).surface.transmit, 0);
    assert.equal(milk.with({transmit: 0}).medium, milk.medium);
    assert.equal(milk.with({ior: 1.5}).surface, milk.surface);
    assert.throws(() => { milk.surface.transmit = 0; }, TypeError);
    assert.equal(base.with({bump: null}).bump, null);
    assert.equal(base.with({bump: 0}).bump, null);
    assert.deepEqual(base.bump, {pattern: wobble, depth: adjustable});
    assert.deepEqual(material({surface: base.surface, bump: base.bump}).bump, base.bump);
    assert.match(makeBall(milk).glsl, /#define SCENE_SUBSURFACE/);
    assert.doesNotMatch(makeBall(milk.with({meanFreePath: 0})).glsl, /#define SCENE_SUBSURFACE/);
    assert.deepEqual(makeBall(crystal).knobs.map(k => k.name), [adjustable.name, color.name, depth.name]);
    assert.deepEqual(glass().with({tint: color}), glass({tint: color}));
    assert.throws(() => trace.ball('lamp', {radius: 1, material: milk}), /surface finish/);
    assert.throws(() => ball('bad', {material: milk.with({ior: glsl`1.5 - q.x`})}), /graded index/);
}

// Order matters. A later edit affects the whole selected material.
{
    const gilded = clay.with({transmit: 1, meanFreePath: 0.1}).where(rimMask, gold);
    assert.deepEqual(gilded.cases[0][1], gold);
    const nested = decorated.where(stripeMask, gilded);
    const soft = nested.with({roughness: 0.8});
    assert.equal(soft.otherwise.surface.roughness, 0.8);
    assert.equal(soft.cases[0][1].cases[0][1].surface.roughness, 0.8);
    assert.equal(soft.cases[0][1].otherwise.surface.roughness, 0.8);
    assert.deepEqual(soft.cases.map(([mask]) => mask), nested.cases.map(([mask]) => mask));
    const scattering = {transmit: 1, ior: 1.4, meanFreePath: 0.1};
    assert.equal(lapis().with(scattering).cases[0][1].surface.gloss, 1);
    assert.throws(() => clay.where(stripeMask, 'return defaultMaterial();').with({gloss: 0}), /GLSL/);
    for(const key of Object.keys(patterns)){
        const finish = finishes[key]();
        makeBall(finish.with(scattering));
        makeBall(finish.with({transmit: 1, ior: 1.5}));
    }
}

// The tracer needs different code for straight rays, curved rays and scattering.
const ior = glsl`1.5 - 0.1*dot(q, q)`;
const clear = glass({ior: knob('lensIndex', {min: 1, max: 2, value: 1.5}), absorb: [0, 0, 0]});
assert.throws(() => glass({ior, absorb: [0, 0, 0]}), /gradedIndex/);
assert.throws(() => gradedIndex({ior: 1.5}), /glass/);
assert.throws(() => surface('s', {shape: sphere, front: clay, back: clear}), /no inside/);
assert.ok(!generate(ball('a', {material: clear})).glsl.includes('#define SCENE_HAS_MEDIA'));
const lens = meanFreePath => ball('lens', {material: material({medium: {ior, meanFreePath}})});
assert.throws(() => lens(0.1), /scattering.*graded index/);
assert.throws(() => lens(knob('flight', {value: 0})), /scattering.*graded index/);
const branch = clay.where(glsl`q.x > 0.0`, gradedIndex({ior}));
assert.throws(() => ball('a', {material: branch.where(glsl`q.y > 0.0`, clay)}), /branch cannot have an index/);
const curved = generate(lens(0));
assert.ok(curved.glsl.includes('#define SCENE_HAS_MEDIA'));
assert.ok(!curved.glsl.includes('#define SCENE_SUBSURFACE'));
assert.ok(!('defines' in curved));
assert.equal(prepareScene(curved.glsl, {scene: {knobs: curved.knobs}}).glsl, curved.glsl);
const legacy = prepareScene('// older export', {scene: {defines: ['SCENE_HAS_MEDIA']}});
for(const flag of ['SCENE_MARCH', 'SCENE_EXACT', 'SCENE_LIGHTS', 'SCENE_HAS_MEDIA']){
    assert.ok(legacy.glsl.includes('#define ' + flag));
}
const cloud = ball('cloud', {at: [4, 0, 0], material: material({medium: {meanFreePath: 0.1}})});
const mixed = generate(lens(0), cloud);
assert.ok(mixed.glsl.includes('#define SCENE_HAS_MEDIA') && mixed.glsl.includes('#define SCENE_SUBSURFACE'));
assert.ok(emit(scene({objects: [cloud], ambient: fog({meanFreePath: 12})})).glsl.includes('#define SCENE_AMBIENT_MEDIUM'));

// Controls belong to the scenes that use them, even after a failed construction.
assert.throws(() => knob('tint', {type: 'color', value: [0, 1]}), /array of 3 numbers/);
assert.throws(() => knob('copies', {type: 'int', value: 1.2}), /whole number/);
assert.throws(() => knob('enabled', {type: 'bool', value: 'false'}), /true or false/);
assert.throws(() => knob('size', {value: Infinity}), /finite number/);
const radius = value => knob('radius', {value});
assert.throws(() => controls(lib.box({halfSize: radius(1)})), /float knob.*vec3/);
assert.throws(() => lib.ball({radius: radius(0.2)}).scale(0), /greater than 0/);
const small = lib.ball({radius: radius(0.7)});
assert.equal(controls(small)[0].value, 0.7);
assert.equal(controls(small.union(lib.ball({radius: radius(0.7)}))).length, 1);
assert.throws(() => controls(small.union(lib.ball({radius: radius(0.9)}))), /radius.*declared twice/);
assert.deepEqual(controls(sphere), []);

const a = knob('coefficient', {value: 0.25});
const offset = knob('offset', {value: 0.1});
const level = variety('x+y+z-a', {params: {a}}).modify(glsl`d + ${offset}`);
const names = shape => controls(shape).map(k => k.name);
assert.deepEqual(names(level), ['coefficient', 'offset']);
const copies = knob('copies', {type: 'int', min: 2, max: 10, value: 3});
assert.deepEqual(controls(small.radial(copies)).map(k => k.step), [0.01, 1]);
assert.deepEqual(names(level), ['coefficient', 'offset']);

const strength = knob('strength', {value: 0.4});
const wave = field(glsl`float wave(vec3 q){ return ${strength}*sin(q.x); }`);
const height = field(glsl`float height(vec3 q){ return ${wave}(q) + q.y; }`);
const cutoff = knob('cutoff', {value: 0.5});
const paint = clay.where(glsl`${height}(q) > ${cutoff}`, clay);
assert.deepEqual(generate(ball('a', {material: paint})).knobs.map(k => k.name), ['strength', 'cutoff']);

// Stale settings should warn and leave the declared default intact.
const declared = controls(small);
const warnings = [];
const warn = console.warn;
try{
    console.warn = message => warnings.push(message);
    assert.equal(sceneKnobs(declared, {radius: 0.9})[0].value, 0.9);
    assert.equal(warnings.length, 0);
    assert.equal(sceneKnobs([depth], {glassDepth: 0})[0].value, 2);
    assert.equal(sceneKnobs([density], {density: 2.5})[0].value, 8);
    assert.equal(sceneKnobs([depth], {glassDepth: Infinity})[0].value, 2);
    assert.equal(sceneKnobs(declared, {radius: [1, 2, 3], oldName: 1})[0].value, 0.7);
    assert.ok(warnings.some(m => m.includes('oldName')));
    assert.ok(warnings.some(m => m.includes('radius')));
}finally{
    console.warn = warn;
}
