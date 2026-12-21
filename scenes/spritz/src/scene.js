import {scene, solid, profile, lib, trace, glsl, knob} from '../../../js/scenegen/index.js';
import {glass, gloss, marble, sphereLight, quadLight} from '../../../js/presets/index.js';
import {bottle} from '../../shared/bar/bar.js';

// A spritz on a marble table in the afternoon. The sun is low behind the
// glass, so the drink glows and throws its color forward across the table.

const strength = knob('strength', {
    label: 'Aperitif',
    min: 0.3,
    max: 2,
    value: 1,
});
const melt = knob('iceMelt', {
    label: 'Ice melt',
    min: 0,
    max: 0.06,
    step: 0.001,
    value: 0.03,
});
const daylight = knob('sun', {
    label: 'Sun',
    min: 0,
    max: 600,
    value: 190,
});

// What the aperitif absorbs, per unit of depth: nearly all the blue and
// most of the green, which leaves a red orange.
const aperitif = [0.07, 1.3, 3.6];


// --- the glass ---

// Drawn in [radius, height]: a foot, a stem, and a round bowl cut off above
// its widest point so that the rim turns in.
const wall = 0.045;
const bowlRadius = 1.25;
const bowlCenter = 3.15;
const rim = bowlCenter + 0.75;
const level = bowlCenter + 0.3;         // the surface of the drink

const below = height => profile.box({halfSize: [3, height/2]}).translate([0, height/2]);
const round = radius => profile.circle({radius}).translate([0, bowlCenter]);
const cavity = round(bowlRadius - wall);
const stem = profile.segment({a: [0, 0.1], b: [0, bowlCenter - bowlRadius + 0.05]}).round(0.075);
const foot = profile.triangle({a: [0, 0], b: [0.95, 0], c: [0, 0.3]});
const goblet = round(bowlRadius).subtract(cavity)
    .intersect(below(rim))
    .union(stem, {blend: 0.25})
    .union(foot, {blend: 0.1})
    .revolve();

// One cube of ice sits in the bottom of the bowl and two rest on it, clear
// of the drink. Melting rounds them off.
const blank = lib.box({halfSize: [0.34, 0.34, 0.34]}).round(0.08);
const cube = (seed, lean, yaw, at) => blank
    .weather({scale: 0.36, depth: melt, layers: 0, seed})
    .rotateZ(lean)
    .rotateY(yaw)
    .translate(at);
const ice = cube(0.4, 0, 25, [0, 2.6, -0.05])
    .union(cube(2.7, 14, 60, [-0.48, 3.4, -0.3]))
    .union(cube(5.1, -9, 10, [0.46, 3.36, -0.22]));

// A wheel of orange stands in the drink against the front of the glass.
const wheelRadius = 0.62;
const wheelAt = [0.2, 3.05, 0.7];
const wheelTurn = 24;              // degrees it is turned from facing front
const wheel = lib.cylinder({radius: wheelRadius, halfHeight: 0.045, rounding: 0.02})
    .rotateX(90)
    .rotateY(wheelTurn)
    .translate(wheelAt);

const drink = cavity.intersect(below(level)).revolve()
    .subtract(ice)
    .subtract(wheel);


// --- oranges ---

const rind = gloss({
    diffuse: glsl`vec3(0.8, 0.2, 0.012)*(0.85 + 0.3*fbm(40.*q))`,
    gloss: 0.06,
    roughness: 0.3,
    bump: {pattern: glsl`fbm(55.*q)`, depth: 0.006},
});
const pith = gloss({diffuse: [0.9, 0.82, 0.6], gloss: 0.03, roughness: 0.5});

// The cut face of an orange: ten segments divided by pith, a ring of pith,
// then rind. r and angle say where a point is on the face.
function cutFace(r, angle, radius){
    return gloss({
        diffuse: glsl`vec3(0.85, 0.3, 0.02)*(0.75 + 0.5*fbm(vec3(30.*${r}, 6.*${angle}, 0.)))`,
        gloss: 0.1,
        roughness: 0.18,
    })
        .where(glsl`abs(sin(5.*${angle})) < 0.07 || ${r} < 0.05`, pith)
        .where(glsl`${r} > ${radius - 0.09}`, pith)
        .where(glsl`${r} > ${radius - 0.05}`, rind);
}

// On the wheel, measure from its middle, with its turn undone.
const turned = wheelTurn*Math.PI/180;
const fromWheel = glsl`vec3(dot(q - vec3(${wheelAt}), vec3(${Math.cos(turned)}, 0., ${-Math.sin(turned)})), q.y - ${wheelAt[1]}, 0.)`;
const wheelFlesh = cutFace(glsl`length(${fromWheel}.xy)`, glsl`atan(${fromWheel}.y, ${fromWheel}.x)`, wheelRadius);

// Half an orange, cut face up, is rind everywhere below the cut.
const orangeRadius = 0.8;
const half = lib.ball({radius: orangeRadius}).intersect(lib.halfSpace({normal: [0, 1, 0]}));
const halfFlesh = cutFace(glsl`length(q.xz)`, glsl`atan(q.z, q.x)`, orangeRadius)
    .where(glsl`q.y < -0.01`, rind);


// --- the terrace ---

// A hedge far behind the table, with the sun coming through its leaves.
// Out of focus it is only patches of green.
const leaves = glsl`mix(vec3(0.04, 0.11, 0.03), vec3(0.4, 0.62, 0.16), smoothstep(0.38, 0.7, fbm(0.35*p)))
    + vec3(2.2, 2.1, 1.4)*smoothstep(0.68, 0.78, fbm(0.9*p + 4.))`;
const hedge = trace.quad('hedge', {
    at: [0, 12, -24],
    u: [40, 0, 0],
    v: [0, 12, 0],
    material: gloss({diffuse: [0, 0, 0], gloss: 0, emit: leaves}),
});

const sun = sphereLight({
    name: 'sun', at: [-10, 21, -13],
    radius: 2.2,
    color: [1, 0.93, 0.8], power: daylight,
});
// The open sky in front of the table fills the shadows.
const sky = quadLight({
    name: 'sky', at: [3, 11, 13],
    u: [7, 0, 0], v: [0, 3, 4],
    color: [0.7, 0.84, 1], power: 1.6,
});

const glassAt = [0, 0.001, 0];

export default scene({
    objects: [
        // The glass is listed before what it holds, so it owns the wall they share.
        solid('glass', {at: glassAt, shape: goblet, material: glass({ior: 1.52})}),
        solid('ice', {
            at: glassAt,
            shape: ice,
            material: glass({ior: 1.31, absorb: [0.04, 0.018, 0.01], roughness: 0.04}),
        }),
        solid('wheel', {at: glassAt, shape: wheel, material: wheelFlesh}),
        solid('spritz', {
            at: glassAt,
            shape: drink,
            material: glass({ior: 1.35, absorb: glsl`${strength}*vec3(${aperitif})`}),
        }),
        bottle('aperitif', 4.4, -7, {
            baseRadius: 0.85, baseHeight: 2.7, neckHeight: 1.3, fill: 0.5,
            tint: [0.01, 0.005, 0.005], absorb: aperitif.map(a => 1.4*a),
        }),
        solid('orange', {
            at: [-3.3, orangeRadius + 0.001, -1.6],
            shape: lib.ball({radius: orangeRadius}),
            material: rind,
        }),
        solid('half', {
            at: [-2.3, orangeRadius + 0.001, 0.4],
            rotate: {axis: [1, 0, 0.4], angle: 28},
            shape: half,
            material: halfFlesh,
        }),
    ],
    lights: [sun, sky, hedge],
    environment: trace.halfSpace('table', {
        normal: [0, 1, 0],
        material: marble({point: glsl`p`, scale: 8, width: 0.008, folding: 0.4, pigment: [0.9, 0.88, 0.85], roughness: 0.4}),
    }),
    sky: {type: 'gradient', top: [0.5, 0.66, 0.95], bottom: [0.8, 0.8, 0.74]},
    march: {epsilon: 0.0001},
});
