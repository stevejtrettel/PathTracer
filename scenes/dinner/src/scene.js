// Dinner for one. In each drawing [x, y] means [radius, height].
// The table is at y = 0. Spin a finished drawing around y with .revolve().
import {scene, solid, lib, profile, choose, glsl} from '../../../js/scenegen/index.js';
import {sphereLight, gloss, glass, metal, metals} from '../../../js/presets/index.js';

// We use the same two strokes throughout. Each stroke extends 'thickness'
// on either side of its centreline. Draw the arc around +x, then turn it
// down so its lowest point is at 'bottom' and its mouth faces up.
function arc(radius, halfAngle, bottom, thickness){
    return profile.arc({radius, halfAngle})
        .rotate(-90)
        .translate([0, bottom + radius])
        .round(thickness);
}

function line(a, b, thickness){
    return profile.segment({a, b}).round(thickness);
}

// A flat well and a gently rising lip. Starting the line on the axis
// fills the centre of the plate. The top of the well is at 0.08.
const well = line([0, 0.04], [0.87, 0.04], 0.04);
const lip = line([0.87, 0.04], [1.36, 0.20], 0.04);
const plate = well.union(lip).revolve();

// The bowl from the profiles example, measured from the bottom of its foot.
const body = arc(0.91, 95, 0.055, 0.045);
const foot = profile.circle({radius: 0.065}).translate([0.38, 0.065]);
const bowl = body.union(foot).revolve();

// A slender stem joins a solid foot to a thin, open cup. Blend the
// joints in the drawing so the glass is one continuous medium.
const base = line([0, 0.025], [0.34, 0.025], 0.025);
const stem = line([0, 0.11], [0, 0.99], 0.05);
const cup = arc(0.48, 112, 1, 0.018);
const goblet = base.union(stem, {blend: 0.06})
    .union(cup, {blend: 0.075})
    .revolve();

// A heavier base and a flared wall. Both ends of the wall are round.
const bottom = line([0, 0.065], [0.29, 0.065], 0.065);
const wall = line([0.333, 0.065], [0.405, 0.88], 0.022);
const tumbler = bottom.union(wall, {blend: 0.025}).revolve();

// Stretch a little bowl along z. The handle starts as a vertical rod,
// tipped just past horizontal so its far end rests on the table.
const scoop = arc(0.43, 35, 0.014, 0.014).revolve().scale([1, 1, 1.5]);
const handle = line([0, 0], [0, 1.35], 0.045).revolve()
    .rotate([1, 0, 0], 96.68)
    .scale([1.55, 0.45, 1])
    .translate([0, 0.091, 0.35]);
const spoon = scoop.union(handle, {blend: 0.018});

// A narrow band of gold on each ceramic rim, in object coordinates.
// Only the material tests below need GLSL. All five shapes are JS.
const gold = metal({specular: metals.gold, roughness: 0.19});
const ivory = gloss({diffuse: [0.76, 0.64, 0.48], gloss: 0.075, roughness: 0.08});
const teal = gloss({diffuse: [0.018, 0.145, 0.16], gloss: 0.09, roughness: 0.08});

// Leave a 0.002 gap at contacts so the marcher can resolve both surfaces.
const tableGap = 0.002;
const bowlHeight = tableGap + 0.08 + tableGap;

export default scene({
    objects: [
        solid('plate', {
            shape: plate, at: [-0.64, tableGap, 0.23],
            material: choose([glsl`length(q.xz) > 1.355`, gold], teal),
        }),
        solid('bowl', {
            shape: bowl, at: [-0.64, bowlHeight, 0.23],
            material: choose([glsl`q.y > 1.04`, gold], ivory),
        }),
        solid('goblet', {
            shape: goblet, at: [0.86, tableGap, -1.16],
            material: glass({ior: 1.5, absorb: [5.6, 1.5, 1.25]}),
        }),
        solid('tumbler', {
            shape: tumbler, at: [1.74, tableGap, -0.63],
            material: glass({ior: 1.5, absorb: [0.42, 2.8, 6.5]}),
        }),
        solid('spoon', {
            shape: spoon.rotate([0, 1, 0], 19), at: [1.16, tableGap, 0.19],
            material: gold,
        }),
    ],
    environment: solid('table', {
        shape: lib.halfSpace({normal: [0, 1, 0]}),
        material: gloss({diffuse: [0.22, 0.18, 0.145], gloss: 0.025, roughness: 0.25}),
    }),
    sky: {type: 'gradient', top: [0.42, 0.49, 0.60], bottom: [0.045, 0.04, 0.03]},
    lights: [
        sphereLight({name: 'window', at: [-5, 5, -2], radius: 3.1, power: 5.5, color: [1, 0.85, 0.69]}),
        sphereLight({name: 'fill', at: [4, 3, 3], radius: 2.1, power: 3.2, color: [0.70, 0.85, 1]}),
    ],
    march: {epsilon: 0.00006, maxSteps: 450},
});
