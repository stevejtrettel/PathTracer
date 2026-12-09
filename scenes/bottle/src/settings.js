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

let position = [-2.920570474892029, 5.440804593985878, 10.275012381895698];

let facing = [0.8333690207748797, 0.06840206413805923, -0.5484680782271459, 0.06646440183394467, 0.9727101064037655, 0.222300544733267, 0.5487062588502066, -0.22171199002647812, 0.8060801665944561];

let location = { position: position, facing: facing };

export {location};

export const values = {
    sssScatter: 0.73,
    sssDensity: 0.84,
    roomLight: 0.5,
    floorColor: [0.1006, 0.1194, 0.1412],
    warmColor: [0.1006, 0.1194, 0.1412],
    coolColor: [0.1006, 0.1194, 0.1412],
    wallColor: [0.1006, 0.1194, 0.1412],
};

export default {uiParams: uiParams, location: location, values: values};
