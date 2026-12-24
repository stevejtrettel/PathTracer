import {scene, solid, shapes, knob, glsl} from '../../../js/scenegen/index.js';
import {metal, glass, grid} from '../../../js/presets/index.js';
import {glassStudio} from '../studios/glassStudio.js';
import source from './logarithm.glsl?raw';

const {spiralLog} = shapes(source);
const a = knob('separation', {
    label: 'Half separation',
    min: 0.54,
    max: 1.4,
    value: 0.94,
});
const pitch = knob('pitch', {
    label: 'Rise per radian',
    min: 0.12,
    max: 0.34,
    value: 0.155,
    step: 0.001,
});
const width = knob('width', {
    label: 'Glass half-thickness',
    min: 0.012,
    max: 0.044,
    value: 0.03,
    step: 0.001,
});

export function logarithm(rotate, center){
    const line = knob('inlay', {
        label: 'Grid width',
        min: 0,
        max: 0.06,
        value: 0.014,
        step: 0.001,
    });
    const divisions = knob('divisions', {
        label: 'Intervals per turn',
        type: 'int',
        min: 5,
        max: 20,
        value: 12,
    });
    const tiles = glsl`logCoord(q, ${a}) * (float(${divisions})/(2.0*PI))`;
    const gold = metal({specular: [0.99, 0.68, 0.32], gloss: 0.72, roughness: 0.145});
    // Center the bridge at height zero and bound the finite casting.
    return scene({
        glsl: [glsl`
            // Each turn contains an integer number of cells, so a 2π
            // jump in the principal argument leaves the grid unchanged.
            vec2 logCoord(vec3 p, float a){
                vec2 z = vec2(p.x, -p.z);
                vec2 offset = vec2(a, 0.0);
                float u = log(length(z-offset)/length(z+offset));
                return vec2(u, cArg(vec2(dot(z, z)-a*a, 2.0*a*z.y)));
            }
        `],
        objects: [
            solid('logarithm', {
                shape: spiralLog({a, pitch, width}),
                rotate,
                bound: glsl`length(q) - 2.75`,
                materials: {
                    rim: gold,
                    sheet: glass({
                        ior: 1.46,
                        tint: [0.025, 0.65, 0.7],
                        depth: 0.195,
                        roughness: 0.004,
                    })
                        .where(grid(tiles, {width: line}), gold),
                },
            }),
        ],
        environment: glassStudio({glow: [0.47, 0.2, 0.078], center}),
        march: {epsilon: 0.000045, maxSteps: 680},
    });
}
