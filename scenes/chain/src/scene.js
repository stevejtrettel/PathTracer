//=====================================================================
// CHAIN — shapes built in steps, one object per chain.
//
// Everything done to a shape is a method on it, and each returns a new
// shape, so they chain. The order written is the order things happen:
//
//   mesa    sphere .carve .clip          an eroded boulder with a flat top
//   beads   sphere .repeat .clip         a lattice trimmed to a disc. The
//                                        lattice has no bound of its own;
//                                        the clip gives it the cutter's
//   pillar  box .carve .radial           one eroded box, repeated round:
//                                        every flute the same
//   husk    gem .clip .shell             a clipped gem, hollowed to a skin
//   dice    box .subtract(sphere)        a corner scooped away
//   reef    box .accrete                 carve's mirror: the same lattice
//                                        GROWN on the block (same knobs as
//                                        mesa's erosion — one dial, two duals)
//
// Order matters. The beads are repeated and then clipped, so one sphere
// trims the whole lattice; clipped first, each bead would be trimmed alone.
// The pillar is carved and then repeated; repeated first, the carving would
// run across the whole column and no two flutes would match.
//=====================================================================

import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, gloss, metal, matte, glass} from '../../../js/presets/index.js';


const erosion   = knob('erosion',   {label: 'Erosion',        min: 0.0,  max: 1.0, step: 0.005, value: 0.85});
const bite      = knob('bite',      {label: 'Bite Softness',  min: 0.02, max: 0.4, step: 0.005, value: 0.15});
const segments  = knob('segments',  {label: 'Pillar Folds', type: 'int', min: 2, max: 12, step: 1, value: 7});
const thickness = knob('thickness', {label: 'Husk Thickness', min: 0.02, max: 0.2, step: 0.005, value: 0.06});

const eaten = (seed) => ({octaves: 6, erosion, gain: 0.5, blend: bite, seed});


export default scene({
    objects: [

        //an eroded boulder CLIPPED flat on top: the cut plane rides the
        //placement frame, slicing through every bite at once
        solid('mesa', {
            at:    [-4.0, 1.9, -1.5],
            shape: lib.ball({radius: 1.9})
                .carve(eaten(0.0))
                .intersect(lib.halfSpace({normal: [0.0, 1.0, 0.0]}), {at: [0.0, 0.9, 0.0], blend: 0.05}),
            material: gloss({diffuse: [0.52, 0.47, 0.4], gloss: 0.02, roughness: 0.3025}),
        }),

        //a bead lattice trimmed to a disc. The clip REPLACES the derived
        //bound: the unbounded 7x1x7 grid inherits the cutting sphere as its
        //acceleration volume — no authored bound: needed
        solid('beads', {
            at:    [3.6, 0.32, -2.6],
            shape: lib.ball({radius: 0.32})
                .repeat({spacing: 1.0, limit: [3.0, 0.0, 3.0]})
                .intersect(lib.ball({radius: 2.4})),
            material: gloss({diffuse: [0.78, 0.26, 0.22], gloss: 0.1, roughness: 0.04}),
        }),

        //one box, eroded, then repeated round the axis: all `segments` flutes
        //are the same eroded box
        solid('pillar', {
            at:    [-0.6, 1.2, 0.6],
            shape: lib.box({halfSize: [0.35, 1.2, 0.35]})
                .carve(eaten(17.0))
                .radial(segments),
            material: matte({diffuse: [0.72, 0.68, 0.6]}),
        }),

        //a gem clipped against an offset box, then hollowed to a skin —
        //shell's bound inflates by the thickness (the outer face lies
        //outside the base surface)
        solid('husk', {
            at:    [3.2, 1.5, 1.8],
            shape: lib.gem({size: 1.4})
                .intersect(lib.box({halfSize: [2.0, 2.0, 1.0]}), {at: [0.0, 0.0, 1.2]})
                .shell(thickness),
            material: metal({specular: [0.92, 0.8, 0.52], roughness: 0.0625}),
        }),

        //the plain boolean: a sphere scooped out of a box's corner
        solid('dice', {
            at:    [-2.2, 1.0, 3.2],
            shape: lib.box({halfSize: [1.0, 1.0, 1.0]})
                .subtract(lib.ball({radius: 1.25}), {at: [0.7, 0.7, 0.7], blend: 0.08}),
            material: glass({absorb: [0.03, 0.005, 0.02], ior: 1.5}),
        }),

        //carve's mirror on a box: blobs grow ON the surface instead of being
        //eaten from it — and the bound inflates by the octaves' total reach,
        //where mesa's stays the uncarved base
        solid('reef', {
            at:    [0.9, 0.85, 3.6],
            shape: lib.box({halfSize: [0.85, 0.85, 0.85]}).accrete(eaten(41.0)),
            material: gloss({diffuse: [0.3, 0.5, 0.46], gloss: 0.04, roughness: 0.16}),
        }),
    ],

    lights: [
        sphereLight({
            name: 'lamp',
            at: [-4.0, 8.5, 5.0], radius: 1.4,
            color: [1.0, 0.95, 0.88],
            power: knob('lampPower', {label: 'Lamp Power', min: 0, max: 90, step: 0.5, value: 30}),
        }),
    ],

    environment: room({
        center: [0.0, 6.0, 0.0], half: [10.0, 6.0, 10.0],
        knobs: {roomLight: {max: 3, value: 1.0}},
    }),
});
