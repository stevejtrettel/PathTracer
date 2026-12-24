import {scene, surface, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {
    ade, metal, metals, gloss, sphereLight, studio, glass,
} from '../../../js/presets/index.js';

// A common spherical window and two-sided glaze for each comparison.
export function adeStudy(examples, pigment, {plinths = false, stripes = false} = {}){
    const level = knob('levelShift', {
        label: examples[0].fixedLevel == null ? 'Level' : 'Middle level',
        min: -0.25,
        max: 0.25,
        step: 0.001,
        value: 0,
    });
    const radius = knob('linkRadius', {
        label: 'Sphere radius',
        min: 0.4,
        max: 1.06,
        step: 0.005,
        value: 1,
    });
    const width = knob('bandWidth', {
        label: 'Gold band',
        min: 0.01,
        max: 0.1,
        step: 0.001,
        value: 0.035,
    });
    const links = knob('linksOnly', {
        label: 'Links only',
        type: 'bool',
        value: false,
    });

    // A thin spherical shell isolates the link of each singularity.
    const window = lib.ball({radius}).shell({
        inward: glsl`(${links} ? ${width} : 2.0*${radius})`,
        outward: 0,
    });
    // On the E surfaces, follow constant z and trace the fold at x = 0.
    const coordinate = stripes ? glsl`q.z` : glsl`length(q)`;
    const seam = stripes ? glsl`abs(q.x) < 0.016*min(1.0, 2.5*length(q))` : glsl`false`;
    const gold = metal({specular: metals.gold, gloss: 0.63, roughness: 0.2});
    const face = diffuse => gloss({
        diffuse: plinths ? glsl`vec3(${diffuse[0]}, ${diffuse[1]}, ${diffuse[2]})*
            (0.38 + 0.62*smoothstep(0.0, 0.135, abs(fract(8.0*${coordinate} + 0.5) - 0.5)))` : diffuse,
        gloss: plinths ? 0.05 : 0.12,
        roughness: plinths ? 0.25 : 0.145,
    }).where(glsl`${links} || (${seam}) || length(q) >= ${radius} - ${width}`, gold);

    const spacing = plinths ? 2.35 : 2.26;
    const lift = i => plinths && i === 1 ? 0.92 : 0;
    const objects = examples.map((example, i) => {
        const {type, signs, fixedLevel, tilt, yaw, roll = 0, height = 0} = example;
        return surface('study' + i, {
            shape: ade(type, {signs, level: fixedLevel ?? level}),
            clip: window,
            bound: glsl`length(q) - ${radius}`,
            front: face(pigment),
            back: face([0.89, 0.73, 0.51]),
        })
            .rotateZ(yaw)
            .rotateX(tilt)
            .rotateZ(roll)
            .translate([spacing * (i - 1), height + lift(i), 0]);
    });

    const march = {epsilon: 0.00005, maxSteps: 580};
    if(plinths){
        const index = knob('index', {
            label: 'Crystal index',
            min: 1,
            max: 1.5,
            value: 1.145,
        });
        const stone = gloss({diffuse: [0.017, 0.021, 0.028], roughness: 0.22});
        for(let i = 0; i < examples.length; ++i){
            // Raising the center by h adds h/2 to the plinth's center and half-height.
            const x = spacing * (i - 1);
            const h = lift(i);
            objects.push(solid('crystal' + i, {
                at: [x, h, 0],
                shape: lib.ball({radius: 1.1}),
                material: glass({ior: index, roughness: 0.003}),
            }));
            objects.push(solid('plinth' + i, {
                at: [x, -1.195 + h / 2, 0],
                shape: lib.cylinder({
                    radius: 1.12,
                    halfHeight: 0.095 + h / 2,
                    rounding: 0.03,
                }),
                material: stone.where(glsl`abs(abs(q.y) - ${0.035 + h / 2}) < 0.009`, gold),
            }));
        }
        return scene({
            objects,
            environment: studio({floor: -1.29, size: 2, color: [0.31, 0.278, 0.246]}),
            march,
        });
    }

    return scene({
        objects,
        lights: [
            sphereLight({
                name: 'key',
                at: [-3.8, 5, 4],
                radius: 2.8,
                power: 5.2,
                color: [1, 0.93, 0.83],
            }),
            sphereLight({
                name: 'rim',
                at: [3, 4, -3],
                radius: 2.3,
                power: 8,
                color: [0.64, 0.85, 1],
            }),
            sphereLight({
                name: 'fill',
                at: [3, -4, 3],
                radius: 2.3,
                power: 2.3,
            }),
        ],
        sky: {type: 'gradient', top: [0.14, 0.22, 0.31], bottom: [0.016, 0.024, 0.054]},
        march,
    });
}
