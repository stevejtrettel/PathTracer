let uiParams = {
    aperture: 0,
    focalLength: 10,
    exposure: 1,
    fov: 72,
}

export {uiParams};

//world camera = position + CAMERA_OFFSET(-2,0,6). Aim by flying + Save to Scene.
let position = [0.7, 3.4, 13.5];

let facing = [
    1.0,  0.0,    0.0,
    0.0,  0.981,  0.196,
    0.0, -0.196,  0.981,
];

let location = { position: position, facing: facing };

export {location};

export const values = {
    erosion: 0.85,
    gain: 0.5,
    blend: 0.15,
    detail: 6,
    lampPower: 30,
    roomLight: 1,
    floorColor: [0.55, 0.54, 0.52],
    warmColor: [0.5, 0.36, 0.3],
    coolColor: [0.3, 0.35, 0.5],
    wallColor: [0.44, 0.44, 0.44],
};

export default {uiParams: uiParams, location: location, values: values};
