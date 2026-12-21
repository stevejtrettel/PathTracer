import {scene, solid, profile, lib, glsl} from '../../../js/scenegen/index.js';
import {glass, granite, portraitStudio} from '../../../js/presets/index.js';

// A cluster of quartz points growing from a piece of dark rock.

// A crystal is a six-sided column closed by six sloping faces. One face
// is a tilted half-space through the tip, repeated round the axis.
// On quartz those faces rise 38 degrees from the horizontal.
const slope = [Math.cos(38*Math.PI/180), Math.sin(38*Math.PI/180), 0];
function crystal(radius, height){
    const column = profile.polygon({sides: 6, radius})
        .extrude(height/2)
        .rotateX(90)
        .translate([0, height/2, 0]);
    const point = lib.halfSpace({normal: slope})
        .translate([0, height, 0])
        .radial(6);
    return column.intersect(point);
}

// radius, height, lean from upright, heading, and where the root sits.
const points = [
    [0.42, 3.5, 5, 20, [0, 0]],
    [0.34, 2.6, 19, 255, [-0.15, -0.2]],
    [0.3, 2.7, 25, 80, [0.3, 0.1]],
    [0.26, 2.2, 33, 200, [-0.3, 0.15]],
    [0.22, 2.0, 41, 310, [0.15, -0.35]],
    [0.2, 1.6, 52, 140, [-0.2, 0.4]],
    [0.18, 1.7, 46, 355, [0.5, 0.3]],
    [0.16, 1.4, 60, 30, [0.5, -0.2]],
    [0.15, 1.3, 58, 110, [0, 0.6]],
    [0.14, 1.1, 66, 230, [-0.6, -0.1]],
];
const cluster = points
    .map(([radius, height, lean, heading, [x, z]], i) => crystal(radius, height)
        .rotateY(17*i)
        .rotateZ(-lean)
        .rotateY(heading)
        .translate([x, 0.2, z]))
    .reduce((a, b) => a.union(b));

// Everything below the table is cut away.
const ground = lib.halfSpace({normal: [0, 1, 0]});
const rock = lib.ball({radius: 1})
    .scale([1.6, 0.42, 1.3])
    .translate([0, 0.12, 0])
    .carve({scale: 0.5, depth: 0.12, erosion: 0.6})
    .subtract(ground);

// Clear at the tips and cloudy toward the root, as quartz usually is.
const quartz = glass({
    ior: 1.544,
    tint: [0.93, 0.95, 0.97],
    depth: 1,
    roughness: glsl`0.22*smoothstep(1.5, 0.3, length(q) + 0.5*fbm(4.*q))`,
});

export default scene({
    objects: [
        solid('rock', {
            at: [0, 0.001, 0],
            shape: rock.subtract(cluster),
            material: granite({scale: 0.4, pigment: [0.16, 0.15, 0.16], roughness: 0.55}),
        }),
        solid('quartz', {
            at: [0, 0.001, 0],
            shape: cluster.subtract(ground),
            material: quartz,
        }),
    ],
    environment: portraitStudio({size: 2, floor: 0, color: [0.02, 0.022, 0.028], key: 9, rim: 16, fill: 4}),
    march: {epsilon: 0.0002},
});
