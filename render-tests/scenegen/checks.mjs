// Scene construction, dependencies and the options passed to the renderer.
import './library.mjs';
import assert from 'node:assert/strict';
import {scene, solid, surface, emit, lib, shapes, knob, glsl, field, material, absorbFor, choose,
        variety, varieties, formulas} from '../../js/scenegen/index.js';
import {sphereLight, quadLight, matte, gloss, metal, metals, glass, subsurface, gradedIndex, fog} from '../../js/presets/index.js';
import {sceneKnobs} from '../../js/shaderData/knobs.js';

import prepareScene from '../../js/prepareScene.js';
import manifest from '../../glsl/library/library.glsl?raw';

// New files must be available to handwritten scenes as well as generated ones.
const files = import.meta.glob('../../glsl/library/**/*.glsl', {query: '?raw'});
const sharedFiles = Object.keys(files).filter(f => !f.includes('/varieties/') && !f.endsWith('/library.glsl'));
const includes = [...manifest.matchAll(/^#include \.\/(.*)$/gm)].map(m => '../../glsl/library/' + m[1]);
assert.deepEqual(includes.sort(), sharedFiles.sort());

const clay = matte({diffuse: [0.7, 0.7, 0.7]});
const sphere = lib.ball({radius: 1});
const ball = (name, options) => solid(name, {shape: sphere, material: clay, ...options});
const generate = (...objects) => emit(scene({objects}));
const controls = shape => generate(ball('a', {shape})).knobs;

// Check mistakes at the point the author makes them.
assert.throws(() => solid('a', {material: clay}), /needs shape/);
assert.throws(() => solid('a', {shape: sphere}), /needs a material/);
assert.throws(() => surface('s', {shape: sphere, front: clay}), /needs back/);
assert.throws(() => ball('a', {rotat: 90}), /no key 'rotat'/);
assert.throws(() => material({surface: {difuse: [1, 0, 0]}}), /no key 'difuse'/);
assert.throws(() => lib.ball(), /missing parameter 'radius'/);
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
assert.throws(() => shapes(orbSource + 'float orbTrace(vec3 p, vec3 centre){ return 0.; }'), /orbTrace.*Ray/);
assert.throws(() => shapes(orbSource + 'int orbFaceData(vec3 q, int r){ return r; }'), /orbFaceData.*float r/);
assert.throws(() => shapes('void pairDistance(vec3 p, out vec3 a){ a = p; }'), /trailing out float/);
assert.throws(() => shapes(orbSource + orbSource), /orbDistance.*twice/);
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
assert.throws(() => sphere.displace(wobble, 0.2), /how steep and how tall/);
assert.throws(() => sphere.modify(glsl`d = d - 0.1;`), /one expression/);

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

// Names shared by different objects, uniforms and formulas.
assert.throws(() => generate(ball('a'), ball('a')), /name of 2 objects/);
assert.throws(() => generate(ball('a'), ball('A')), /differ only by case/);
assert.throws(() => generate(ball('none')), /ID_NONE/);
assert.throws(() => generate(solid('cup', {shape: cup, materials}), ball('cup_glass')), /cup_glass.*used by both/);
assert.throws(() => controls(lib.ball({radius: knob('sdf_a', {value: 1})})), /already defined/);
assert.throws(() => controls(sphere.modify(glsl`d + ${wobble}(q)*${knob('wobble', {value: 1})}`)), /knob and a field/);
assert.throws(() => generate(ball('a', {material: glsl`vec3 q = p; return defaultMaterial();`})), /'q'.*already provided/);
const local = glsl`int faceData = 0; return defaultMaterial();`;
assert.throws(() => generate(ball('a', {shape: lib.room({halfSize: [1, 1, 1]}), material: local})), /faceData.*already provided/);
generate(ball('a', {material: local}));

const blob = body => formulas(`float blobG(float x, float y, float z){ return ${body}; }`).blobG();
const first = ball('a', {shape: blob('x*y')});
assert.throws(() => generate(first, ball('b', {shape: blob('x*z')})), /different GLSL functions.*blobG/);
const shared = generate(first, ball('b', {shape: blob('x*y')}));
assert.equal([...shared.glsl.matchAll(/\bvec4\s+blobG\s*\([^)]*\)\s*\{/g)].length, 1, 'share one formula definition');
assert.throws(() => varieties.kummer({params: {mu: 2}}), /no parameter 'mu'/);
assert.throws(() => controls(variety('x-r')), /needs a value for 'r'/);
assert.throws(() => controls(variety('x+y', {view: 'stereo'})), /needs a formula in x, y, z, w/);

// A backdrop can be defined entirely by a ray intersection and a normal.
const planeSource = `
float paperTrace(Ray ray, vec3 centre, vec3 axis){ return halfSpaceTrace(ray, centre, axis); }
vec3 paperNormal(vec3 p, vec3 axis){ return axis; }`;
const paper = shapes(planeSource).paper({axis: [0,1,0]});
const backdrop = ball('paper', {shape: paper});
const withPaper = emit(scene({objects: [ball('a')], environment: backdrop})).glsl;
assert.match(withPaper, /#define SCENE_ENVIRONMENT/);
assert.match(withPaper, /const int N_OBJ = 1;/);
assert.match(withPaper, /n = paperNormal/);
assert.doesNotMatch(withPaper, /sdf_paper|gSDF\[ID_PAPER\]/);
assert.throws(() => generate(backdrop), /trace-only/);
assert.throws(() => paper.scale(2), /no distance field/);
assert.throws(() => shapes(planeSource.replace('vec3 paperNormal', 'float paperNormal')), /must return vec3/);
assert.throws(() => shapes(planeSource.split('vec3 paperNormal')[0]), /needs paperNormal/);
const glassEnv = emit(scene({objects: [ball('a')], environment: ball('b', {material: glass()})})).glsl;
assert.match(glassEnv, /gSDF\[ID_B\]/);
assert.doesNotMatch(glassEnv, /SCENE_ENVIRONMENT/);

assert.throws(() => lib.quad({u:[1,0,0], v:[2,0,0]}), /nonparallel/);
assert.throws(() => lib.quad({u:[1,0,0], v:[0,0,0]}), /nonzero/);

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

// Short forms generate the same material as the explicit optical parameters.
const makeBall = material => generate(ball('a', {material}));
const exactOnly = makeBall(clay).glsl;
assert.match(exactOnly, /#define SCENE_EXACT\nfloat trace_Scene/);
assert.doesNotMatch(exactOnly, /SCENE_MARCH|sdf_Scene|SCENE_LIGHTS|SCENE_SPHERES|SCENE_QUADS|numLights|lightSphere/);
const marchOnly = generate(ball('a', {shape: sphere.shell(0.1)})).glsl;
assert.match(marchOnly, /#define SCENE_MARCH\nfloat sdf_Scene/);
assert.doesNotMatch(marchOnly, /SCENE_EXACT|trace_Scene/);
assert.match(makeBall(material({surface: {emit: [1,1,1]}})).glsl, /#define SCENE_SPHERES\nint numSphereLights/);
assert.deepEqual(matte(), matte({diffuse:[0.5,0.5,0.5]}));
assert.deepEqual(gloss(), gloss({diffuse:[0.5,0.5,0.5], gloss:0.06, roughness:0.22}));
assert.deepEqual(metal(), metal({specular:metals.silver, roughness:0.12}));
assert.deepEqual(metal({specular:metals.gold}), metal({specular:metals.gold, roughness:0.12}));
assert.equal(glass().medium.ior, 1.5);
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

// The tracer needs different code for straight rays, curved rays and scattering.
const ior = glsl`1.5 - 0.1*dot(q, q)`;
const clear = glass({ior: knob('lensIndex', {value: 1.5}), absorb: [0, 0, 0]});
assert.throws(() => glass({ior, absorb: [0, 0, 0]}), /gradedIndex/);
assert.throws(() => gradedIndex({ior: 1.5}), /glass/);
assert.throws(() => surface('s', {shape: sphere, front: clay, back: clear}), /no inside/);
assert.ok(!generate(ball('a', {material: clear})).glsl.includes('#define SCENE_HAS_MEDIA'));
const lens = meanFreePath => ball('lens', {material: material({medium: {ior, meanFreePath}})});
assert.throws(() => lens(0.1), /scattering.*graded index/);
assert.throws(() => lens(knob('flight', {value: 0})), /scattering.*graded index/);
const branch = choose([glsl`q.x > 0.0`, gradedIndex({ior})], clay);
assert.throws(() => ball('a', {material: choose([glsl`q.y > 0.0`, clay], branch)}), /branch cannot have an index/);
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
const paint = choose([glsl`${height}(q) > ${cutoff}`, clay], clay);
assert.deepEqual(generate(ball('a', {material: paint})).knobs.map(k => k.name), ['strength', 'cutoff']);

// Stale settings should warn and leave the declared default intact.
const declared = controls(small);
const warnings = [];
const warn = console.warn;
try{
    console.warn = message => warnings.push(message);
    assert.equal(sceneKnobs(declared, {radius: 0.9})[0].value, 0.9);
    assert.equal(warnings.length, 0);
    assert.equal(sceneKnobs(declared, {radius: [1, 2, 3], oldName: 1})[0].value, 0.7);
    assert.ok(warnings.some(m => m.includes('oldName')));
    assert.ok(warnings.some(m => m.includes('radius')));
}finally{
    console.warn = warn;
}
