import {scene, group, solid, lib, profile, knob, glsl} from '../../../js/scenegen/index.js';
import {light, metal, metals, studio} from '../../../js/presets/index.js';

const petals = knob('petals', {
    label: 'Petals',
    type: 'int',
    min: 4,
    max: 8,
    step: 1,
    value: 8,
});
const power = knob('power', {
    label: 'Glow',
    min: 0,
    max: 12,
    value: 4,
});

const brass = metal({specular: metals.brass, gloss: 0.91, roughness: 0.23});
const tube = lib.cylinder({radius: 0.64, halfHeight: 0.8, rounding: 0})
    .subtract(lib.cylinder({radius: 0.58, halfHeight: 1, rounding: 0}), {blend: 0.014});

// The overlap of two disks makes one pointed petal. Cut straight through the wall.
const disk = profile.circle({radius: 0.09});
const petal = disk.translate([0, -0.057])
    .intersect(disk.translate([0, 0.057]))
    .extrude(0.12)
    .translate([0.134, 0, 0]);
const flower = petal.radial(petals, {axis: 'z'})
    .union(lib.cylinder({radius: 0.042, halfHeight: 0.12, rounding: 0}).rotateX(90))
    .rotateY(90)
    .translate([0.61, 0, 0]);

// Three flowers up the wall, eight columns around it.
const column = flower.repeat({spacing: 0.45, limit: [0, 1, 0]});
// Center each diamond halfway between neighboring rows and columns.
const diamonds = profile.box({halfSize: [0.055, 0.055]})
    .rotate(45)
    .extrude(0.12)
    .rotateY(90)
    .translate([0.61, 0.225, 0])
    .mirror('y')
    .radial(8)
    .rotateY(22.5);
const pattern = column.radial(8).union(diamonds);

// Turn the first flower into the same highlight on both tubes.
const single = tube.subtract(flower, {blend: 0.006}).rotateY(-112.5);
const pierced = tube.subtract(pattern, {blend: 0.006}).rotateY(-112.5);

// One band of brass beads trims both the foot and lid.
const beads = lib.ball({radius: 0.045}).translate([0.686, 0, 0]).radial(44);
const rim = lib.cylinder({radius: 0.7, halfHeight: 0.08, rounding: 0.032}).union(beads);
const dome = lib.ball({radius: 0.49})
    .intersect(lib.halfSpace({normal: [0, -1, 0]}))
    .scale([1, 0.55, 1]);
const handle = lib.torus({ringRadius: 0.17, tubeRadius: 0.032});
const frame = pierced
    .union(rim.translate([0, -0.8, 0]))
    .union(rim.translate([0, 0.8, 0]))
    .union(dome.translate([0, 0.82, 0]))
    .union(handle.translate([0, 1.24, 0]));

const lantern = group('lantern', [
    solid('frame', {
        at: [0, 0.88, 0],
        shape: frame,
        material: brass,
    }),
    solid('glow', {
        at: [0, 0.88, 0],
        shape: lib.cylinder({radius: 0.51, halfHeight: 0.705, rounding: 0.045}),
        material: light({emit: glsl`${power} * vec3(1, 0.27, 0.035)`}),
    }),
]);

function stage(name, shape, x) {
    return solid(name, {
        at: [x, 0.8, 0],
        shape,
        material: brass,
    });
}

export default scene({
    objects: [
        stage('tube', tube, -2.85),
        stage('single', single, -0.95),
        stage('pierced', pierced, 0.95),
        lantern.translate([2.85, 0, 0]),
    ],
    environment: studio({size: 1.6, color: [0.025, 0.051, 0.087]}),
});
