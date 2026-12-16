import {scene, group, solid, surface, varieties, lib} from '../../../js/scenegen/index.js';
import {glass, gloss, metal, metals, portraitStudio} from '../../../js/presets/index.js';

// On x+y+z = s the Clebsch polynomial factors as 864(x-c)(y-c)(z-c).
// Align the plane normal with +Z. The vertex (c,s-2c,c) lies on the
// vertical axis of the disk, and cyclic permutation turns it by 120°.
const s = -0.214741143;
const c = s/2 - 7/48;
const z = s/Math.sqrt(3);
const radius = (s - 3*c)*Math.sqrt(2/3);
const vertices = [0, 1, 2].map(i => {
    const angle = i*2*Math.PI/3;
    return [radius*Math.sin(angle), radius*Math.cos(angle), z];
});
const join = (a, b) => a.union(b);
const pins = vertices.map(p => lib.ball({radius: 0.034}).translate(p)).reduce(join);
const lines = vertices.map(([x, y]) => lib.line({
    point: [-x/2, -y/2, z], dir: [y/radius, -x/radius, 0], radius: 0.012,
})).reduce(join);

const emerald = gloss({diffuse: [0.005, 0.145, 0.099], gloss: 0.067, roughness: 0.26});
const cut = lib.ball({radius: 0.69});
const model = group('model', [
    surface('clebsch', {
        shape: varieties.clebschCubic(), clip: cut,
        front: emerald, back: emerald,
    }).rotateY(-45).rotateX(35.26439),
    solid('disk', {
        shape: lib.cylinder({radius: 0.82, halfHeight: 0.010, rounding: 0.007}),
        material: glass({ior: 1.45, roughness: 0.006}),
    }).rotateX(90).translate([0, 0, z]),
    solid('lines', {
        shape: lines, clip: cut,
        material: metal({specular: metals.gold, gloss: 0.65, roughness: 0.16}),
    }),
    solid('pins', {
        shape: pins,
        material: metal({specular: metals.silver, gloss: 0.83, roughness: 0.13}),
    }),
]);

export default scene({
    objects: [model.rotateZ(-20).rotateX(137).rotateZ(-22)],
    environment: portraitStudio({size: 0.8, color: [0.032, 0.042, 0.064], key: 7}),
    march: {epsilon: 0.000035, maxSteps: 600},
});
