let uiParams = {
    aperture: 0,
    focalLength: 14.92,
    exposure: 1,
    focusHelp: false,
    fov: 29,
    spectral: false,
    dispersion: 0.2,
    maxBounces: 8,
    scratch1: 0.5,
    scratch2: 0.5,
    scratch3: 0.5,
    scratch4: 0.5,
}

export {uiParams};

//the legacy pose, carried over verbatim
let position = [-8.370211937396613, 5.615017202998624, 10.662068264791179];

let facing = [0.8020503240461482, 0.1714388601700379, -0.5721223600951921, -0.043670728505207645, 0.9721869879379719, 0.23009851793483949, 0.5956577416345129, -0.15956559061270803, 0.7872297486268782];

let location = { position: position, facing: facing };

export {location};

export const values = {
    spin: -90,
    vertexRad: 0.15,
    edgeRad: 0.05,
    roomLight: 0.5,
    floorColor: [0.1006, 0.1194, 0.1412],
    warmColor: [0.1006, 0.1194, 0.1412],
    coolColor: [0.1006, 0.1194, 0.1412],
    wallColor: [0.1006, 0.1194, 0.1412],
};

export default {uiParams: uiParams, location: location, values: values};
