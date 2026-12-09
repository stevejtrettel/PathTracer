let uiParams = {
    aperture: 0,
    focalLength: 16,
    exposure: 1.2,
    focusHelp: false,
    fov: 45,
    scratch1: 0.5,
    scratch2: 0.5,
    scratch3: 0.5,
    scratch4: 0.5,
}

export {uiParams};

//a raised three-quarter view from off the corner of the block, the whole
//skyline in frame. eye(14, 7, 22) -> target(0, 1.5, 0)
//position = eye - CAMERA_OFFSET(-2,0,6); facing rows = [right | up | -forward]
let position = [16.0, 7.0, 16.0];

let facing = [
    0.8437, -0.1108,  0.5253,
    0.0000,  0.9785,  0.2064,
   -0.5368, -0.1741,  0.8255,
];

let location = { position: position, facing: facing };

export {location};

export const values = {
    towerHeight: 3.2,
    districtSize: 0.13,
    cellJitter: 0.55,
    heightPower: 2.2,
    citySeed: 3,
    paletteShift: 0.12,
    barRough: 0.28,
    lampPower: 1,
    lampChance: 0.03,
    metalChance: 0.18,
};

export default {uiParams: uiParams, location: location, values: values};
