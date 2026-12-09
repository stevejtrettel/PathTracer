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


//no room: the image sky IS the background, so the pattern behind the two balls
//shows at a glance which one bends light and which one does not.
let sky = {type: 'image', src: '/assets/office.jpg'};

export {sky};


//fly it and Save to Scene
let position = [-3.0126253110828656, 2.818905621714715, 5.780456240995506];

let facing = [
    0.9568508895670248,   0.07337507324132644, -0.2811627175879555,
   -0.020936275243809675, 0.9824872892838259,   0.18514966587744666,
    0.28982416654504506, -0.17127412245416165,  0.9416300374690048,
];

let location = { position: position, facing: facing };

export {location};


export const values = {
    frontTint: [1, 0.72, 0.42],
    backTint: [0.42, 0.72, 1],
    sheetGloss: 0.06,
    ballIOR: 1.5,
};

export default {uiParams: uiParams, location: location, sky: sky, values: values};
