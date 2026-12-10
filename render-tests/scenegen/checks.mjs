//-------------------------------------------------
// SCENEGEN CHECKS — the generator's edge cases, pinned
// (run: node scripts/gen.mjs --checks)
//
// The goldens pin what every committed scene emits; they cannot say anything
// about inputs no scene uses. These cases do: each builds a small description
// and either expects emit to REFUSE it (`throws`: the error message must match)
// or inspects the emitted chunk (`check`: returns null when right, else what is
// wrong). Every emitted chunk must also declare each const name once.
//
// Each case was a real bug — the comment says what used to happen.
//-------------------------------------------------

import {scene, object, group, sheet, lib, knob, glsl, clip, material, choose, variety, varieties,
        round, shell, displace, carve} from '../../js/scenegen/index.js';
import {matte, glass, fbm2Height} from '../../js/presets/index.js';

const clay = () => matte({diffuse: [0.7, 0.7, 0.7]});
const one  = (name, spec) => scene({objects: [object(name, {at: [0, 0, 0], material: clay(), ...spec})]});
const has  = (chunk, text) => chunk.includes(text) ? null : `missing: ${text}`;
const count = (chunk, text) => chunk.split(text).length - 1;

//a medium region: its interior index is a glsl`` field of the local point q
const graded = () => material({surf: {transmit: 1.0},
                               interior: {ior: glsl`1.0 + 0.4*exp(-dot(q, q))`}});

//two formulas from one catalogue file, both reaching the helper chebH
const bounded = (v) => ({shape: v});

export default [

    //---- the scale factor multiplies the whole distance ------------------
    //used to emit `d - A_ROUND * min(...)`: a local-unit distance rounded by a
    //world-unit radius, overestimating by up to 1/scale
    {name: 'scale + round', build: () => one('a', {
        scale: [0.5, 0.5, 0.5], shape: round(lib.box({halfSize: [1, 1, 1]}), {r: 0.2})}),
     check: (c) => has(c, 'return (d - A_ROUND) * min(A_SCALE.x, min(A_SCALE.y, A_SCALE.z));')},
    {name: 'scale + shell', build: () => one('a', {
        scale: [2, 1, 1], shape: shell(lib.sphere({radius: 1}), {thickness: 0.1})}),
     check: (c) => has(c, 'return (abs(d) - A_SHELL) * min(A_SCALE.x, min(A_SCALE.y, A_SCALE.z));')},

    //---- scale must be positive ------------------------------------------
    //a negative component turned the sdf inside out; zero divided by zero
    {name: 'negative scale', build: () => one('a', {scale: [-1, 1, 1], shape: lib.sphere({radius: 1})}),
     throws: /scale must be \[sx, sy, sz\] with every component > 0/},
    {name: 'zero scale', build: () => one('a', {scale: [1, 0, 1], shape: lib.sphere({radius: 1})}),
     throws: /scale must be \[sx, sy, sz\] with every component > 0/},

    //---- a negative displacement amp -------------------------------------
    //used to emit d/(1.0 + -0.3*...) — a divisor below 1 overestimates — and a
    //bound pushed INWARD while the bumps reach 0.15 outward
    {name: 'displace, negative amp', build: () => one('a', {
        shape: displace(lib.sphere({radius: 1}), {by: fbm2Height('bumpsN', 4), amp: -0.3})}),
     check: (c) => has(c, 'return d/(1.0 + 0.3*(2.01*4.0));') ?? has(c, '0.5*0.3')},
    {name: 'displace, knob amp that can go negative', build: () => one('a', {
        shape: displace(lib.sphere({radius: 1}),
                        {by: fbm2Height('bumpsK', 4), amp: knob('ampK', {min: -0.5, max: 0.5, value: 0.1})})}),
     check: (c) => has(c, 'abs(ampK)*(2.01*4.0)') ?? has(c, '0.5*abs(ampK)')},

    //---- a knob must fit the slot it fills -------------------------------
    //each of these compiled to a GLSL type error instead of a JS error
    {name: 'int knob as a float parameter (cast)', build: () => one('a', {
        shape: lib.sphere({radius: knob('ik', {type: 'int', min: 1, max: 3, value: 1})})}),
     check: (c) => has(c, 'sphereTrace(tv, A_P, float(ik))')},
    {name: 'float knob as a vec3 parameter', build: () => one('a', {
        shape: lib.box({halfSize: knob('fk', {value: 1})})}),
     throws: /the float knob 'fk' cannot fill a vec3 slot/},
    {name: 'float knob as a colour', build: () => scene({objects: [object('a', {
        at: [0, 0, 0], shape: lib.sphere({radius: 1}),
        material: matte({diffuse: knob('grey', {value: 0.5})})})]}),
     throws: /the float knob 'grey' cannot fill a vec3 slot/},
    {name: 'bool knob as a rotation angle', build: () => one('a', {
        rotate: {axis: [0, 1, 0], angle: knob('flip', {type: 'bool', value: false})},
        shape: lib.box({halfSize: [1, 1, 1]})}),
     throws: /the bool knob 'flip' cannot fill a float slot/},

    //---- curved-light media outside the plain object case ----------------
    //a group's region used to read REGION_P, which only exists as GROUP_P
    {name: 'medium in a group region', build: () => scene({objects: [group('g', {
        at: [0, 1, 0],
        sdf: glsl`core = length(q) - 0.5; rind = max(length(q) - 1.0, -core);`,
        regions: {core: {material: graded()}, rind: {material: clay()}}})]}),
     check: (c) => has(c, 'indexField_core(p - G_P)') ?? (c.includes('CORE_P') ? 'references CORE_P' : null)},
    //---- saved knob values ------------------------------------------------
    //settings.js holds values: {name: value} and nothing else; a knob's
    //declaration comes only from scene.js. It used to hold a `params` array
    //that repeated every declaration, and the copy was ignored on load.
    {name: 'a saved value overrides the declared one', build: () => {
        const amp = knob('amp', {label: 'Amp', min: 0, max: 2, value: 0.5});
        knob('tint', {type: 'color', value: [1, 0, 0]});
        return one('a', {shape: lib.sphere({radius: amp})});
     },
     settings: {values: {amp: 1.25}},
     check: (c, s, w) => {
        const amp = s.params.find(k => k.name === 'amp'), tint = s.params.find(k => k.name === 'tint');
        return amp.value !== 1.25 ? `amp is ${amp.value}, expected the saved 1.25`
             : amp.max !== 2 || amp.label !== 'Amp' ? 'the declaration did not come from scene.js'
             : JSON.stringify(tint.value) !== '[1,0,0]' ? 'an unsaved knob should start at its declared value'
             : w.length ? `unexpected warning: ${w[0]}` : null;
     }},
    {name: 'a saved value naming no knob, and one of the wrong shape', build: () => {
        const amp = knob('amp', {min: 0, max: 2, value: 0.5});
        return one('a', {shape: lib.sphere({radius: amp})});
     },
     settings: {values: {amp: [1, 2, 3], oldName: 0.7}},
     check: (c, s, w) => s.params[0].value !== 0.5 ? 'a wrong-shaped value should fall back to the declared one'
        : !w.some(m => m.includes("'oldName'")) ? 'no warning for the leftover value'
        : !w.some(m => m.includes("'amp'") && m.includes('wrong shape')) ? 'no warning for the wrong shape'
        : null},
    {name: 'the old params array', build: () => one('a', {shape: lib.sphere({radius: 1})}),
     settings: {params: [{name: 'amp', value: 1}]},
     throws: /that was the old form/},

    //---- a sheet face is a material like any other ------------------------
    //a face used to take a bundle or one glsl`` EXPRESSION, and refused choose()
    {name: 'sheet faces: a choice and a hand-written body', build: () => scene({objects: [sheet('film', {
        at: [0, 0, 0], shape: lib.sphere({radius: 1}),
        front: choose([glsl`q.y > 0.0`, matte({diffuse: [1, 0, 0]})], clay()),
        back:  glsl`
            Material m = defaultMaterial();
            m.surf.diffuse = vec3(0.5 + 0.5*sin(q.x));
            return m;
        `})]}),
     check: (c) => has(c, 'Material material_film(vec3 p, inout Vector n, bool front){\n    if(front){\n        vec3 q = p - FILM_P;\n        if(q.y > 0.0){')
        ?? has(c, '    }\n    vec3 q = p - FILM_P;\n    Material m = defaultMaterial();\n    m.surf.diffuse = vec3(0.5 + 0.5*sin(q.x));\n    return m;\n}')},
    {name: 'a sheet face with an interior', build: () => scene({objects: [sheet('film', {
        at: [0, 0, 0], shape: lib.sphere({radius: 1}),
        front: choose([glsl`q.y > 0.0`, glass({absorb: [0.1, 0.1, 0.1], ior: 1.5})], clay()), back: clay()})]}),
     throws: /a sheet face has no interior/},

    //---- a transformed group ----------------------------------------------
    //rotate/scale on a group mean what they mean on an object: one toLocal_,
    //read by the body and by every region's material; a scale multiplies each
    //region's distance back
    {name: 'a rotated, scaled group', build: () => scene({objects: [group('g', {
        at: [0, 1, 0], rotate: {axis: [0, 0, 1], angle: 30}, scale: [2, 2, 2],
        sdf: glsl`core = length(q) - 0.5; rind = max(length(q) - 1.0, -core);`,
        bound: glsl`length(q) - 2.0`,
        regions: {core: {material: graded()}, rind: {material: clay()}}})]}),
     check: (c) => has(c, 'return ((p - G_P) * rot) / G_SCALE;')
        ?? has(c, 'vec3  q = toLocal_g(p);')
        ?? has(c, 'core *= min(G_SCALE.x, min(G_SCALE.y, G_SCALE.z));')
        ?? has(c, 'rind *= min(G_SCALE.x, min(G_SCALE.y, G_SCALE.z));')
        ?? has(c, 'vec3 toLocal_g(vec3 p);')
        ?? has(c, 'return indexField_core(toLocal_g(p));')
        ?? (count(c, 'vec3 toLocal_g(vec3 p){') === 1 ? null : 'toLocal_g not defined exactly once')},
    //a rotated/scaled medium used to evaluate its field in the unrotated frame
    {name: 'rotated medium', build: () => scene({objects: [object('lens', {
        at: [0, 1, 0], rotate: {axis: [0, 0, 1], angle: 30}, shape: lib.box({halfSize: [1, 0.5, 0.5]}),
        material: graded()})]}),
     check: (c) => has(c, 'vec3 toLocal_lens(vec3 p);') ?? has(c, 'return indexField_lens(toLocal_lens(p));')},

    //---- transpiled variety functions are emitted once -------------------
    //chmutov and chmutovN both call chebH: it used to be defined twice
    {name: 'two catalogue formulas sharing a helper', build: () => scene({objects: [
        object('v1', {at: [-3, 0, 0], material: clay(), bound: glsl`length(q) - 2.0`,
                      ...bounded(variety(varieties.chmutov))}),
        object('v2', {at: [3, 0, 0], material: clay(), bound: glsl`length(q) - 2.0`,
                      ...bounded(variety(varieties.chmutovN, {view: 'affine'}))})]}),
     check: (c) => count(c, 'vec4 chebH(') === 1 ? null : `chebH twin defined ${count(c, 'vec4 chebH(')} times`},
    //one fns: source, two objects: its functions used to be emitted per object
    {name: 'one fns source, two objects', build: () => {
        const src = 'float blobF(float x, float y, float z){ return x*x + y*y + z*z - 1.0; }';
        return scene({objects: [
            object('b1', {at: [-3, 0, 0], material: clay(), bound: glsl`length(q) - 2.0`, shape: variety({fns: src})}),
            object('b2', {at: [3, 0, 0], material: clay(), bound: glsl`length(q) - 2.0`, shape: variety({fns: src})})]});
     },
     check: (c) => count(c, 'vec4 blobF(') === 1 ? null : `blobF twin defined ${count(c, 'vec4 blobF(')} times`},
    {name: 'two fns sources, one name, different bodies', build: () => scene({objects: [
        object('b1', {at: [-3, 0, 0], material: clay(), bound: glsl`length(q) - 2.0`,
                      shape: variety({fns: 'float blobG(float x, float y, float z){ return x*x + y*y + z*z - 1.0; }'})}),
        object('b2', {at: [3, 0, 0], material: clay(), bound: glsl`length(q) - 2.0`,
                      shape: variety({fns: 'float blobG(float x, float y, float z){ return x*x + y*y - z - 1.0; }'})})]}),
     throws: /variety function 'blobG' is defined by both .* with different bodies/},

    //---- no pow() of a negative base -------------------------------------
    //(r - 1)^5 is negative for r < 1; GLSL pow() of a negative base is NaN
    {name: 'odd power of a negative scalar', build: () => one('e', {bound: glsl`length(q) - 2.0`,
        shape: variety({eqn: 'x^2 + y^2 + z^2 - 1 + (r - 1)^5', params: {r: 0.5}})}),
     check: (c) => has(c, '(E_R - 1.0)*pow(abs(E_R - 1.0), 4.0)')},

    //---- a material body written by hand ---------------------------------
    //the generator cannot read it, so it must assume the interior might
    //scatter and compile the walk in. (It used to search the text for an mfp
    //assignment: this body sets one through a helper, which that search missed
    //— the walk was compiled OUT and the interior rendered as clear glass.)
    {name: 'hand-written body compiles the walk', build: () => scene({
        glsl: [glsl`Medium milky(){ Medium m = defaultMedium(); m.mfp = 0.1; return m; }`],
        objects: [object('w', {at: [0, 0, 0], shape: lib.sphere({radius: 1}),
            material: glsl`
                Material m = defaultMaterial();
                m.surf.transmit = 1.0;
                m.interior      = milky();
                return m;
            `})]}),
     check: (c, s) => has(c, 'bool insideOf(int id, vec3 p)')
                   ?? ((s.defines ?? []).includes('SCENE_SUBSURFACE') ? null : 'no SCENE_SUBSURFACE define')
                   //its interior is read off the body by the tracer: no second function
                   ?? (c.includes('medium_w') ? 'a separate medium function is still written' : null)},
    //the separate medium: body is gone; say where the interior goes now
    {name: 'a separate medium: body', build: () => scene({objects: [object('w', {
        at: [0, 0, 0], shape: lib.sphere({radius: 1}),
        material: glsl`return defaultMaterial();`, medium: glsl`return defaultMedium();`})]}),
     throws: /there is no separate medium: any more/},

    //---- a modifier's const beside a shape parameter's -------------------
    //carve's SEED and cubeGrid's seed both claimed CG_SEED: declared twice
    {name: 'carve over cubeGrid (const names)', build: () => one('cg', {
        shape: carve(lib.cubeGrid({spacing: 1, barHalf: 0.3, bevel: 0.05, height: 3, clumpFreq: 0.1,
                                   jitter: 0.5, contrast: 2, seed: 7, tiles: [3, 3]}), {seed: 2})}),
     check: (c) => has(c, 'CG_SEED2')},

    //---- choose(): a material picked by a condition ----------------------
    //emitted as a plain if-chain of bundle bodies, q supplied for the condition
    {name: 'choose between two surfaces', build: () => one('a', {shape: lib.sphere({radius: 1}),
        material: choose([glsl`q.y > 0.0`, matte({diffuse: [1, 0, 0]})], matte({diffuse: [0, 0, 1]}))}),
     check: (c) => has(c, 'vec3 q = p - A_P;') ?? has(c, 'if(q.y > 0.0){')
                ?? (count(c, 'Material m = defaultMaterial();') === 2 ? null : 'expected two bundle bodies')},
    //a branch with an interior: its Medium fields go in the branch, and the
    //tracer reads the interior off the chosen material
    {name: 'choose, a branch with an interior', build: () => one('a', {shape: lib.sphere({radius: 1}),
        material: choose([glsl`q.y > 0.0`, glass({absorb: [0, 0, 0], ior: 1.5})], matte({diffuse: [0, 0, 1]}))}),
     check: (c) => has(c, 'm.interior.ior')
                ?? (c.includes('medium_a') ? 'a separate medium function is still written' : null)},
    {name: 'choose, a curved-light branch', build: () => one('a', {shape: lib.sphere({radius: 1}),
        material: choose([glsl`q.y > 0.0`, graded()], matte({diffuse: [0, 0, 1]}))}),
     throws: /a curved-light medium cannot be one branch of a choice/},
    {name: 'choose, the fallback missing', build: () => one('a', {shape: lib.sphere({radius: 1}),
        material: choose([glsl`q.y > 0.0`, matte({diffuse: [1, 0, 0]})], [glsl`q.y < 0.0`, matte({diffuse: [0, 0, 1]})])}),
     throws: /the last argument is the fallback material, not a pair/},

    //---- the shape's own data in a bundle value --------------------------
    //only authored bodies used to get faceData; a bundle naming it emitted an
    //undeclared identifier
    {name: 'shape data in a bundle value', build: () => one('a', {shape: lib.room({halfSize: [1, 1, 1]}),
        material: matte({diffuse: glsl`faceData == ROOM_FLOOR ? vec3(1.0) : vec3(0.5)`})}),
     check: (c) => has(c, 'int faceData = roomFaceData(q, A_HALFSIZE);')},

    //---- a position driven by a knob --------------------------------------
    //a const may not read a uniform, so — like every knob-driven value — the
    //position gets no const row and is written inline at its use sites; a
    //plain numeric position stays a const
    {name: 'a knob in a position', build: () => one('a', {shape: lib.sphere({radius: 1}),
        at: [0, knob('lift', {min: 0, max: 1, value: 0.5}), 0]}),
     check: (c) => has(c, 'vec3(0.0, lift, 0.0)') ?? (c.includes('A_P') ? 'A_P should not be emitted' : null)},
    {name: 'an expression in a cutter position', build: () => one('a', {
        shape: clip(lib.sphere({radius: 1}), {to: lib.plane({normal: [0, 1, 0]}), at: [0, glsl`0.5*sin(1.0)`, 0]})}),
     check: (c) => has(c, 'p - A_P - vec3(0.0, 0.5*sin(1.0), 0.0)') ?? (c.includes('A_CLIP_P') ? 'A_CLIP_P should not be emitted' : null)
                ?? (/const vec3\s+A_P /.test(c) ? null : 'the object position should stay a const')},
    {name: 'a whole cutter position as one expression', build: () => one('a', {
        shape: clip(lib.sphere({radius: 1}), {to: lib.plane({normal: [0, 1, 0]}), at: glsl`vec3(0.0, sin(1.0), 0.0)`})}),
     check: (c) => has(c, 'p - A_P - (vec3(0.0, sin(1.0), 0.0))')},
];
