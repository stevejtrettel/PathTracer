let uiParams = {
    aperture: 0,
    focalLength: 14.92,
    fov: 46,
    exposure: 1,
    maxBounces: 12,
    spectral: false,
    dispersion: 0.2,
    scratch1: 0.5,
    scratch2: 0.5,
    scratch3: 0.5,
    scratch4: 0.5,
    uDebugMode: 0,
    dbgHeatScale: 128,
    dbgFocusBand: 0.1,
}

export {uiParams};


let position = [2.0106401628973307,5.182230388097506,-5.556745003849963];

let facing = [0.9999926448815223,-0.0028640573029763165,0.002550952493301671,-0.0022321336557838177,0.10627645345186723,0.9943341153862889,-0.003118936068683175,-0.9943324960079802,0.10626927881726174]; 

let location = {
position: position,
facing: facing
};

export {location};

export const values = {
    curveRadius: 0.025,
    checkerRadius: 0.08,
    roomLight: 0.5,
    floorColor: [0.1006, 0.1194, 0.1412],
    warmColor: [0.1006, 0.1194, 0.1412],
    coolColor: [0.1006, 0.1194, 0.1412],
    wallColor: [0.1006, 0.1194, 0.1412],
};


export default {uiParams: uiParams, location: location, values: values};