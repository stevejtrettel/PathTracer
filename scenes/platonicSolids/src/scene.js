import {scene, solid, knob} from '../../../js/scenegen/index.js';
import {polyhedron, gloss, studio} from '../../../js/presets/index.js';

const radius = knob('circumradius', {
    label: 'Circumradius',
    min: 0.55,
    max: 1.05,
    value: 1,
});
const turn = knob('turn', {
    label: 'Rotation (degrees)',
    min: 0,
    max: 360,
    step: 1,
    value: 298,
});
const porcelain = gloss({diffuse: [0.68, 0.59, 0.46], gloss: 0.08, roughness: 0.25});

// Each unit solid rests on a face. Its center sits one inradius above the floor.
// Scaling about the point of contact keeps it there as the radius changes.
function display(name, shape, inradius, x, z) {
    return solid(name, {
        at: [0, inradius, 0],
        shape,
        material: porcelain,
    })
        .rotateY(turn)
        .scale(radius)
        .translate([x, 0, z]);
}

const tetrahedron = polyhedron('tetrahedron').rotateX(35.26439);
const cube = polyhedron('cube').rotateX(45);
const octahedron = polyhedron('octahedron').rotateY(35.26439).rotateX(90);
const dodecahedron = polyhedron('dodecahedron').rotateX(58.28253);
const icosahedron = polyhedron('icosahedron').rotateY(20.90516).rotateX(90);

// Each pair of duals shares an inradius for a given circumradius.
const squarePair = 1 / Math.sqrt(3);
const pentagonPair = Math.sqrt((5 + 2 * Math.sqrt(5)) / 15);

// Three Archimedean solids in the back row. More named polyhedra are in
// js/presets/polyhedra.js, including truncatedCube and icosidodecahedron.
const bronze = gloss({diffuse: [0.61, 0.27, 0.075], roughness: 0.21});
function cage(name, tilt, faceHeight, x) {
    const edge = 0.037;
    return solid(name, {
        at: [0, faceHeight + edge, 0],
        shape: polyhedron(name, {faces: false, edges: edge}).rotateX(tilt),
        material: bronze,
    })
        .rotateY(turn)
        .scale(0.72)
        .translate([x, 0, -5.28]);
}

export default scene({
    objects: [
        display('tetrahedron', tetrahedron, 1 / 3, -2.05, 1.35),
        display('cube', cube, squarePair, 0, 1.35),
        display('octahedron', octahedron, squarePair, 2.05, 1.35),
        display('dodecahedron', dodecahedron, pentagonPair, -1.26, -1.77),
        display('icosahedron', icosahedron, pentagonPair, 1.26, -1.77),

        cage('truncatedTetrahedron', 35.26439, 0.522233, -2.95),
        cage('cuboctahedron', 45, 0.707107, 0),
        cage('truncatedIcosahedron', 58.28253, 0.939234, 2.95),
    ],
    environment: studio({size: 1.5, color: [0.038, 0.10, 0.14]}),
});
