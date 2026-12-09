let uiParams = {
    aperture: 0,
    focalLength: 14.92,
    exposure: 1,
    focusHelp: false,
    fov: 45,
    scratch1: 0.5,
    scratch2: 0.5,
    scratch3: 0.5,
    scratch4: 0.5,
}

export {uiParams};


//camera shared with the other room scenes. Fly it and Save to Scene.
let position = [-3.0126253110828656, 2.818905621714715, 5.780456240995506];

let facing = [
    0.9568508895670248,   0.07337507324132644, -0.2811627175879555,
   -0.020936275243809675, 0.9824872892838259,   0.18514966587744666,
    0.28982416654504506, -0.17127412245416165,  0.9416300374690048,
];

let location = { position: position, facing: facing };

export {location};


export const values = {
    varScale: 1.1,
    frontColor: [0.85, 0.28, 0.22],
    backColor: [0.9, 0.82, 0.3],
    sheetGloss: 0.3,
    roomLight: 0.6,
    floorColor: [0.28, 0.28, 0.29],
    warmColor: [0.3, 0.2, 0.17],
    coolColor: [0.17, 0.21, 0.3],
    wallColor: [0.22, 0.22, 0.23],
};

export default {uiParams: uiParams, location: location, values: values};
