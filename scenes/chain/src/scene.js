import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, gloss, metal, matte, glass} from '../../../js/presets/index.js';

// Shapes built in steps. Everything done to a shape is a method on it that
// returns a new shape, so the methods chain. The order written is the order
// things happen, and it matters.

const erosion = knob('erosion', {
    label: 'Erosion',
    min: 0,
    max: 1,
    step: 0.005,
    value: 0.85,
});
const bite = knob('bite', {
    label: 'Bite Softness',
    min: 0.02,
    max: 0.4,
    step: 0.005,
    value: 0.15,
});
const segments = knob('segments', {
    label: 'Pillar Folds',
    type: 'int',
    min: 2,
    max: 12,
    step: 1,
    value: 7,
});
const thickness = knob('thickness', {
    label: 'Husk Thickness',
    min: 0.02,
    max: 0.2,
    step: 0.005,
    value: 0.06,
});

const top = lib.halfSpace({normal: [0, 1, 0]}).translate([0, 0.9, 0]);
const slab = lib.box({halfSize: [2, 2, 1]}).translate([0, 0, 1.2]);
const scoop = lib.ball({radius: 1.25}).translate([0.7, 0.7, 0.7]);

const eaten = seed => ({octaves: 6, erosion, gain: 0.5, blend: bite, seed});

export default scene({
    objects: [
        // An eroded boulder with a flat top. The cut slices through every bite at once.
        solid('mesa', {
            at: [-4, 1.9, -1.5],
            shape: lib.ball({radius: 1.9})
                .carve(eaten(0))
                .intersect(top, {blend: 0.05}),
            material: gloss({diffuse: [0.52, 0.47, 0.4], gloss: 0.02, roughness: 0.3025}),
        }),
        // A lattice of beads trimmed to a disc. It is repeated and then clipped,
        // so one sphere trims the whole lattice. Clipped first, each bead would
        // be trimmed alone.
        solid('beads', {
            at: [3.6, 0.32, -2.6],
            shape: lib.ball({radius: 0.32})
                .repeat({spacing: 1, limit: [3, 0, 3]})
                .intersect(lib.ball({radius: 2.4})),
            material: gloss({diffuse: [0.78, 0.26, 0.22], gloss: 0.1, roughness: 0.04}),
        }),
        // One box, carved and then repeated around the axis, so every flute is
        // the same. Repeated first, the carving would run across the whole column.
        solid('pillar', {
            at: [-0.6, 1.2, 0.6],
            shape: lib.box({halfSize: [0.35, 1.2, 0.35]})
                .carve(eaten(17))
                .radial(segments),
            material: matte({diffuse: [0.72, 0.68, 0.6]}),
        }),
        // Shell the intersection so the skin covers the flat cut face too.
        solid('husk', {
            at: [3.2, 1.5, 1.8],
            shape: lib.gem({size: 1.4})
                .intersect(slab)
                .shell(thickness),
            material: metal({specular: [0.92, 0.8, 0.52], roughness: 0.0625}),
        }),
        // A sphere scooped out of the corner of a box.
        solid('dice', {
            at: [-2.2, 1, 3.2],
            shape: lib.box({halfSize: [1, 1, 1]})
                .subtract(scoop, {blend: 0.08}),
            material: glass({absorb: [0.03, 0.005, 0.02], ior: 1.5}),
        }),
        // Diagonal grooves on a rounded block.
        solid('reef', {
            at: [0.9, 0.91, 3.6],
            shape: lib.box({halfSize: [0.85, 0.85, 0.85]})
                .round(0.06)
                .flute({direction: [1, 2, 1], spacing: 0.19, depth: 0.035}),
            material: gloss({diffuse: [0.3, 0.5, 0.46], gloss: 0.04, roughness: 0.16}),
        }),
    ],
    lights: [
        sphereLight({
            name: 'lamp',
            at: [-4, 8.5, 5],
            radius: 1.4,
            color: [1, 0.95, 0.88],
            power: knob('lampPower', {
                label: 'Lamp Power',
                min: 0,
                max: 90,
                step: 0.5,
                value: 30,
            }),
        }),
    ],
    environment: room({
        center: [0, 6, 0],
        half: [10, 6, 10],
        knobs: {roomLight: {max: 3, value: 1}},
    }),
});
