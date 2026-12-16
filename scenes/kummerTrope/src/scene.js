import {scene, group, solid, surface, varieties, lib} from '../../../js/scenegen/index.js';
import {glass, gloss, metal, metals, portraitStudio} from '../../../js/presets/index.js';

// In the plane sqrt(2)x + z = 1 the quartic reduces to
// (x² + y² + z² - 3/2)². The doubled circle is a sphere section.
const a = Math.SQRT1_2;
const center = [Math.SQRT2/3, 0, 1/3];
const radius = Math.sqrt(3/2 - 1/3);
const tilt = Math.atan(Math.SQRT2)*180/Math.PI;

// Generate all sixteen nodes and separate the six in the contact plane.
const upper = [[0, a, 1], [a/2, 3*a/2, 0.5], [0, a/2, 0.25]];
const seeds = [...upper, ...upper.map(([x, y, z]) => [y, x, -z])];
const nodes = seeds.flatMap(([x, y, z]) =>
    (x ? [x, -x] : [0]).flatMap(u => (y ? [y, -y] : [0]).map(v => [u, v, z])));
const onCircle = ([x, , z]) => Math.abs(Math.SQRT2*x + z - 1) < 1e-8;
function beads(points, size){
    return points.map(p => lib.ball({radius: size}).translate(p)).reduce((a, b) => a.union(b));
}

const midnight = gloss({diffuse: [0.012, 0.055, 0.21], gloss: 0.09, roughness: 0.23});
const model = group('model', [
    surface('kummer', {
        shape: varieties.kummer({view: 'affine', params: {muSqr: 1.5}}),
        clip: lib.ball({radius: 1.3}),
        front: midnight, back: midnight,
    }),
    // The cylinder axis is Y and the torus axis is Z. Align both with the plane normal.
    solid('disk', {
        shape: lib.cylinder({radius: 1.47, halfHeight: 0.018, rounding: 0.012}),
        material: glass({ior: 1.45, roughness: 0.006}),
    }).rotateX(90).rotateY(tilt).translate(center),
    solid('circle', {
        shape: lib.torus({ringRadius: radius, tubeRadius: 0.028}),
        material: metal({specular: metals.gold, gloss: 0.64, roughness: 0.16}),
    }).rotateY(tilt).translate(center),
    solid('pearls', {
        shape: beads(nodes.filter(onCircle), 0.088),
        material: gloss({diffuse: [0.98, 0.84, 0.65], gloss: 0.24, roughness: 0.12}),
    }),
    solid('studs', {
        shape: beads(nodes.filter(p => !onCircle(p)), 0.056),
        material: metal({specular: metals.iron, gloss: 0.93, roughness: 0.2}),
    }),
]);

export default scene({
    objects: [model.rotateY(-tilt).rotateZ(123).rotateX(24).rotateZ(-15)],
    environment: portraitStudio({size: 1.6, color: [0.069, 0.062, 0.068], key: 8}),
    march: {epsilon: 0.000055, maxSteps: 640},
});
