import {scene, solid, lib, glsl} from '../../../js/scenegen/index.js';
import {room, sphereLight, glass} from '../../../js/presets/index.js';

// A negroni and the gin, campari and vermouth bottles it came from. Each vessel is one
// object with a glass part and a liquid part. Absorption removes color, so each vec3
// below reads as its complement.

// The mixed drink is the brown vermouth with a touch of red campari.
const negroniDrink = glsl`3.0*(vec3(1.0) - vec3(204.0, 142.0, 105.0)/255.0 + 0.25*vec3(0.2, 1.0, 0.6))`;

// A bottle and its liquid, which fills the base to the fraction fill of its height.
const bottle = (name, {at, glassAbsorb, liquidAbsorb, ...dimensions}) => solid(name, {
    at,
    shape: lib.filledBottle(dimensions),
    materials: {
        glass: glass({absorb: glassAbsorb, ior: 1.5}),
        liquid: glass({absorb: liquidAbsorb, ior: 1.3}),
    },
});

export default scene({
    objects: [
        solid('negroni', {
            at: [-1, -0.15, -1.2],
            shape: lib.filledCocktailGlass({
                radius: 1,
                height: 1,
                thickness: 0.1,
                base: 0.3,
                level: 1/3,
            }),
            materials: {
                glass: glass({absorb: glsl`0.1*vec3(0.3, 0.05, 0.2)`, ior: 1.5}),
                liquid: glass({absorb: negroniDrink, ior: 1.2}),
            },
        }),
        bottle('gin', {
            at: [2, 0.48, 1],
            baseRadius: 1.25,
            baseHeight: 1.5,
            neckRadius: 0.3,
            neckHeight: 1,
            thickness: 0.1,
            rounded: 0.1,
            smoothJoin: 0.3,
            bump: 1,
            fill: 0.6,
            glassAbsorb: glsl`0.5*vec3(0.3, 0.05, 0.08)`,
            liquidAbsorb: glsl`vec3(0.1, 0.05, 0.0)`,
        }),
        bottle('campari', {
            at: [3, 2.4, -6],
            baseRadius: 1,
            baseHeight: 3.5,
            neckRadius: 0.3,
            neckHeight: 0.75,
            thickness: 0.02,
            rounded: 0.1,
            smoothJoin: 0.5,
            bump: 0,
            fill: 0.5,
            glassAbsorb: glsl`0.1*vec3(0.3, 0.05, 0.05)`,
            liquidAbsorb: glsl`2.5*vec3(0.2, 1.0, 0.6)`,
        }),
        bottle('vermouth', {
            at: [5, 1.32, -3],
            baseRadius: 0.75,
            baseHeight: 2.5,
            neckRadius: 0.3,
            neckHeight: 2.25,
            thickness: 0.05,
            rounded: 0.1,
            smoothJoin: 1.5,
            bump: 1,
            fill: 0.6,
            glassAbsorb: glsl`0.5*vec3(0.3, 0.05, 0.08)`,
            liquidAbsorb: glsl`5.0*(vec3(1.0) - vec3(204.0, 142.0, 105.0)/255.0)`,
        }),
    ],
    lights: [
        sphereLight({at: [-7, 3, 2], radius: 0.75, color: [1, 1, 1], power: 200}),
    ],
    environment: room({
        center: [-5.75, 6.5, -5],
        half: [14.25, 7.5, 15],
        knobs: {roomLight: {value: 0.5}},
    }),
});
