import {scene, solid, lib, glsl} from '../../../js/scenegen/index.js';
import {room, sphereLight, glass} from '../../../js/presets/index.js';

// A cocktail glass with a drink in it. The filled glass gives the glass and
// the liquid as two regions of one object. The glass is listed first, so it
// sets the finish of the wall they share.
export default scene({
    objects: [
        solid('cocktail', {
            at: [-1, 0.1, -1.2],
            // The drink fills the glass to a third of its height.
            shape: lib.filledCocktailGlass({
                radius: 1,
                height: 1,
                thickness: 0.1,
                base: 0.3,
                level: 1/3,
            }),
            materials: {
                glass: glass({absorb: glsl`0.1*vec3(0.3, 0.05, 0.2)`, ior: 1.5}),
                liquid: glass({
                    absorb: glsl`3.0*(vec3(1.0) - vec3(204.0, 142.0, 105.0)/255.0 + 0.25*vec3(0.2, 1.0, 0.6))`,
                    ior: 1.2,
                }),
            },
        }),
    ],
    lights: [
        sphereLight({at: [-7, 4, 2], radius: 1.5, color: [0.9, 0.9, 0.9], power: 100}),
    ],
    environment: room({center: [-5.75, 6.5, -5], half: [14.25, 7.5, 15]}),
});
