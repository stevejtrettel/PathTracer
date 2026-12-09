let uiParams = {
    aperture: 0,
    focalLength: 10,
    exposure: 1,
    focusHelp: false,
    fov: 62,
    scratch1: 0.5,
    scratch2: 0.5,
    scratch3: 0.5,
    scratch4: 0.5,
}

export {uiParams};

let position = [0.2986175621846792, 4.505845034725215, 3.702245125666192];

let facing = [0.9836018092297768, 0.02858751826607753, -0.17807367767050886, 0.021827626094020613, 0.9612307403435585, 0.2748800075624779, 0.17902803026010736, -0.274259398412944, 0.9448442976296111];

let location = { position: position, facing: facing };

export {location};

export const values = {
    roomLight: 0.5,
    floorColor: [0.1006, 0.1194, 0.1412],
    warmColor: [0.1006, 0.1194, 0.1412],
    coolColor: [0.1006, 0.1194, 0.1412],
    wallColor: [0.1006, 0.1194, 0.1412],
};

export default {uiParams: uiParams, location: location, values: values};
