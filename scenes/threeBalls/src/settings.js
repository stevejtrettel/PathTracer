export default {
    camera: {
        target: [0, 1, 0],
        position: [0, 4, 10],
        facing: [
            1, 0, 0,
            0, 0.9578, 0.2873,
            0, -0.2873, 0.9578,
        ],
    },
    uiParams: {fov: 40, focusDistance: 10.44, exposure: 1},
    scene: {
        sky: {type: 'gradient', top: [0.94, 0.97, 1], bottom: [0.38, 0.29, 0.24]},
    },
};
