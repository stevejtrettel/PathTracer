let uiParams = {
    aperture: 0,
    focalLength: 14.92,
    exposure: 1,
    fov: 42,
};

export {uiParams};


let position = [3.038585716032173, 8.73028383143686, 10.307868207518355];

let facing = [
     0.8441553550729692,  -0.2793228048739361, 0.45758114818990425,
     0.031638454397953965, 0.8780084343052899, 0.4775983642057115,
    -0.53516422218302,    -0.38869005642799676, 0.7500128634424096,
];

let location = { position: position, facing: facing };

export {location};

export const values = {
    sssScatter: 0.877,
    sssDensity: 0.557,
    roomLight: 0.5,
    floorColor: [0.100588, 0.119412, 0.141176],
    wallColor:  [0.100588, 0.119412, 0.141176],
    warmColor:  [0.100588, 0.119412, 0.141176],
    coolColor:  [0.100588, 0.119412, 0.141176],
};

export default {uiParams, location, values};
