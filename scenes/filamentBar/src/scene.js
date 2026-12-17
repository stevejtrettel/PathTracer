// Two suspended lamps and a third bare filament behind the camera
// side of the bar, visible in reflection.
import {scene, solid, lib} from '../../../js/scenegen/index.js';
import {glass, metal, light, sphereLight, quadLight} from '../../../js/presets/index.js';
import {barRoom, bottle, tumbler, gin, campari, vermouth, shot} from '../../shared/bar/bar.js';

const bronze = metal({specular: [0.38, 0.22, 0.11], roughness: 0.23});
const filament = (name, at) => solid(name, {
    at,
    shape: lib.torusKnot({
        ringRadius: 0.27,
        orbitRadius: 0.083,
        tubeRadius: 0.024,
        turns: 1,
        twists: 5,
    }).rotate([1, 0, 0], 90).rotate([0, 1, 0], 15),
    material: light({emit: [180, 85, 30]}),
});

function lamp(name, x, y, z){
    const top = y + 1.7;
    const neck = lib.cylinder({radius: 0.39, halfHeight: 0.42, rounding: 0.04});
    return [
        filament(name + 'Loop', [x, y, z]),
        solid(name + 'Bulb', {
            at: [x, y, z],
            shape: lib.ball({radius: 1})
                .union(neck.translate([0, 0.97, 0]), {blend: 0.28})
                .shell({inward: 0.035, outward: 0}),
            material: glass({absorb: [0.03, 0.01, 0.05]}),
        }),
        solid(name + 'Socket', {
            at: [x, top - 0.15, z],
            shape: lib.cylinder({radius: 0.42, halfHeight: 0.15, rounding: 0.03})
                .flute({direction: [0, 1, 0], spacing: 0.065, depth: 0.012}),
            material: bronze,
        }),
        solid(name + 'Cord', {
            at: [x, (22 + top)/2, z],
            shape: lib.cylinder({radius: 0.035, halfHeight: (22 - top)/2, rounding: 0}),
            material: bronze,
        }),
    ];
}

export default scene({
    objects: [
        bottle('gin', 6, -4.5, gin),
        bottle('campari', 3, -9, campari),
        bottle('vermouth', 8, -8, vermouth),
        tumbler('negroni', 2, -3),
        tumbler('secondDrink', 10, -3, shot),
        ...lamp('right', 9, 6, -2),
        ...lamp('left', -1, 5, -6),
        filament('bareLoop', [6, 3.5, 16]),
    ],
    lights: [
        quadLight({name: 'strip', at: [-9, 5, -4], u: [0, 4.8, 0], v: [0, 0, 2], power: 5}),
        quadLight({
            name: 'amber',
            at: [18, 5, -6],
            u: [0, 4.8, 0],
            v: [0, 0, 2],
            power: 9,
            color: [1, 0.53, 0.24],
        }),
        sphereLight({name: 'overhead', at: [0, 17, -5], radius: 3, color: [1, 0.64, 0.37], power: 5}),
    ],
    environment: barRoom(0.48),
});
