import {scene, solid, lib, trace, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, concrete, sphereLight} from '../../../js/presets/index.js';

// A stone floor inlaid with a hyperbolic tiling, under a row of piers.
// The model picks the picture of the plane: 0 for the disk, 1 for the band
// and 2 for the half plane.
export function mosaicFloor(model){
    const size = knob('tileScale', {
        label: 'Scale',
        min: 0.5,
        max: 2,
        value: model === 1 ? 0.69 : 1,
    });
    // Only the band offers a choice of tile.
    const pentagons = knob('pentagons', {
        label: 'Pentagons',
        type: 'bool',
        value: true,
    });
    const divide = knob('subdivide', {
        label: 'Triangular tiles',
        type: 'bool',
        value: true,
    });
    const polish = knob('polish', {
        label: 'Roughness',
        min: 0.05,
        max: 0.6,
        value: 0.23,
    });
    const arch = concrete({scale: 0.6, pores: 0.1, aggregate: 0.1});

    // Carry the floor point to the hyperbolic plane, in the chosen model.
    const lift = [
        glsl`
            vec2 v = u/2.5;
            float r = length(v);
            if(r > 0.991){
                if(r < 1.006 || abs(r - 1.077) < 0.006) return brass;
                return marbleColor(vec3(u, 0.0), 0.045, 0.55)
                    *(r < 1.077 ? green : vec3(0.78, 0.65, 0.49));
            }
            p = h2Disk(v);`,
        glsl`
            vec2 v = u/1.05;
            float strip = floor((v.y + 1.0)*0.5);
            v.y = (v.y - 2.0*strip)*(1.0 - 2.0*mod(strip, 2.0));
            if(abs(v.y) > 0.985) return brass;
            if(${pentagons}){
                // Align the axis with a tile edge. At valence four, the
                // edges through its endpoints are perpendicular mirrors.
                float span = 4.0*h2PointDistance(t.B, t.C)/PI;
                row = floor(v.x/span + 0.5);
                v.x = (v.x - span*row)*(1.0 - 2.0*mod(row, 2.0));
                p = h2TranslateX(h2Band(v).yxz, h2LineDistance(t.A, t.a));
            } else {
                // Opposite sides of a hexagon are perpendicular to the axis.
                float period = 4.0*h2LineDistance(t.A, t.a)/PI;
                row = floor(v.x/period + 0.5);
                v.x -= period*row;
                p = h2Band(v);
            }`,
        glsl`
            // Inverse Cayley lift, with height measured from the boundary.
            vec2 v = vec2(u.x, 1.39 - u.y)/0.36;
            if(v.y < 0.016) return v.y > -0.02 ? brass : green*marbleColor(vec3(u, 0), 0.045, 0.5);
            float r2 = dot(v, v);
            p = vec3(2.0*v.x, r2 - 1.0, r2 + 1.0)/(2.0*v.y);`,
    ][model];
    const sides = model === 1 ? glsl`${pentagons} ? 5 : 6` : glsl`6`;
    const extraEdge = model === 1
        ? glsl`if(${divide}) edge = min(edge, h2LineDistance(p, t.c));`
        : glsl``;

    // The color of the inlay at a point of the floor.
    const mosaicStone = glsl`
        vec3 mosaicStone(vec2 floorPoint){
            H2Triangle t = h2Triangle(${sides}, 4, 2);
            vec2 u = floorPoint/${size};
            vec3 p;
            float row = 0.0;
            vec3 brass = vec3(0.88, 0.52, 0.16);
            vec3 green = vec3(0.012, 0.081, 0.062);
            ${lift}
            float parity, crossings, radius;
            p = h2Fold(p, t, parity, crossings, radius);
            float edge = h2LineDistance(p, t.a);
            ${extraEdge}
            if(edge < 0.019 || h2PointDistance(p, t.B) < 0.062) return brass;
            if(edge < 0.032) return vec3(0.037, 0.022, 0.012);
            float seed = fract(3.95*radius + 0.37*row);
            float a = 5.0*seed;
            vec2 grain = mat2(cos(a), sin(a), -sin(a), cos(a))*floorPoint;
            vec3 stone = marbleColor(vec3(0.74*grain, seed*7.0), 0.040, 1.35);
            if(mod(crossings + row, 2.0) < 0.5) return stone*vec3(1.0, 0.96, 0.89);
            vec3 pigment = seed > 0.76 ? vec3(0.205, 0.030, 0.016) : green;
            return pigment*(0.45 + stone) + 0.33*pow(1.0 - stone.r, 3.0);
        }
    `;

    return scene({
        objects: [
            solid('lintel', {
                at: [-5.4, 6, 0],
                shape: lib.box({halfSize: [0.55, 0.4, 8]}),
                material: arch,
            }),
        ],
        lights: [
            sphereLight({
                at: [-19, 13, -8],
                radius: 0.67,
                power: 2350,
                color: [1, 0.81, 0.57],
            }),
        ],
        environment: [
            trace.halfSpace('floor', {
                normal: [0, 1, 0],
                material: gloss({
                    diffuse: glsl`mosaicStone(q.xz)`,
                    gloss: 0.11,
                    roughness: polish,
                }),
            }),
            ...[-7, -4, -1, 2, 5].map((z, i) => trace.box('pier' + i, {
                at: [-5.4, 3, z],
                halfSize: [0.45, 3, 0.31],
                material: arch,
            })),
        ],
        sky: {type: 'gradient', top: [0.28, 0.39, 0.54], bottom: [0.055, 0.07, 0.11]},
        glsl: [mosaicStone],
    });
}
