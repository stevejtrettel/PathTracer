let uiParams = {
    aperture: 0,
    focalLength: 14.92,
    exposure: 1,
    fov: 69,
};

export {uiParams};


let position = [-9.201976259965927, 0.9895780966324851, 6.722290198259004];

let facing = [
     0.5264804207150101,  0.1340913701289542,  -0.8395462292574694,
    -0.05662908757108964, 0.990821805723144,    0.12274076643171414,
     0.8482991884025193, -0.017077873413257817, 0.5292417530723282,
];

let location = { position: position, facing: facing };

export {location};

export const values = {
    emission: 0.368,
    roomLight: 0.5,
    floorColor: [0.100588, 0.119412, 0.141176],
    wallColor:  [0.100588, 0.119412, 0.141176],
    warmColor:  [0.100588, 0.119412, 0.141176],
    coolColor:  [0.100588, 0.119412, 0.141176],
};

export default {uiParams, location, values};
