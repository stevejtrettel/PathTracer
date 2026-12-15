import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {polyhedron, hypercube, gloss, metal, metals, studio} from '../../../js/presets/index.js';

const turn = knob('turn', {
    label: 'Rotation (degrees)',
    min: 0,
    max: 360,
    step: 1,
    value: 298,
});
const spin = knob('spin', {
    label: '4D spin (degrees)',
    min: -105,
    max: -71,
    step: 1,
    value: -90,
});

const porcelain = gloss({diffuse: [0.76, 0.67, 0.53], roughness: 0.19});
const brass = metal({specular: metals.brass, gloss: 0.78, roughness: 0.19});
const enamel = gloss({diffuse: [0.014, 0.22, 0.28], roughness: 0.18});
const inlay = enamel.where(glsl`partData == POLY_EDGE`, brass);
const frame = brass.where(glsl`partData == POLY_VERTEX`, porcelain);

// The same preset can fill the faces, outline them or leave just the frame.
// js/presets/polyhedra.js lists all 16 names, including the icosidodecahedron.
const outline = {edges: 0.023};
const cage = {faces: false, edges: 0.038, vertices: 0.076};
const tetrahedron = polyhedron('tetrahedron').rotateX(35.26439);
const octahedron = polyhedron('octahedron', cage).rotateY(35.26439).rotateX(90);
const dodecahedron = polyhedron('dodecahedron', outline).rotateX(58.28253);
const cuboctahedron = polyhedron('cuboctahedron', cage).rotateX(45);
const truncatedCube = polyhedron('truncatedCube', outline).rotateX(45);
const truncatedIcosahedron = polyhedron('truncatedIcosahedron', cage).rotateX(58.28253);

// The hypercube spins on the 3-sphere before projection into the scene.
// The other five regular 4-polytopes in js/presets/polytopes.js take the same options.
const bead = gloss({diffuse: [0.75, 0.055, 0.026], roughness: 0.14});
const tesseract = solid('hypercube', {
    shape: hypercube({spinAngle: spin, edgeRad: 0.056, vertexRad: 0.13}),
    clip: lib.ball({radius: 3.4}),
    material: brass.where(glsl`partData == P4_VERTEX`, bead),
})
    .rotateX(-21)
    .scale(0.56)
    .translate([0, 1.43, 2.34]);

// The center sits one face height above the floor, plus any projecting trim.
function display(name, shape, material, x, height, z) {
    return solid(name, {
        at: [x, height, z],
        shape: shape.rotateY(turn),
        material,
    });
}

export default scene({
    objects: [
        display('tetra', tetrahedron, porcelain, -2.97, 1 / 3, 1.76),
        tesseract,
        display('dodeca', dodecahedron, inlay, 2.97, 0.79465 + outline.edges, 1.76),

        display('octa', octahedron, frame, -3.66, 0.57735 + cage.vertices, -2.35),
        display('cutCube', truncatedCube, inlay, -1.22, 0.6786 + outline.edges, -2.35),
        display('cubocta', cuboctahedron, frame, 1.22, 0.70711 + cage.vertices, -2.35),
        display('cutIcosa', truncatedIcosahedron, frame, 3.66, 0.93923 + cage.vertices, -2.35),
    ],
    environment: studio({size: 1.55, color: [0.045, 0.09, 0.14]}),
});
