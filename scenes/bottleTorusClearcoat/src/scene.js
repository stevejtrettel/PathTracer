//=====================================================================
// BOTTLETORUSCLEARCOAT — the purple decanter under a clear lacquer.
//
// The lacquer is what it is: a LAYER OF GLASS. Two copies of the same bottle,
// a thin coloured wall nested inside a thicker clear one, exactly as the
// legacy scene built it. The classifier works out the three interfaces
// (air/lacquer, lacquer/colour, and back out) from the two sdfs; there is no
// coat in the material model.
//=====================================================================

import {scene, object, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, subsurface, glass} from '../../../js/presets/index.js';


const sssScatter = knob('sssScatter', {label: 'Scatter', min: 0, max: 1, step: 0.01, value: 0.135424});

//the two walls share everything but their thickness
const bottle = (thickness) => lib.bottleTorus({
    outer: 2.0, inner: 1.2, height: 2.5,
    base: 0.3, flare: 6.0, smoothing: 2.75, thickness,
});


export default scene({
    objects: [

        //declared first: nested regions come before their containers.
        //the dense purple scattering glass (raw absorb, as bottleTorus)
        object('donut', {
            at:       [0.0, 1.0, 0.0],
            shape:    bottle(0.08),
            nestedIn: 'lacquer',
            material: subsurface({absorb: glsl`0.3*vec3(0.3, 0.05, 0.2)`, ior: 1.6,
                                  meanFreePath: glsl`0.02`, scatter: sssScatter})
                          .withSurface({roughness: 0.0}),
        }),

        //the clear layer around it (the legacy values: ior 1.4, a faint sheen)
        object('lacquer', {
            at:       [0.0, 1.0, 0.0],
            shape:    bottle(0.3),
            material: glass({absorb: [0.0, 0.0, 0.0], ior: 1.4}).withSurface({gloss: 0.05}),
        }),
    ],

    lights: [
        sphereLight({at: [-12.0, 8.0, 2.0], radius: 1.5, color: [1.0, 1.0, 1.0], power: 60}),
    ],

    environment: room({
        center: [-5.75, 5.75, -5.0], half: [14.25, 8.25, 15.0],
        knobs: {roomLight: {value: 0.1}},
    }),
});
