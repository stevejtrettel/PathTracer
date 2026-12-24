import {scene, solid, profile, lib, glsl} from '../../../js/scenegen/index.js';
import {glass, metal, metals, matte, windowRoom} from '../../../js/presets/index.js';

// A biconvex lens ground from two spherical surfaces.
const surface = y => lib.ball({radius: 1.65}).translate([0, y, 0]);
const lens = surface(1.35).intersect(surface(-1.35))
    .intersect(lib.cylinder({radius: 0.84, halfHeight: 0.4, rounding: 0}));

const band = (radius, y, width, height) => profile.box({
    halfSize: [width, height], rounding: 0.012,
}).translate([radius, y]).revolve();

const bezel = band(0.9, 0.96, 0.059, 0.16)
    .union(band(0.956, 1.075, 0.018, 0.018))
    .union(band(0.956, 0.85, 0.018, 0.018));
const post = lib.cylinder({radius: 0.047, halfHeight: 0.38, rounding: 0.01})
    .translate([0.9, 0.44, 0])
    .radial(3);
const stand = band(0.9, 0.044, 0.087, 0.044).union(post).union(bezel);

// Print a heavier contour every fifth interval.
const height = glsl`(33.*fbm(0.65*q + vec3(3., 1., 0.)) + 5.*q.z)`;
const paper = matte({diffuse: [0.83, 0.75, 0.57]});
const ink = matte({diffuse: [0.34, 0.12, 0.035]});
const forest = matte({diffuse: [0.38, 0.56, 0.33]});
const grid = matte({diffuse: [0.12, 0.29, 0.38]});
const map = paper
    .where(glsl`fbm(1.4*q + 2.) > 0.53`, forest)
    .where(glsl`fract(${height}) < 0.085`, ink)
    .where(glsl`fract(${height}/5.) < 0.04`, ink)
    .where(glsl`any(lessThan(fract(2.*q.xz), vec2(0.009)))`, grid);

export default scene({
    objects: [
        solid('frame', {
            shape: stand.rotateY(16),
            material: metal({specular: metals.brass, roughness: 0.2}),
        }),
        solid('lens', {
            at: [0, 0.96, 0],
            shape: lens,
            material: glass({ior: 1.58, tint: [0.9, 0.98, 0.96], depth: 1}),
        }),
    ],
    environment: windowRoom({table: map, power: 4, fill: 1}),
    march: {epsilon: 0.0001},
});
