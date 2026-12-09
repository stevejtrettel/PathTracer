let uiParams = {
    aperture: 0,
    focalLength: 13,
    exposure: 1,
    focusHelp: false,
    fov: 40,
    spectral: false,
    dispersion: 0.2,
    maxBounces: 6,
    scratch1: 0.5,
    scratch2: 0.5,
    scratch3: 0.5,
    scratch4: 0.5,
}

export {uiParams};

//CAMERA_OFFSET = (-2,0,6) is added in the shader, so this puts the eye (0, 4.4, 20)
let position = [2, 4.4, 22];

let facing = [1, 0, 0, 0, 1, 0, 0, 0, 1];

let location = { position: position, facing: facing };

export {location};

export const values = {
    solidSize: 1.1,
    coneTop: 0.35,
    rimRound: 0.12,
    tubeRadius: 0.38,
    capRadius: 0.42,
    frameEdge: 0.11,
    hourFlare: 0.8,
    roomLight: 0.5,
    floorColor: [0.1006, 0.1194, 0.1412],
    warmColor: [0.1006, 0.1194, 0.1412],
    coolColor: [0.1006, 0.1194, 0.1412],
    wallColor: [0.1006, 0.1194, 0.1412],
};

export default {uiParams: uiParams, location: location, values: values};
