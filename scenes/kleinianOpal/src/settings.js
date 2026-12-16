import {orbitView} from '../../../js/Camera.js';

const camera = orbitView({
    target: [-2.5084257,-0.031294,0], distance: 1.5247455,
    azimuth: 56.79755, elevation: 1.73492,
});

// Roll about the optical axis to put the opposed curls on a diagonal.
const roll = 29.598 * Math.PI / 180;
for(let i=0; i<9; i+=3){
    const [u,v] = camera.facing.slice(i,i+2);
    camera.facing[i] = u*Math.cos(roll) + v*Math.sin(roll);
    camera.facing[i+1] = v*Math.cos(roll) - u*Math.sin(roll);
}

export default {
    camera, aspect:16/9,
    uiParams: {fov:34, focalLength:0.394, aperture:0.0042, exposure:1, maxBounces:8},
};
