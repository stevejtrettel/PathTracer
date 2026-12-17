// The four spherical caps v·u > 1 of the tetrahedral packing.
export const tetrahedralCaps = [
    [1, 1, 1, 1],
    [1, -1, -1, 1],
    [-1, 1, -1, 1],
    [-1, -1, 1, 1],
];

// Reflect one circle in a Descartes quadruple. The same formula works
// on planar bend-centre coordinates and spherical cap coefficients.
export function reflectCircle(circles, slot){
    return circles[slot].map((old, i) => {
        const sum = circles.reduce((total, circle) => total + circle[i], 0);
        return 2*sum - 3*old;
    });
}
