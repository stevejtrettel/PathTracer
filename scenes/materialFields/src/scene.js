//=====================================================================
// MATERIALFIELDS — the looks that vary over a surface, one sphere each.
//
// A reference page, not art: every preset in js/presets/materialFields.js on
// the same sphere under the same light, so they can be compared and tuned side
// by side. It is also their only test: nothing else in the gallery uses them,
// so this page is what proves each one still compiles and renders.
//
// Row 1  marble, wood, granite, lapis, agate          stone and wood
// Row 2  damascus, rust, patina, lava, smudged glass  metal, glowing, clear
// Row 3  dust, snow, lichen, planet                   on top of a base
//
// The knobs are the presets' own arguments, so the page is an instrument.
//=====================================================================

import {scene, object, lib, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, matte, gloss, gold, copper,
        marbleField, woodField, graniteField, lapisField, agateField,
        damascusField, rustField, patinaField, lavaField, smudgeField,
        dustField, snowCapField, lichenField, planetField} from '../../../js/presets/index.js';


const polish     = knob('polish',     {label: 'Marble Polish',  min: 0, max: 1, step: 0.01, value: 0.25});
const weathering = knob('weathering', {label: 'Rust / Patina',  min: 0, max: 1, step: 0.01, value: 0.5});
const heat       = knob('heat',       {label: 'Lava Heat',      min: 0, max: 8, step: 0.05, value: 3.0});
const settle     = knob('settle',     {label: 'Dust / Snow',    min: 0, max: 1, step: 0.01, value: 1.0});

const R = 1.2;   //every sphere's radius

const looks = [
    ['marble',   marbleField({polish})],
    ['wood',     woodField()],
    ['granite',  graniteField()],
    ['lapis',    lapisField()],
    ['agate',    agateField()],

    ['damascus', damascusField()],
    ['rust',     rustField({metal: gold({roughness: 0.04}), weathering})],
    ['patina',   patinaField({metal: copper({roughness: 0.04}), weathering})],
    ['lava',     lavaField({heat})],
    ['smudge',   smudgeField({ior: 1.5})],

    ['dust',     dustField({base: gloss({diffuse: [0.6, 0.1, 0.1], gloss: 0.3, roughness: 0.01}), amount: settle})],
    ['snow',     snowCapField({base: matte({diffuse: [0.15, 0.25, 0.5]}), amount: settle})],
    ['lichen',   lichenField({base: matte({diffuse: [0.4, 0.4, 0.42]})})],
    ['planet',   planetField({radius: R})],
];


export default scene({
    objects: [

        //five to a row, top row first
        ...looks.map(([name, material], i) => object(name, {
            at:    [-6.0 + 3.0*(i % 5), 7.2 - 3.0*Math.floor(i/5), 0.0],
            shape: lib.sphere({radius: R}),
            material,
        })),
    ],

    lights: [
        sphereLight({at: [-5.0, 11.0, 12.0], radius: 1.5, color: [1.0, 0.96, 0.9], power: 60}),
    ],

    environment: room({
        center: [0.0, 6.2, 0.0], half: [12.0, 6.5, 26.0],
        knobs: {roomLight: {value: 0.8}},
    }),
});
