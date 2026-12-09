let uiParams = {
    aperture: 0,
    focalLength: 14.92,
    exposure: 1,
    focusHelp: false,
    fov: 36,
    scratch1: 0.5,
    scratch2: 0.5,
    scratch3: 0.5,
    scratch4: 0.5,
}

export {uiParams};

let position = [-16.5, 9.0, 21.0];

let facing = [0.8100377389035106, 0.15664458153457878, -0.5650675504997376, -0.02716274776054038, 0.9726473942724095, 0.23069293779628824, 0.5857482792855832, -0.17152119837163077, 0.7921359932631443];

let location = { position: position, facing: facing };

export {location};

export const values = {
    lightPower: 22,
    roomLight: 0,
    floorColor: [0.55, 0.55, 0.55],
    warmColor: [0.015, 0.015, 0.015],
    coolColor: [0.015, 0.015, 0.015],
    wallColor: [0.015, 0.015, 0.015],
};

export default {uiParams: uiParams, location: location, values: values};
