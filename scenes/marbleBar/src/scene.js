// Two glass marbles on a stone bar, each with a two-colored surface inside.
import {scene, solid, surface, lib, varieties, glsl} from '../../../js/scenegen/index.js';
import {glass, gloss, sphereLight, marble as stone} from '../../../js/presets/index.js';
import {barRoom, bottle, tumbler, gin, polish} from '../../shared/bar/bar.js';

const enamel = rgb => gloss({diffuse: rgb.map(v => 0.7*v/255), gloss: 0.2, roughness: 0.01});

function marble(name, at, shape, front, back){
    return [
        surface(name, {
            at,
            shape,
            clip: lib.ball({radius: 0.975}),
            front: enamel(front),
            back: enamel(back),
        }),
        solid(name + 'Glass', {
            at,
            shape: lib.ball({radius: 1}),
            material: glass({absorb: [0.15, 0.025, 0.04], ior: 1.4}),
        }),
    ];
}

export default scene({
    objects: [
        ...marble('barth', [1, 1.001, 4], varieties.barthSextic({view: 'affine'}).scale(1/4),
            [163, 124, 250], [109, 194, 242]),
        ...marble('gyroid', [-3, 1.001, 2], varieties.gyroid().scale(1/10),
            [250, 124, 163], [255, 194, 130]),
        tumbler('negroni', -1, -1.2),
        bottle('gin', 2, 1, gin),
    ],
    lights: [
        sphereLight({name: 'key', at: [-5, 9, 5], radius: 1.6, power: 34, color: [1, 0.86, 0.72]}),
        sphereLight({name: 'rim', at: [8, 8, -3], radius: 1, power: 62, color: [0.65, 0.83, 1]}),
    ],
    environment: barRoom(0.55, stone({
        point: glsl`p`,
        scale: 5.5,
        width: 0.016,
        pigment: [0.17, 0.23, 0.29],
        gloss: 0.12,
        roughness: polish,
    })),
    march: {epsilon: 0.00012},
});
