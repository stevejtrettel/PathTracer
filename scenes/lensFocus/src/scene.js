import {scene, solid, lib} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, windowRoom, matte} from '../../../js/presets/index.js';

// Keep the previous shot. Only the lens settings change in settings.js.
// Double-click a bead to bring it into focus.
function bead(name, x, z, material) {
    return solid(name, {
        at: [x, 0.58, z],
        shape: lib.ball({radius: 0.58}),
        material,
    });
}

export default scene({
    objects: [
        bead('frontBead', -1.05, 1.6, gloss({diffuse: [0.57, 0.12, 0.04]})),
        bead('centerBead', 0, 0, metal({specular: metals.brass})),
        bead('backBead', 1.35, -1.6, gloss({diffuse: [0.025, 0.32, 0.28]})),
    ],

    // A second lighting preset. Large rectangular lights imitate windows.
    environment: windowRoom({table: matte({diffuse: [0.35, 0.32, 0.26]})}),
});
