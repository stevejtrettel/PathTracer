import {orbitView} from '../../../js/Camera.js';
export default {
    camera: orbitView({target:[-0.03,-0.135,0],distance:4.20,azimuth:0,elevation:0}),
    aspect:1.25,
    uiParams:{fov:38,focalLength:4.20,aperture:0.003,exposure:1,maxBounces:8},
};
