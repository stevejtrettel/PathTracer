import {scene, solid, lib, knob, glsl, trace} from '../../../js/scenegen/index.js';
import {
    metal, metals, glass, hyperbolicPolyhedron, gloss, portraitStudio,
} from '../../../js/presets/index.js';

const wire = knob('wire', {
    label: 'Filament radius',
    min: 0.018,
    max: 0.13,
    value: 0.048,
});
const gold = metal({specular: metals.gold, roughness: 0.17});
const cage = hyperbolicPolyhedron('icosahedron', {faces: false, edges: wire, cutRadius: 0.97});

// The closest point of an ideal edge is its midpoint in the ball model.
const edgeDistance = Math.atanh(Math.sqrt((1 + 1/Math.sqrt(5))/2));
const radius = glsl`tanh(0.5*(${edgeDistance} - ${wire})) - 0.0002`;
const center = [0, 0.772, 0];

const dark = knob('slate', {
    label: 'Dark slate',
    type: 'bool',
    value: true,
});
const stone = gloss({
    diffuse: glsl`(${dark} ? vec3(0.061, 0.075, 0.084) : vec3(0.49, 0.43, 0.35))
        * (0.89 + 0.15*fbm(3.0*q) + 0.075*fbm(90.0*q))`,
    gloss: glsl`${dark} ? 0.022 : 0.016`, roughness: 0.34,
});
const studio = portraitStudio({key: 6, rim: 9, fill: 3});

export default scene({
    ...studio,
    objects: [
        solid('filaments', {
            shape: cage,
            material: gold,
        })
            .rotateY(-20.905).rotateX(-90).rotateY(-7).translate(center),
        solid('amber', {
            at: center,
            shape: lib.ball({radius}),
            material: glass({
                ior: 1.49,
                tint: [0.99, 0.47, 0.065],
                depth: 0.63,
                roughness: 0.012,
            }),
        }),
    ],
    environment: trace.cove('stone', {
        at: [0, 7, 4], halfSize: [10, 7, 10], radius: 2.4, material: stone,
    }),
    march: {epsilon: 0.000023, normalEpsilon: 0.000046, maxSteps: 520},
});
