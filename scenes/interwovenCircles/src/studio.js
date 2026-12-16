import {scene, solid, shapes, knob, glsl, trace} from '../../../js/scenegen/index.js';
import {glass, metal, metals, matte, quadLight} from '../../../js/presets/index.js';
import source from './weave.glsl?raw';

const {weave, chamberGlass, sampleWire} = shapes(source);
const width = knob('width', {
    label: 'Wire radius', min: 0.024, max: 0.062, value: 0.053,
});
const overlap = knob('overlap', {
    label: 'Radius beyond incircle', min: 0.095, max: 0.12, value: 0.105,
});
const silver = metal({specular: metals.silver, roughness: 0.21});
const dark = metal({specular: [0.33, 0.36, 0.41], roughness: 0.24});

export function weaveStudio(withDomain = false){
    const pair = knob('pair', {label: 'Reflect across curved side', type: 'bool', value: true});
    const size = 1.5;
    // Keep the glass back against the wall as the sample changes size.
    const place = object => object.scale(size).rotateZ(82)
        .translate([1.48, -0.346 * size, -0.0819 + 0.03995 * size]);
    const wire = silver.where(glsl`partData == 1`, dark);
    const sample = withDomain ? [
        place(solid('domain', {
            shape: chamberGlass({pair}),
            material: glass({ior: 1.51, tint: [0.38, 0.78, 0.84], depth: 0.17, roughness: 0.012}),
        }).translate([0, 0, -0.01595])),
        place(solid('sample', {
            shape: sampleWire({width, overlap, pair}),
            material: wire,
        }).translate([0, 0, 0.068])),
    ] : [];

    return scene({
        objects: [
            solid('rings', {
                shape: weave({width, overlap}),
                material: wire,
            }),
            ...sample,
        ],
        environment: trace.halfSpace('backing', {
            at: [0, 0, -0.082], normal: [0, 0, 1],
            material: matte({diffuse: [0.036, 0.042, 0.055]}),
        }),
        lights: [
            quadLight({
                name: 'window', at: [-1.8, 1.2, 1.35],
                u: [0.6, 0, 0.58], v: [0, 1.55, 0],
                power: 6, color: [1, 0.88, 0.73],
            }),
            quadLight({
                name: 'strip', at: [2.2, 0.15, 0.7],
                u: [0.06, 0, -0.18], v: [0, 1.65, 0],
                power: 7, color: [0.74, 0.87, 1],
            }),
        ],
        sky: {type: 'gradient', top: [0.38, 0.4, 0.45], bottom: [0.015, 0.013, 0.011]},
        march: {epsilon: 0.000013, normalEpsilon: 0.000026, maxSteps: 540},
    });
}
