import {scene, solid, shapes, glsl, knob, lit} from '../../../js/scenegen/index.js';
import {metal, glass} from '../../../js/presets/index.js';
import {glassStudio} from '../studios/glassStudio.js';
import source from './complexSheets.glsl?raw';

const {rootGlass} = shapes(source);

export function complexSheets({
    order,
    power = 1,
    imaginary = false,
    extent,
    height,
    rotate,
    tint,
    spacing,
    center,
    radial = false,
    inlay = 0.015,
}){
    if(imaginary && order !== 3) throw new Error('The imaginary projection requires cube roots.');
    const rise = knob('rise', {
        label: 'Height scale',
        min: 0.35,
        max: 1.2,
        value: height,
    });
    const radius = extent === undefined
        ? (power === 5 ? 1.29 : power > 1 ? 1.52 : 1.8)
        : knob('extent', {
            label: 'Radius in z',
            min: 1.52,
            max: 7.5,
            value: extent,
        });
    const width = knob('glassWidth', {
        label: 'Glass half-thickness',
        min: 0.018,
        max: 0.044,
        value: 0.034,
        step: 0.001,
    });
    const step = knob('spacing', {
        label: 'Grid spacing',
        min: 0.16,
        max: 0.75,
        value: spacing,
    });
    const line = knob('inlay', {
        label: 'Grid width',
        min: 0,
        max: 0.08,
        value: inlay,
        step: 0.001,
    });
    const input = knob('inputGrid', {
        label: 'Use input z',
        type: 'bool',
        value: false,
    });
    const polar = knob('polarGrid', {
        label: 'Polar grid',
        type: 'bool',
        value: radial,
    });
    const offset = power === 5
        ? knob('offsetGrid', {
            label: 'Offset rectangular grid',
            type: 'bool',
            value: false,
        })
        : glsl`false`;
    const polynomial = glsl([lit('int', power)]);
    const degree = order === 2 ? glsl`2` : glsl`3`;
    const project = imaginary ? glsl`true` : glsl`false`;
    const tile = glsl`(${input}
        ? vec2(q.x, -q.z)
        : sheetCoord(q, ${degree}, ${polynomial}, ${project}, ${rise}))`;
    const gold = metal({specular: [0.98, 0.68, 0.32], gloss: 0.69, roughness: 0.155});
    const crystal = glass({ior: 1.43, tint, depth: 0.23, roughness: 0.008});
    return scene({
        objects: [
            solid('sheets', {
                shape: rootGlass({order, power, imaginary: project, rise, width, radius}),
                rotate,
                bound: extent === undefined ? glsl`length(q) - 3.25` : glsl`length(q) - 9.2`,
                materials: {
                    trim: gold,
                    crystal: crystal.where(glsl`inlayAt(${tile}, q.xz)`, gold),
                },
            }),
        ],
        environment: glassStudio({glow: [0.47, 0.2, 0.078], center}),
        glsl: [glsl`
            bool inlayAt(vec2 w, vec2 z){
                float stroke = ${line};
                if(!${input} && ${polynomial} == 5){
                    // |dw/dz| = 5|z|⁴/(2|w|). Taper the inlay in w so
                    // the ten rays stay fine in z near the critical point.
                    float r2 = dot(z, z);
                    stroke *= min(1.0, 2.5*r2*r2/max(0.001, length(w)));
                }
                // Keep the widths of the angular spokes uniform in the
                // coordinate plane. The grid agrees at conjugate values.
                vec2 cell = w / ${step};
                if(${polar}){
                    float r = length(cell);
                    float angle = cArg(w) * 12.0 / PI;
                    float spoke = abs(fract(angle + 0.5) - 0.5)*r*PI/12.0;
                    return min(abs(fract(r + 0.5) - 0.5), spoke) < stroke;
                }
                if(${offset} && !${input}) cell.x += 0.5;
                return any(lessThan(abs(fract(cell + 0.5) - 0.5), vec2(stroke)));
            }
        `],
        march: {epsilon: 0.000045, maxSteps: 700},
    });
}
