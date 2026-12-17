export default {
    camera: {
        position: [2.4, 1.2, 5.4],
        facing: [
             0.9138, -0.0809, 0.3980,
             0.0000,  0.9800, 0.1990,
            -0.4061, -0.1819, 0.8956,
        ],
    },

    uiParams: {fov: 47, focusDistance: 6, exposure: 1},

    scene: {
        sky: {type: 'gradient', top: [1, 0.95, 0.84], bottom: [0.32, 0.52, 0.78]},
        knobs: [
            {name: 'ringColor', label: 'Ring color', type: 'color', value: [0.04, 0.34, 0.36]},
        ],
    },
};
