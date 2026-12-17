import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {hyperbolicTiling, gloss, metal, sphereLight} from '../../../js/presets/index.js';

// Shared lighting and controls for the disk and band examples. The tiles are
// regular polygons. Even valence lets us alternate two colors across edges.
export function tilingStudy(model, sidesAtStart, first, second, accent){
    const sides = knob('tileSides', {
        label: 'Polygon sides',
        type: 'int',
        min: 5,
        max: 14,
        value: sidesAtStart,
    });
    const valence = knob('valence', {
        label: 'Tiles at a vertex',
        type: 'int',
        min: 4,
        max: 10,
        step: 2,
        value: 4,
    });
    const slide = knob('slide', {
        label: 'Shift center',
        min: -2,
        max: 2,
        value: 0,
    });
    const faces = knob('showFaces', {label: 'Fill tiles', type: 'bool', value: true});
    const edges = knob('edgeWidth', {
        label: 'Edges',
        max: 0.13,
        step: 0.002,
        value: 0.026,
    });
    const vertices = knob('vertexSize', {
        label: 'Vertices',
        max: 0.28,
        step: 0.002,
        value: 0.092,
    });
    const relief = knob('relief', {
        label: 'Relief',
        max: 0.03,
        step: 0.001,
        value: 0.006,
    });

    const style = knob('coloring', {
        group: 'Enamel',
        type: 'int',
        label: 'Coloring (0–3)',
        min: 0,
        max: 3,
        value: 1,
    });
    const colorA = knob('firstColor', {
        group: 'Enamel',
        label: 'First',
        type: 'color',
        value: first,
    });
    const colorB = knob('secondColor', {
        group: 'Enamel',
        label: 'Second',
        type: 'color',
        value: second,
    });
    const gem = knob('gemColor', {
        group: 'Enamel',
        label: 'Vertex',
        type: 'color',
        value: accent,
    });
    const metalColor = knob('metalColor', {
        group: 'Enamel',
        label: 'Edge',
        type: 'color',
        value: [0.99, 0.59, 0.16],
    });
    const pearl = gloss({diffuse: gem, gloss: 0.18, roughness: 0.14});
    const gold = metal({specular: metalColor, gloss: 0.68, roughness: 0.21});

    return scene({
        objects: [
            solid(model, {
                shape: hyperbolicTiling([sides, valence], {model, slide, faces, edges, vertices, relief}),
                material: gloss({diffuse: glsl`enamel(tileData)`, gloss: 0.05, roughness: 0.18})
                    .where(glsl`tileData.x == 1.0`, gold)
                    .where(glsl`tileData.x == 2.0`, pearl),
            }),
            solid('backing', {
                at: [0, 0, -0.08],
                shape: lib.halfSpace({normal: [0, 0, 1]}),
                material: gloss({diffuse: [0.009, 0.014, 0.028], gloss: 0.006, roughness: 0.4}),
            }),
        ],
        lights: [
            sphereLight({at: [-2.4, 2, 3], radius: 1.4, power: 2.5}),
        ],
        sky: {type: 'gradient', top: [0.64, 0.74, 0.88], bottom: [0.075, 0.093, 0.15]},
        glsl: [glsl`
            vec3 enamel(vec4 tile){
                float t = 0.0;
                if(${style} == 1) t = ${valence} % 2 == 0 ? tile.y : mod(round(tile.z), 2.0);
                if(${style} == 2) t = 0.5 - 0.5*cos(2.6*tile.z);
                if(${style} == 3) t = tile.w;
                return mix(${colorA}, ${colorB}, t);
            }
        `],
        march: {epsilon: 0.00002, normalEpsilon: 0.00004, maxSteps: 420},
    });
}
