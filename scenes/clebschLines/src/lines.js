// Substituting p + t*v into clebschCubic gives four coefficients to set to zero.
// These numerical solutions use the closest point p and a unit direction v.
// Coordinate permutations give three orbits of size 3 and three of size 6.
const seeds = [
    [[-0.2532039, 0.0192314, 0.0192314], [0, 0.7071068, -0.7071068]],
    [[-0.0169134, 0.1373766, 0.1373766], [0, 0.7071068, -0.7071068]],
    [[0.4159506, 0.3538086, 0.3538086], [0, 0.7071068, -0.7071068]],
    [[-0.1192974, 0.0364644, 0.4119606], [0.3123620, 0.9499418, 0.0063719]],
    [[-0.0466437, 0.0530239, 0.0712889], [0.3573371, 0.8460959, -0.3955147]],
    [[-0.0414909, -0.0059636, 0.1088719], [0.9335185, -0.0678811, 0.3520445]],
];

export const lines = seeds.flatMap(([point, direction]) => {
    const orders = ['xyz', 'yzx', 'zxy'];
    if (point[1] !== point[2]) orders.push('xzy', 'zyx', 'yxz');
    return orders.map(order => {
        const permute = v => [...order].map(axis => v['xyz'.indexOf(axis)]);
        return {point: permute(point), dir: permute(direction)};
    });
});
