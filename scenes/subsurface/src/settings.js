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


//this scene has scattering interiors, so the medium walk is compiled in.
//Scenes without them omit this and the whole walk vanishes from the shader.
export const defines = ['SCENE_SUBSURFACE'];


//camera shared with scenes/cocktail and scenes/glassball. Fly it and Save to
//Scene — the three balls sit in a row along x.
let position = [-3.0126253110828656, 2.818905621714715, 5.780456240995506];

let facing = [
    0.9568508895670248,   0.07337507324132644, -0.2811627175879555,
   -0.020936275243809675, 0.9824872892838259,   0.18514966587744666,
    0.28982416654504506, -0.17127412245416165,  0.9416300374690048,
];

let location = { position: position, facing: facing };

export {location};


export const values = {
    waxTint: [0.95, 0.55, 0.28],
    waxDepth: 0.6,
    waxDensity: 0.18,
    waxBlur: 0.8,
    coreTint: [0.22, 0.68, 0.52],
    coreDepth: 0.4,
    coreDensity: 0.12,
    roomLight: 0.5,
    floorColor: [0.1006, 0.1194, 0.1412],
    warmColor: [0.1006, 0.1194, 0.1412],
    coolColor: [0.1006, 0.1194, 0.1412],
    wallColor: [0.1006, 0.1194, 0.1412],
};

export default {uiParams: uiParams, location: location, values: values, defines: defines};
