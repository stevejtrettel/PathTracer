let uiParams = {
    aperture: 0,
    focalLength: 7.5,
    exposure: 1,
    fov: 38,
};

export {uiParams};


//looking slightly down and off-axis at the glass gyroid cube at [0, 1.75, 0]
let position = [5.5, 5.2, 8.2];

let facing = [
     0.8305, -0.1846,  0.5254,
     0.0,     0.9436,  0.3312,
    -0.5570, -0.2751,  0.7836,
];

let location = { position: position, facing: facing };

export {location};

export const values = {
    gyroidScale: 3.2,
    thickness: 0.06,
    ior: 1.5,
    roomLight: 0.4,
};

export default {uiParams, location, values};
