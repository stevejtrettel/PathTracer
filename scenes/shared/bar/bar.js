import {solid, lib, trace, shapes, knob, glsl} from '../../../js/scenegen/index.js';
import {
    glass, metal, metals, walnut, light, matte, sphereLight, quadLight,
} from '../../../js/presets/index.js';
import source from './cutTumbler.glsl?raw';

const {cutTumbler} = shapes(source);
const cut = knob('facetDepth', {
    label: 'Tumbler cut',
    min: 0,
    max: 0.06,
    step: 0.001,
    value: 0.018,
});
export const polish = knob('polish', {
    label: 'Counter roughness',
    min: 0.02,
    max: 0.5,
    value: 0.14,
});

const brownAbsorb = [1 - 204/255, 1 - 142/255, 1 - 105/255];
const redAbsorb = [0.2, 1, 0.6];
const mix = strength => brownAbsorb.map((v, i) => strength * (v + redAbsorb[i]/4));

export function tumbler(name, x, z, {radius = 1, height = 1, base = 0.3, level = 1/3,
                                    absorb = mix(3), ior = 1.2} = {}){
    return solid(name, {
        at: [x, height + 0.101, z],
        shape: cutTumbler({radius, height, base, level, cut}),
        materials: {
            glass: glass({absorb: [0.03, 0.005, 0.02]}),
            liquid: glass({absorb, ior}),
        },
    });
}

export function bottle(name, x, z, {baseHeight, baseRadius, neckHeight, neckRadius = 0.3,
                                    thickness = 0.06, smoothJoin = 0.5, bump = 0, fill,
                                    tint = [0.03, 0.005, 0.005], absorb}){
    // The base, rounding and glass thickness all contribute to the height above y = 0.
    const rounded = 0.1;
    // Paint only the outer neck. The cavity stays clear all the way to the lip.
    const collar = glsl`abs(q.y - ${baseHeight + neckHeight}) / ${neckHeight}`;
    const outside = glsl`length(q.xz) > ${neckRadius}`;
    const foil = metal({specular: metals.gold, roughness: 0.24});
    const neck = glass({absorb: tint})
        .where(glsl`${outside} && (${collar} < 0.15 || abs(${collar} - 0.23) < 0.024)`, foil);
    return solid(name, {
        at: [x, baseHeight + rounded + thickness + 0.001, z],
        shape: lib.filledBottle({baseHeight, baseRadius, neckHeight, neckRadius,
            thickness, rounded, smoothJoin, bump, fill}),
        materials: {
            glass: neck,
            liquid: glass({absorb, ior: 1.3}),
        },
    });
}

export const gin = {baseRadius: 1.25, baseHeight: 1.5, neckHeight: 1, thickness: 0.1,
    bump: 1, fill: 0, tint: [0.15, 0.025, 0.04], absorb: [0.1, 0.05, 0]};
export const campari = {baseRadius: 1, baseHeight: 3.5, neckHeight: 0.75, fill: 0.5,
    absorb: redAbsorb.map(v => 2.5*v)};
export const vermouth = {baseRadius: 0.6, baseHeight: 2.5, neckRadius: 0.2, neckHeight: 2,
    smoothJoin: 1.25, fill: 0.6, absorb: brownAbsorb.map(v => 5*v)};
export const shot = {radius: 0.5, base: 0.4, ior: 1.3, absorb: [0.05, 0.02, 0]};

const counter = walnut({
    point: glsl`p`,
    scale: 3.5,
    gloss: 0.14,
    roughness: polish,
    pigment: [0.8, 0.91, 1],
});

export function barRoom(power = 0.32, floor = counter){
    const ceiling = knob('roomLight', {
        label: 'Room light',
        min: 0,
        max: 2,
        value: power,
    });
    const bounds = {at: [0, 11, 0], halfSize: [21, 11, 24]};
    const overhead = trace.roomPanel('ceiling', {
        ...bounds,
        outward: [0, 1, 0],
        material: light({emit: glsl`vec3(${ceiling})`}),
    });
    const walls = trace.room('room', {
        ...bounds,
        material: matte({diffuse: [0.036, 0.054, 0.075]})
            .where(glsl`faceData == ROOM_RIGHT`, matte({diffuse: [0.09, 0.15, 0.21]}))
            .where(glsl`faceData == ROOM_LEFT`, matte({diffuse: [0.24, 0.14, 0.09]}))
            .where(glsl`faceData == ROOM_FLOOR`, floor),
    });
    return {environment: walls, lights: [overhead]};
}

export const winterLights = () => [
    quadLight({name: 'strip', at: [-17, 5, -5], u: [0, 4.8, 0], v: [0, 0, 3], power: 7}),
    sphereLight({
        name: 'key',
        at: [15, 4.7, -5],
        radius: 2,
        color: [1, 197/255, 143/255],
        power: 50,
    }),
    sphereLight({
        name: 'overhead',
        at: [0, 17, -5],
        radius: 3,
        color: [1, 147/255, 41/255],
        power: 3,
    }),
];
