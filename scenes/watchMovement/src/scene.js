import {scene, solid, group, profile, lib, shapes, trace, glsl} from '../../../js/scenegen/index.js';
import {glass, metal, metals, slate, quadLight} from '../../../js/presets/index.js';
import source from './hairspring.glsl?raw';

// The back of a pocket watch with the cover off: striped bridges over a
// brass gear train, a balance wheel on its hairspring, ruby jewels and
// blued steel screws.

const {hairspring} = shapes(source);

// Every part is flat and lies in the xz plane. A place is [x, z], and y
// says how high in the movement a part sits.
const disc = (radius, thickness) => lib.cylinder({radius, halfHeight: thickness/2, rounding: 0});
const layer = (low, high) => lib.box({halfSize: [4, (high - low)/2, 4]}).translate([0, (low + high)/2, 0]);
const put = (shape, [x, z], y) => shape.translate([x, y, z]);
const join = parts => parts.reduce((a, b) => a.union(b));

// Where the arbors stand.
const barrelAt = [-0.8, -0.75];
const crownAt = [0, -1.35];
const centerAt = [0, 0];
const thirdAt = [1.0, -0.55];
const fourthAt = [0.95, 0.35];
const escapeAt = [0.6, 1.15];
const balanceAt = [-0.35, 1.1];


// --- wheels ---

// A disc with teeth round the rim: one tooth, copied round the axis.
function toothed(radius, teeth, thickness){
    const depth = 0.045;
    const pitch = 2*Math.PI*radius/teeth;
    const tooth = lib.box({halfSize: [depth, thickness/2, 0.26*pitch]})
        .translate([radius - depth, 0, 0])
        .radial(teeth);
    return disc(radius - 1.5*depth, thickness).union(tooth);
}

// A wheel of the train has windows cut out, leaving spokes between them.
// A window is a thick arc, copied round the axis.
function wheel(radius, teeth, spokes = 5){
    const window = profile.arc({radius: 0.56*radius, halfAngle: 68/spokes})
        .round(0.2*radius)
        .extrude(0.1)
        .rotateX(90)
        .radial(spokes);
    return toothed(radius, teeth, 0.035).subtract(window);
}

// The balance: a heavy rim on two arms, with timing screws round the outside.
const timingScrew = lib.cylinder({radius: 0.03, halfHeight: 0.032, rounding: 0.008})
    .rotateZ(90)
    .translate([0.71, 0, 0])
    .radial(14);
const balance = disc(0.68, 0.07).subtract(disc(0.59, 1))
    .union(lib.box({halfSize: [0.62, 0.02, 0.04]}))
    .union(disc(0.09, 0.07))
    .union(timingScrew)
    .rotateY(35);

const brass = join([
    put(toothed(0.95, 72, 0.14), barrelAt, 0.23),
    put(wheel(0.6, 48), centerAt, 0.2).rotateY(10),
    put(wheel(0.5, 40), thirdAt, 0.245),
    put(wheel(0.45, 36), fourthAt, 0.29),
    put(balance, balanceAt, 0.27),
]);

// The winding wheels sit on top of the barrel bridge and mesh with each other.
const steel = join([
    put(toothed(0.62, 40, 0.045), barrelAt, 0.465),
    put(toothed(0.36, 24, 0.045), crownAt, 0.465),
    put(wheel(0.3, 15, 3), escapeAt, 0.2),
]);


// --- plate and bridges ---

const edge = 1.93;
const bridgeTop = 0.44;
const within = (place, radius) => put(disc(radius, 2), place, 0);

// The point at a given distance from the middle, out beyond a pivot.
const outward = (pivot, distance) => pivot.map(c => c*distance/Math.hypot(...pivot));

// An arm of the given width from a pivot out toward the edge, at height y.
const arm = (pivot, distance, radius, y) => {
    const [x, z] = pivot;
    const [footX, footZ] = outward(pivot, distance);
    return lib.capsule({a: [x, y, z], b: [footX, y, footZ], radius});
};

// The bridges are pieces of one disc. The barrel bridge is the part near
// the barrel. The train bridge is a strip along the edge with a finger
// reaching in over each pivot, so the wheels show between the fingers.
// Each bridge stands on a wall round the outside.
const sheet = disc(edge, 0.11).translate([0, bridgeTop - 0.055, 0]);
const wall = disc(edge, 0.2).subtract(disc(edge - 0.16, 1)).translate([0, 0.24, 0]);
const barrelPart = within(barrelAt, 1.25);
const strip = within(centerAt, 2).subtract(within(centerAt, 1.5)).intersect(within([1.7, -0.1], 1.1));
const trainPart = strip
    .union(arm(thirdAt, 1.7, 0.25, bridgeTop - 0.055), {blend: 0.12})
    .union(arm(fourthAt, 1.7, 0.23, bridgeTop - 0.055), {blend: 0.12})
    .subtract(within(barrelAt, 1.3));
const covered = barrelPart.union(trainPart);

// A cock is a bridge held at one end: an arm from a post at the edge
// out over the pivot it carries.
function cock(pivot, distance, radius, low, high){
    const post = within(outward(pivot, distance), 1.5*radius)
        .intersect(within(centerAt, edge))
        .intersect(layer(0.14, high));
    return arm(pivot, distance, radius, 0).intersect(layer(low, high)).union(post);
}
const balanceCock = cock(balanceAt, 1.7, 0.15, 0.47, 0.56);
const escapeCock = cock(escapeAt, 1.72, 0.13, 0.33, 0.42);

// A jewel sits in a hole through the bridge, in a gold ring.
const jewels = [
    [centerAt, bridgeTop], [thirdAt, bridgeTop], [fourthAt, bridgeTop],
    [escapeAt, 0.42], [balanceAt, 0.56],
];
const holes = join(jewels.map(([place]) => within(place, 0.085)));
const rubies = join(jewels.map(([place, top]) =>
    put(lib.ball({radius: 0.082}).scale([1, 0.45, 1]), place, top - 0.012)));
const settings = join(jewels.map(([place, top]) =>
    put(lib.torus({ringRadius: 0.105, tubeRadius: 0.024}).rotateX(90), place, top)));

// Geneva stripes: shallow parallel waves ground across the bridges.
const bridges = sheet.union(wall).intersect(covered)
    .union(balanceCock)
    .union(escapeCock)
    .subtract(holes)
    .round(0.006)
    .flute({direction: [1, 0, 0.4], spacing: 0.2, depth: 0.004});


// --- screws ---

// A slotted head. Each is turned to its own angle and set on its bridge.
function screw([place, top, turn, radius = 0.085]){
    const slot = lib.box({halfSize: [1.2*radius, 0.014, 0.16*radius]}).translate([0, 0.02, 0]);
    const head = disc(radius, 0.04).round(0.005).subtract(slot).rotateY(turn);
    return put(head, place, top + 0.021);
}
const screws = join([
    [[-1.6, -0.2], bridgeTop, 20],
    [[-0.6, -1.65], bridgeTop, 100],
    [[-1.35, 0.25], bridgeTop, 65],
    [[1.75, -0.5], bridgeTop, 140],
    [[1.55, 0.6], bridgeTop, 5],
    [[-0.52, 1.62], 0.56, 50],
    [[0.79, 1.51], 0.42, 115, 0.07],
    [barrelAt, 0.488, 30, 0.14],
    [crownAt, 0.488, 75, 0.1],
].map(screw));

const spring = put(
    hairspring({inner: 0.1, outer: 0.43, pitch: 0.042, width: 0.013, height: 0.035}),
    balanceAt, 0.37);


// --- case ---

const band = profile.box({halfSize: [0.17, 0.3], rounding: 0.13}).translate([2.2, 0.2]).revolve();
const knurl = lib.cylinder({radius: 0.022, halfHeight: 0.13, rounding: 0}).translate([0.2, 0, 0]).radial(22);
const crown = lib.cylinder({radius: 0.2, halfHeight: 0.11, rounding: 0.03}).subtract(knurl)
    .translate([0, 0.26, 0])
    .union(lib.cylinder({radius: 0.07, halfHeight: 0.2, rounding: 0}))
    .rotateX(-90)
    .translate([0, 0.2, -2.5]);
const bow = lib.torus({ringRadius: 0.3, tubeRadius: 0.045}).rotateX(90).translate([0, 0.2, -3.12]);


// --- finishes ---

// Perlage: the plate is ground with overlapping circular spots.
const spots = glsl`
    float perlage(vec2 p){
        vec2 spot = p - 0.17*round(p/0.17);
        return 0.5 + 0.5*sin(150.*length(spot));
    }
`;
const gilt = metal({specular: [0.9, 0.74, 0.42], roughness: glsl`0.16 + 0.16*perlage(q.xz)`});
const rhodium = metal({specular: [0.83, 0.83, 0.81], roughness: 0.16});
const gold = metal({specular: metals.gold, roughness: 0.1});
const blued = metal({specular: [0.07, 0.14, 0.5], roughness: 0.06});
const polished = metal({specular: metals.chrome, roughness: 0.1});
const ruby = glass({ior: 1.76, tint: [0.9, 0.02, 0.07], depth: 0.06});

const watch = group('watch', [
    solid('rubies', {shape: rubies, material: ruby}),
    solid('plate', {shape: disc(2.02, 0.14).translate([0, 0.07, 0]), material: gilt}),
    solid('bridges', {shape: bridges, material: rhodium}),
    solid('brass', {shape: brass.union(settings), material: gold}),
    solid('steel', {shape: steel, material: polished}),
    solid('blued', {shape: screws.union(spring), material: blued}),
    solid('case', {shape: band.union(crown).union(bow), material: metal({specular: metals.gold, roughness: 0.05})}),
]);

export default scene({
    objects: [watch.rotateY(-24).translate([0, 0.105, 0])],
    lights: [
        // A broad soft panel above and behind, mirrored in the flat steel.
        quadLight({
            name: 'overhead', at: [0, 7, -7],
            u: [6, 0, 0], v: [0, 2.2, 2.2],
            power: 1.1,
        }),
        quadLight({
            name: 'key', at: [-6, 4, 2],
            u: [0, 2, 0], v: [1.2, 0, 1.6],
            power: 7, color: [1, 0.9, 0.78],
        }),
        quadLight({
            name: 'edge', at: [6, 2.5, -1],
            u: [0, 1.8, 0], v: [0, 0, 0.5],
            power: 6, color: [0.75, 0.86, 1],
        }),
    ],
    environment: trace.halfSpace('table', {
        normal: [0, 1, 0],
        material: slate({scale: 3, contrast: 0.35, roughness: 0.5}),
    }),
    sky: {type: 'gradient', top: [0.2, 0.22, 0.26], bottom: [0.02, 0.018, 0.015]},
    glsl: [spots],
    march: {epsilon: 0.00005},
});
