let uiParams = {
    aperture: 0,
    focalLength: 10,
    exposure: 1,
    focusHelp: false,
    fov: 85,
    scratch1: 0.5,
    scratch2: 0.5,
    scratch3: 0.5,
    scratch4: 0.5,
}

export {uiParams};


//world camera = position + CAMERA_OFFSET(-2,0,6), so this sits at (0,3,6):
//inside the room (interior z in [-10,10]), looking slightly down at the row.
//Aim it by flying + Save to Scene rather than editing these by hand.
let position = [2.0, 3.2, 3.0];

let facing = [
    1.0,  0.0,    0.0,
    0.0,  0.981,  0.196,
    0.0, -0.196,  0.981,
];

let location = {
    position: position,
    facing: facing
};

export {location};


export const values = {
    polish: 0.25,
    lampPower: 30,
    roomLight: 0.35,
    floorColor: [0.62, 0.62, 0.62],
    warmColor: [0.58, 0.32, 0.3],
    coolColor: [0.3, 0.36, 0.58],
    wallColor: [0.43, 0.43, 0.43],
};

export default {uiParams: uiParams, location: location, values: values};
