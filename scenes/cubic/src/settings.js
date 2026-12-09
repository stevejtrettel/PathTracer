let uiParams = {
    aperture: 0,
    focalLength: 14.92,
    exposure: 1,
    focusHelp: false,
    fov: 66,
    spectral: false,
    dispersion: 0.2,
    maxBounces: 12,
    scratch1: 0.5,
    scratch2: 0.5,
    scratch3: 0.5,
    scratch4: 0.5,
}

export {uiParams};

//the original art pose, carried over verbatim from the legacy scene
let position = [-0.22434820231330066, 2.695685136141385, -14.131184849491484];

let facing = [-0.9413490868639125, -0.05507316981210375, -0.3329096613607225, -0.16449386728565513, 0.9363206888416046, 0.31023432316972627, 0.2946246158858293, 0.34680039448364935, -0.8904638241389158];

let location = { position: position, facing: facing };

export {location};

export const values = {
    rotation: 0.73,
    roomLight: 0.5,
    floorColor: [0.1006, 0.1194, 0.1412],
    warmColor: [0.1006, 0.1194, 0.1412],
    coolColor: [0.1006, 0.1194, 0.1412],
    wallColor: [0.1006, 0.1194, 0.1412],
};

export default {uiParams: uiParams, location: location, values: values};
