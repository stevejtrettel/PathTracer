let uiParams = {
    aperture: 0,
    focalLength: 10.3,
    exposure: 1,
    focusHelp: false,
    fov: 24,
    spectral: false,
    dispersion: 0.2,
    maxBounces: 16,
    scratch1: 0.5,
    scratch2: 0.5,
    scratch3: 0.5,
    scratch4: 0.5,
}

export {uiParams};

//the legacy eye, re-aimed at the gasket (it sat off-centre and small at fov 42)
let position = [-7.227914966664514, 3.425884297140259, -1.6402922666599955];

let facing = [0.4272, 0.1422, -0.8929, 0, 0.9875, 0.1573, 0.9042, -0.0672, 0.4219];

let location = { position: position, facing: facing };

export {location};

export const values = {
    foldOffset: 0.5,
    roomLight: 0.5,
    floorColor: [0.1006, 0.1194, 0.1412],
    warmColor: [0.1006, 0.1194, 0.1412],
    coolColor: [0.1006, 0.1194, 0.1412],
    wallColor: [0.1006, 0.1194, 0.1412],
};

export default {uiParams: uiParams, location: location, values: values};
