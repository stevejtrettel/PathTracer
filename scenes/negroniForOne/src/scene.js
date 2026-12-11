//=====================================================================
// NEGRONIFORONE — a cocktail and its three bottles.
//
// Four vessels, each one object with two regions (its glass and its liquid):
// the mixed negroni in a cocktail glass, and the gin, campari and vermouth
// bottles it came from. The three bottles are one shape called three times,
// each with its own profile, fill line and liquor colour. Colours are raw
// absorb, verbatim from the original (the vec3 reads as its complement).
//=====================================================================

import {scene, object, lib, glsl} from '../../../js/scenegen/index.js';
import {room, sphereLight, glass} from '../../../js/presets/index.js';


//the negroni drink: brown vermouth base + a touch of red campari (raw absorb)
const negroniDrink = glsl`3.0*(vec3(1.0) - vec3(204.0, 142.0, 105.0)/255.0 + 0.25*vec3(0.2, 1.0, 0.6))`;


//a bottle of something: its glass, and the liquid in it up to `fill` of the base's height
const bottle = (name, {at, glassAbsorb, liquidAbsorb, ...dimensions}) => object(name, {
    at,
    shape: lib.filledBottle(dimensions),
    materials: {
        glass:  glass({absorb: glassAbsorb,  ior: 1.5}),
        liquid: glass({absorb: liquidAbsorb, ior: 1.3}),
    },
});


export default scene({
    objects: [

        //the mixed cocktail: a coupe glass, filled a third
        object('negroni', {
            at:    [-1.0, -0.15, -1.2],
            shape: lib.filledCocktailGlass({radius: 1.0, height: 1.0, thickness: 0.1, base: 0.3, level: 1/3}),
            materials: {
                glass:  glass({absorb: glsl`0.1*vec3(0.3, 0.05, 0.2)`, ior: 1.5}),
                liquid: glass({absorb: negroniDrink, ior: 1.2}),
            },
        }),

        //gin: a squat bottle, 60% full
        bottle('gin', {
            at: [2.0, 0.48, 1.0],
            baseRadius: 1.25, baseHeight: 1.5, neckRadius: 0.3, neckHeight: 1.0,
            thickness: 0.1, rounded: 0.1, smoothJoin: 0.3, bump: 1.0, fill: 0.6,
            glassAbsorb:  glsl`0.5*vec3(0.3, 0.05, 0.08)`,
            liquidAbsorb: glsl`vec3(0.1, 0.05, 0.0)`,
        }),

        //campari: a tall thin bottle, half full, deep red
        bottle('campari', {
            at: [3.0, 2.4, -6.0],
            baseRadius: 1.0, baseHeight: 3.5, neckRadius: 0.3, neckHeight: 0.75,
            thickness: 0.02, rounded: 0.1, smoothJoin: 0.5, bump: 0.0, fill: 0.5,
            glassAbsorb:  glsl`0.1*vec3(0.3, 0.05, 0.05)`,
            liquidAbsorb: glsl`2.5*vec3(0.2, 1.0, 0.6)`,
        }),

        //vermouth: a tall bottle with a long neck, brown
        bottle('vermouth', {
            at: [5.0, 1.32, -3.0],
            baseRadius: 0.75, baseHeight: 2.5, neckRadius: 0.3, neckHeight: 2.25,
            thickness: 0.05, rounded: 0.1, smoothJoin: 1.5, bump: 1.0, fill: 0.6,
            glassAbsorb:  glsl`0.5*vec3(0.3, 0.05, 0.08)`,
            liquidAbsorb: glsl`5.0*(vec3(1.0) - vec3(204.0, 142.0, 105.0)/255.0)`,
        }),
    ],

    lights: [
        sphereLight({at: [-7.0, 3.0, 2.0], radius: 0.75, color: [1.0, 1.0, 1.0], power: 200}),
    ],

    environment: room({center: [-5.75, 6.5, -5.0], half: [14.25, 7.5, 15.0], knobs: {roomLight: {value: 0.5}}}),
});
