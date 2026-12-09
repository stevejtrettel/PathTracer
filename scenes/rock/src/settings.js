let uiParams = {
    aperture: 0,
    focalLength: 10,
    exposure: 1,
    focusHelp: false,
    fov: 60,
    scratch1: 0.5,
    scratch2: 0.5,
    scratch3: 0.5,
    scratch4: 0.5,
}

export {uiParams};

//world camera = position + CAMERA_OFFSET(-2,0,6). Aim by flying + Save to Scene.
let position = [2.0, 3.2, 3.0];

let facing = [
    1.0,  0.0,    0.0,
    0.0,  0.981,  0.196,
    0.0, -0.196,  0.981,
];

let location = { position: position, facing: facing };

export {location};

export const values = {
    rockAmp: 0.28,
    rockFreq: 2.2,
    tintDepth: 1,
    lampPower: 25,
    roomLight: 1.1,
    floorColor: [0.58, 0.58, 0.58],
    warmColor: [0.52, 0.34, 0.28],
    coolColor: [0.28, 0.34, 0.52],
    wallColor: [0.44, 0.44, 0.44],
};

export default {uiParams: uiParams, location: location, values: values};
