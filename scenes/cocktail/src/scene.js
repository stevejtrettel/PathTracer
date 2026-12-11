//=====================================================================
// COCKTAIL — a glass with a drink in it.
//
// One object, two regions: the library's filled cocktail glass gives the
// glass and the liquid from one evaluation (the liquid is the glass's own
// cavity, cut off at the waterline). The glass is the first region, so it
// owns the finish of the wall the two share; the tracer works out every
// interface (air to glass, glass to liquid, liquid to air) from the sdfs at
// each hit.
//
// The drink's colour keeps its original mixing arithmetic, as an expression.
//=====================================================================

import {scene, object, lib, glsl} from '../../../js/scenegen/index.js';
import {room, sphereLight, glass} from '../../../js/presets/index.js';


export default scene({
    objects: [

        object('cocktail', {
            at:    [-1.0, 0.1, -1.2],
            //the drink fills the glass to a third of its height
            shape: lib.filledCocktailGlass({radius: 1.0, height: 1.0, thickness: 0.1, base: 0.3, level: 1/3}),
            materials: {
                glass:  glass({absorb: glsl`0.1*vec3(0.3, 0.05, 0.2)`, ior: 1.5}),
                liquid: glass({
                    absorb: glsl`3.0*(vec3(1.0) - vec3(204.0, 142.0, 105.0)/255.0 + 0.25*vec3(0.2, 1.0, 0.6))`,
                    ior: 1.2,
                }),
            },
        }),
    ],

    lights: [
        sphereLight({at: [-7.0, 4.0, 2.0], radius: 1.5, color: [0.9, 0.9, 0.9], power: 100}),
    ],

    environment: room({center: [-5.75, 6.5, -5.0], half: [14.25, 7.5, 15.0]}),
});
