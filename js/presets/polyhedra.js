// Wythoff seeds. The three weights give distances to the mirrors.
// Zero puts the seed on a mirror. Equal nonzero weights give equal edges.
import {lib, glsl, take, fail} from '../scenegen/index.js';

const seeds = {
    tetrahedron:              [3, [1, 0, 0]],
    truncatedTetrahedron:     [3, [1, 1, 0]],

    cube:                     [4, [1, 0, 0]],
    octahedron:               [4, [0, 0, 1]],
    cuboctahedron:            [4, [0, 1, 0]],
    truncatedCube:            [4, [1, 1, 0]],
    truncatedOctahedron:      [4, [0, 1, 1]],
    rhombicuboctahedron:      [4, [1, 0, 1]],
    truncatedCuboctahedron:   [4, [1, 1, 1]],

    dodecahedron:             [5, [1, 0, 0]],
    icosahedron:              [5, [0, 0, 1]],
    icosidodecahedron:        [5, [0, 1, 0]],
    truncatedDodecahedron:    [5, [1, 1, 0]],
    truncatedIcosahedron:     [5, [0, 1, 1]],
    rhombicosidodecahedron:   [5, [1, 0, 1]],
    truncatedIcosidodecahedron: [5, [1, 1, 1]],
};

function radius(where, name, value, defaultRadius){
    if(value === true) return defaultRadius;
    if(value === false) return 0;
    if(value?.__knob && value.min >= 0 && ['float', 'int'].includes(value.type)) return value;
    if(Number.isFinite(value) && value >= 0) return value;
    fail(`${where}: ${name} needs a boolean or a nonnegative radius`);
}

export function polyhedron(name, options){
    if(!Object.hasOwn(seeds, name)) fail(`polyhedron(): unknown figure '${name}'. Try ${Object.keys(seeds).join(', ')}`);
    const [group, weights] = seeds[name];
    const parts = take('polyhedron()', options, {size: 1, faces: true, edges: false, vertices: false});
    return wythoff({group, weights, ...parts});
}

export function wythoff(options){
    const {group, weights, size, faces, edges, vertices} = take('wythoff()', options, {
        group: 5, weights: [1, 0, 0], size: 1, faces: true, edges: false, vertices: false,
    });
    if(![3, 4, 5].includes(group)) fail('wythoff(): group must be 3, 4 or 5');
    if(!Array.isArray(weights) || weights.length !== 3 ||
       !weights.every(x => Number.isFinite(x) && x >= 0) || !weights.some(x => x > 0)){
        fail('wythoff(): give three nonnegative weights, at least one positive');
    }
    if(!(size?.__knob ? size.min > 0 : Number.isFinite(size) && size > 0)) fail('wythoff(): size must be positive');
    const parts = polyParts('wythoff()', faces, edges, vertices);
    return lib.reflectionPolyhedron({group, weights, size, parts});
}

function polyParts(where, faces, edges, vertices){
    if(typeof faces !== 'boolean') fail(`${where}: faces must be true or false`);
    const e = radius(where, 'edges', edges, 0.025);
    const v = radius(where, 'vertices', vertices, 0.055);
    if(!faces && !(e?.min ?? e) && !(v?.min ?? v)) fail(`${where}: enable faces, edges or vertices`);
    return glsl`vec3(${faces ? 1 : 0}, ${e}, ${v})`;
}

// The limiting Klein inradius is the Euclidean inradius/circumradius
// ratio. A solid and its dual have the same ratio.
const ratios = {
    tetrahedron: 1/3,
    cube: 1/Math.sqrt(3),
    octahedron: 1/Math.sqrt(3),
    dodecahedron: Math.sqrt((5 + 2*Math.sqrt(5))/15),
    icosahedron: Math.sqrt((5 + 2*Math.sqrt(5))/15),
};

export function hyperbolicPolyhedron(name, options){
    if(!Object.hasOwn(ratios, name)) fail('hyperbolicPolyhedron(): choose a Platonic solid');
    const {inradius, cutRadius, faces, edges, vertices} = take('hyperbolicPolyhedron()', options, {
        inradius: 'ideal', cutRadius: 0.98, faces: true, edges: false, vertices: false,
    });
    const [group, weights] = seeds[name];
    const limit = Math.atanh(ratios[name]);
    const ideal = inradius === 'ideal';
    if(ideal && vertices) fail('hyperbolicPolyhedron(): ideal vertices lie at infinity. Use a finite inradius for vertex balls.');
    if(!ideal && !inRange(inradius, limit)){
        fail(`hyperbolicPolyhedron(): inradius must be positive and below ${limit}, or 'ideal'`);
    }
    if(!inRange(cutRadius, 1)) fail('hyperbolicPolyhedron(): cutRadius must lie strictly between 0 and 1');
    return lib.hypPolyhedron({
        group, dual: weights[2], inradius: ideal ? -1 : inradius, cutRadius,
        parts: polyParts('hyperbolicPolyhedron()', faces, edges, vertices),
    });
}

function inRange(x, limit){
    if(x?.__knob) return x.type === 'float' && x.min > 0 && x.max < limit;
    return Number.isFinite(x) && x > 0 && x < limit;
}
