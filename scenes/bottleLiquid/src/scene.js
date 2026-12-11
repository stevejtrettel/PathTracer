//=====================================================================
// BOTTLELIQUID — a liquor bottle with gin in it.
//
// One object, two regions: the library's filled bottle gives the glass and
// the liquid from one call (the liquid is the bottle's cavity, cut off at the
// fill line). The glass is the first region, so it owns the finish of the
// wall they share; the tracer works out every interface (air to glass, glass
// to gin, gin to air) from the sdfs at each hit. Colours are raw absorb,
// verbatim from the original.
//=====================================================================

import {scene, object, lib, glsl} from '../../../js/scenegen/index.js';
import {room, sphereLight, glass} from '../../../js/presets/index.js';


export default scene({
    objects: [

        object('bottle', {
            at:    [1.0, 0.48, 2.0],
            //filled to 60% of the base's height
            shape: lib.filledBottle({baseRadius: 1.25, baseHeight: 1.5, neckRadius: 0.3, neckHeight: 1.0,
                                     thickness: 0.1, rounded: 0.1, smoothJoin: 0.3, bump: 1.0, fill: 0.6}),
            materials: {
                glass:  glass({absorb: glsl`0.5*vec3(0.3, 0.05, 0.08)`, ior: 1.5}),
                liquid: glass({absorb: glsl`vec3(0.1, 0.05, 0.0)`, ior: 1.3}),
            },
        }),
    ],

    lights: [
        sphereLight({at: [-6.0, 3.0, 0.0], radius: 1.0, color: [0.9, 0.9, 0.9], power: 150}),
    ],

    environment: room({center: [-5.75, 6.5, -5.0], half: [14.25, 7.5, 15.0], knobs: {roomLight: {value: 0.5}}}),
});
