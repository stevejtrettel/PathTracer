let uiParams = {
    aperture: 0,
    focalLength: 14.92,
    exposure: 1,
    focusHelp: false,
    fov: 42,
}

export {uiParams};


let position = [-7.227914966664514, 3.425884297140259, -1.6402922666599955];

let facing = [
    0.5033094254767588,    0.2018349458086483,  -0.840203711534576,
   -0.022809702559965866,  0.9751028501200707,   0.22057685544210714,
    0.8638051514636849,   -0.09185361363616258,  0.49538225035482514,
];

let location = {
    position: position,
    facing: facing
};

export {location};

export const values = {
    kleinR: 1.89,
    kleinI: 0.1,
    detail: 50,
    sssDensity: 0.557,
    sssScatter: 0.877,
    roomLight: 0.5,
    floorColor: [0.1006, 0.1194, 0.1412],
    warmColor: [0.1006, 0.1194, 0.1412],
    coolColor: [0.1006, 0.1194, 0.1412],
    wallColor: [0.1006, 0.1194, 0.1412],
};

export default {uiParams: uiParams, location: location, values: values};
