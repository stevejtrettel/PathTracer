// Shape-library regressions. Keep the API assertions independent of scene snapshots.
import assert from 'node:assert/strict';
import {emit, scene, solid, surface, lib, profile, honeycomb, knob, glsl, material, variety, varieties, formulas} from '../../js/scenegen/index.js';
import {ade, juliaCutout, mandelbrotCutout, juliaStack, mandelbrot, diverging, curvature, milnor, checker, grid, isoline, isolines, colorRamp, cosinePalette, pointCloudDistance} from '../../js/presets/index.js';
import {proceduralColor, lapis, marble, apollonianPacking, descartesSeed, hyperbolicTiling, polyhedron, wythoff, hyperbolicPolyhedron, matte} from '../../js/presets/index.js';

const clay  = () => matte({diffuse: [0.7, 0.7, 0.7]});
const ball  = (name, more = {}) => solid(name, {at: [0, 1, 0], shape: lib.ball({radius: 1}), material: clay(), ...more});
const one   = (shape, more = {}) => scene({objects: [solid('a', {at: [0, 1, 0], shape, material: clay(), ...more})]});
const pint  = () => lib.filledPint({height: 2, base: 0.75, flare: 1.5, thickness: 0.01, level: 1});
const ball2 = () => lib.ball({radius: 2});

//the generated text is compared with every run of spaces as one, so a case
//does not depend on how far the = signs of a material were moved to line up
const flat  = (text) => text.replace(/\s+/g, ' ');
const has   = (text, piece) => flat(text).includes(flat(piece)) ? null : `missing: ${piece}`;
const count = (text, piece) => flat(text).split(flat(piece)).length - 1;

const refuses = (name, build, message) => ({name, build, throws: message});
const accepts = (name, build) => ({name, build, check: () => null});
const writes  = (name, build, check) => ({name, build, check});


const testColor = glsl`
    // vec3 example(vec3 ignored){ }
    vec3 testColor(vec3 q, float rings){ return vec3(sin(q.x*rings)); }
`;

const cases = [
    refuses('missing recipe argument', () => proceduralColor(testColor), /needs rings/),
    refuses('unknown recipe option', () => marble({fold: 1}), /no key 'fold'/),
    refuses('invalid recipe scale', () => marble({scale: 0}), /scale must be positive/),
    refuses('unsafe scale slider', () => marble({scale: knob('size', {min:-1,max:2,value:1})}), /scale must be positive/),
    refuses('scalar recipe', () => proceduralColor('float bump(vec3 q){return q.x;}'), /one vec3 function/),
    refuses('reserved recipe argument', () => proceduralColor('vec3 dye(vec3 q, float pigment){return q*pigment;}'), /already a finish option/),
    writes('call the shared recipe for both objects', () => scene({objects: [
        ball('first', {material: marble()}), ball('second', {material: marble({width: 0.12})}),
    ]}), g => count(g, 'marbleColor(') !== 2 || g.includes('vec3 marbleColor(') ? 'wrong recipe definitions' : null),
    writes('lapis aligns pyrite and stone', () => one(ball2(), {
        material: lapis({scale: 2, offset: [1,0,0], flecks: 0.7, calcite: 0.03}),
    }), g => has(g, 'lapisPyrite((q - vec3(1.0, 0.0, 0.0)) / 2.0, 0.7)')
          ?? has(g, 'lapisColor(patternPoint, 0.03)')),
    writes('custom recipe casts int control', () => one(ball2(), {material: matte({diffuse: proceduralColor(testColor, {
        rings: knob('layers', {type:'int', min:1, max:8, value:3}),
    })})}), g => has(g,'float(ptKnob_layers)') ?? has(g, 'vec3 testColor(vec3 q, float rings)')),

    refuses('bad palette extent', () => diverging(curvature.mean, {extent: 0}), /extent must be positive/),
    refuses('missing menu label', () => knob('menu', {type:'int', choices:['A'], value:0}), /one label per integer/),
    accepts('labeled integer', () => one(varieties.schwarzP(), {
        material: matte({diffuse: diverging(curvature.shapeIndex, {
            extent: knob('contrast', {type:'int', min:1, max:2, value:1, choices:['High','Low']}),
        })}),
    })),
    refuses('flat Mandelbrot cutout', () => mandelbrotCutout({halfDepth: 0}), /halfDepth must be positive/),
    refuses('Julia cutout missing c', () => juliaCutout(), /needs c/),
    writes('Julia cutout shares its half depth with its bound', () => one(juliaCutout({c: [0,1], halfDepth: 0.1})),
        g => has(g, 'juliaCutoutDistance(q, vec2(0.0, 1.0), 12, 0.1)')
          ?? has(g, 'juliaCutoutBound(q, vec2(0.0, 1.0), 0.1)')),
    refuses('fractional orbit budget', () => mandelbrot([0,0], 2.5), /positive integer/),
    refuses('zero Julia iterations', () => juliaStack({center: [0,0], slope: [1,0], iterations: 0}), /positive integer/),
    writes('Julia parameter follows the local height', () => one(
        juliaStack({center: [0,0], slope: [0,1]}),
        {material: matte({diffuse: glsl`vec3(parameterData, 0.0)`})}),
        g => has(g, 'vec2 parameterData = juliaStackParameterData(q, vec2(0.0), vec2(0.0, 1.0))')),


    writes('unused curvature adds no second derivatives', () => one(variety('z-x*y')),
        g => g.includes('SurfaceGeometry') ? 'unexpected second-order library' : null),
    writes('color alone requests a Hessian', () => one(variety('x^2+y^2+z^2-1'), {
        material: matte({diffuse: glsl`vec3(${curvature.mean})`}),
    }), g => has(g, 'SurfaceGeometry geometryData = implicitGeometry(data2_a(q), 1.0)')
        ?? has(g, 'mat4 data2_a(vec3 p)')),
    writes('one jet shared by both faces and the filter', () => {
        const paint = matte({diffuse: glsl`vec3(${curvature.kMin})`});
        return scene({objects: [surface('sheet', {
            shape: varieties.schwarzP().scale(0.5), front: paint, back: paint,
            clip: ball2(), keep: curvature.negative,
        })]});
    }, g => has(g, 'implicitGeometry(data2_sheet(q/0.5), (1.0/0.5))')
        ?? has(g, 'geometryData.K < 0.0')
        ?? (count(g, 'mat4 data2_sheet(vec3 p)') === 1 ? null : 'expected one jet')),
    refuses('keep needs a predicate', () => scene({objects: [surface('sheet', {
        shape: ball2(), front: clay(), back: clay(), keep: true,
    })]}), /keep needs one boolean/),
    refuses('a gradient body has no automatic Hessian', () => one(variety(glsl`return vec4(p, 0.);`), {
        material: matte({diffuse: curvature.normal}),
    }), /needs a parsed variety/),
    refuses('geometry on a non-variety', () => one(ball2(), {
        material: matte({diffuse: curvature.normal}),
    }), /requires a variety/),

    ...['A0', 'D3', 'E5', 'E9', 'A1.5', 'B2'].map(type =>
        refuses(`invalid ADE type ${type}`, () => ade(type), /choose A1/)),
    refuses('a zero ADE coefficient', () => ade('A2', {signs: [1,0]}), /signs must/),
    writes('the two real signs of an A singularity', () => one(ade('A3', {signs: [-1,1]})),
        g => has(g, 'dSqr(x) - dSqr(y) + dSqr(dSqr(z))')),
    writes('D rank gives the exponent one lower', () => one(ade('D5')),
        g => has(g, 'dSqr(x) + dMul(dSqr(y), z) - dSqr(dSqr(z))')),
    writes('E7 mixed monomial and level', () => one(ade('E7', {level: 0.125})),
        g => has(g, 'dSqr(x) + dMul(y, dSqr(y)) - dMul(y, dMul(z, dSqr(z)))')
          ?? has(g, '- vec4(0.0, 0.0, 0.0, 0.125)')),

    refuses('a linear Milnor exponent', () => milnor(1,3), /first exponent/),
    refuses('a fractional Milnor exponent', () => milnor(2,3.5), /second exponent/),
    refuses('no Milnor rays', () => milnor(2,3).pages({count: 0}), /page count/),
    refuses('an empty Milnor tube', () => milnor(2,3).binding({radius: 0}), /radius must be positive/),
    writes('the binding and pages share one polynomial', () => {
        const book = milnor(2,3);
        return scene({objects: [
            solid('binding', {shape: book.binding(), material: clay()}),
            surface('pages', {shape: book.pages(), front: clay(), back: clay()}),
        ]});
    }, g => has(g, 'milnorBindingDistance(q, 2, 3, 0.1)')
         ?? has(g, 'milnorPagesDistance(q, 2, 3, 1, 0.5)')
         ?? (g.includes('vec2 milnor_value(') ? 'duplicated library definition' : null)),

    // Colour expressions compose with ordinary knobs and shape data.
    writes('pattern masks, colours and a shared point field', () => {
        const cloud = pointCloudDistance('testCloud', [[0,0,0], [1,0,0]], {
            count: knob('shownPoints', {type: 'int', min: 1, max: 2, value: 2}),
        });
        const uv = glsl`q.xy`;
        const contour = isolines(glsl`2.0*q.z + q.y`, {width: 0.05});
        const paint = clay()
            .where(contour, matte({diffuse: colorRamp(glsl`${cloud}(q)`, {from: [0,0,0], to: [1,1,1]})}))
            .where(checker(uv), matte({diffuse: cosinePalette(glsl`q.z`)}))
            .where(grid(uv, {width: 0.1}), clay());
        return scene({objects: [ball('first', {material: paint}), ball('second', {material: paint})]});
    }, g => has(g, 'clamp(ptKnob_shownPoints, 1, 2)')
         ?? has(g, 'fract((2.0*q.z + q.y) + 0.5)')
         ?? has(g, 'smoothstep(0.0, 1.0, testCloud(q))')
         ?? (count(g, 'float testCloud(') === 1 ? null : 'expected one point field')),
    refuses('a negative line width', () => isoline(glsl`q.x`, {width: -1}), /nonnegative/),
    refuses('an empty ramp interval', () => colorRamp(0, {from: [0,0,0], to: [1,1,1], min: 1}), /min must/),
    refuses('a checker without two coordinates', () => checker([1,2,3]), /expected 2 numbers/),
    refuses('a missing grid width', () => grid(glsl`q.xy`), /needs width/),
    refuses('an empty point set', () => pointCloudDistance('sites', []), /at least one/),
    refuses('a nonfinite point', () => pointCloudDistance('sites', [[0,NaN,1]]), /three finite/),
    refuses('a prefix past the end', () => pointCloudDistance('sites', [[0,0,0]], {count: 2}), /count must/),
    // All seven nonempty subsets of the three parts use the same shader.
    ...[1, 2, 3, 4, 5, 6, 7].map(mask => {
        const faces = !!(mask & 1), edges = !!(mask & 2), vertices = !!(mask & 4);
        return writes(`reflection polyhedron with parts ${mask}`,
            () => one(polyhedron('truncatedIcosahedron', {faces, edges, vertices})),
            g => has(g, `reflectionPolyhedronDistance(q, 5, vec3(0.0, 1.0, 1.0), 1.0, vec3(${faces ? '1.0' : '0.0'}, ${edges ? '0.025' : '0.0'}, ${vertices ? '0.055' : '0.0'}))`));
    }),
    writes('a custom Wythoff seed with unequal mirror distances', () =>
        one(wythoff({group: 4, weights: [1, 2, 0], edges: 0.04})),
        g => has(g, 'reflectionPolyhedronDistance(q, 4, vec3(1.0, 2.0, 0.0), 1.0, vec3(1.0, 0.04, 0.0))')),
    refuses('a Wythoff seed cannot be the origin', () => wythoff({weights: [0, 0, 0]}), /one positive/),
    refuses('a finite reflection group', () => wythoff({group: 6}), /3, 4 or 5/),
    refuses('a polyhedron needs a visible part', () => polyhedron('cube', {faces: false}), /enable faces/),
    refuses('a misspelled figure', () => polyhedron('cuboctahedra'), /unknown figure/),
    refuses('a negative wire radius', () => polyhedron('cube', {edges: -1}), /nonnegative radius/),
    ...[['tetrahedron', 3, 0], ['cube', 4, 0], ['octahedron', 4, 1],
        ['dodecahedron', 5, 0], ['icosahedron', 5, 1]].map(([name, group, dual]) =>
        writes(`ideal hyperbolic ${name}`, () => one(hyperbolicPolyhedron(name, {edges: true})),
            g => has(g, `hypPolyhedronDistance(q, ${group}, ${dual}, -1.0, vec3(1.0, 0.025, 0.0), 0.98)`))),
    writes('a finite hyperbolic cage', () =>
        one(hyperbolicPolyhedron('cube', {inradius: 0.5, faces: false, edges: true, vertices: 0.07})),
        g => has(g, 'hypPolyhedronDistance(q, 4, 0, 0.5, vec3(0.0, 0.025, 0.07), 0.98)')),
    refuses('no balls at ideal points', () =>
        hyperbolicPolyhedron('cube', {vertices: true}), /vertices lie at infinity/),
    refuses('hyperbolic radius beyond the ideal limit', () =>
        hyperbolicPolyhedron('tetrahedron', {inradius: 0.4}), /inradius must be positive and below/),
    refuses('hyperbolic cutoff reaches the boundary', () =>
        hyperbolicPolyhedron('cube', {cutRadius: 1}), /cutRadius must lie/),
    refuses('a nonregular hyperbolic seed', () =>
        hyperbolicPolyhedron('truncatedCube'), /Platonic solid/),
    writes('Descartes seeds give six tangent pairs', () => {
        for(const bends of [[-1,2,2,3], [-2,3,6,7], [-3,5,8,8], [-6,11,14,15], [15,2,2,3]]){
            const circles = descartesSeed(bends);
            for(const [i,[x,y,,b]] of circles.entries()){
                for(const [u,v,,k] of circles.slice(i+1)){
                    const distance = Math.hypot(x/b-u/k,y/b-v/k);
                    const expected = Math.abs(1/b+1/k);
                    if(!(Math.abs(distance-expected) < 1e-10)) throw Error('lost tangency for '+bends);
                }
            }
        }
        return one(apollonianPacking([15,2,2,3], {steps: 4, pearls: true}));
    }, g => has(g, 'vec4(1.0, 0.0, 0.0, 2.0), vec4(-1.0, 0.0, 0.0, 2.0)')),
    writes('Descartes strip from a line and three circles', () =>
        one(apollonianPacking([0,1,1,4])), g => has(g, 'mat4(vec4(0.0, 1.0, 0.0, 0.0), vec4(0.0, -1.0, 0.0, 0.0)')),
    writes('material sees the original bend scale after reduction', () => scene({objects: [
        solid('plate', {shape: apollonianPacking([45,5,8,8], {steps: 7}),
            material: clay().where(glsl`packingData.curvature > 5.5`, clay())}),
    ]}), g => has(g, 'PackingCircle packingData = descartesPackingData(q, mat4(')
         ?? has(g, '), 7, 3.0);')),
    writes('a scaled strip retains its starting curvature', () => scene({objects: [
        solid('strip', {shape: apollonianPacking([0,0,4,4]),
            material: clay().where(glsl`packingData.centre.x < 0.0`, clay())}),
    ]}), g => has(g, '), 26, 4.0);')),
    writes('plate depth and strip extent reach both distance and bound', () =>
        one(apollonianPacking([0,0,1,1], {depth: 0.03, extent: 6})),
        g => has(g, '26, 1.0, false, 0.03, 6.0)') ?? has(g, '0.03, 6.0, false)')),
    refuses('a flat plate with no depth', () => one(apollonianPacking([-1,2,2,3], {depth: 0})), /positive/),
    refuses('a negative strip extent', () => one(apollonianPacking([0,0,1,1], {extent: -1})), /positive/),
    refuses('two packing geometries', () => one(apollonianPacking([-1,2,2,3],
        {pearls: true, geometry: () => ball2()})), /geometry function or use pearls/),
    refuses('four equal bends', () => one(apollonianPacking([1,1,1,1])), /Descartes quadruple/),
    refuses('missing bend', () => one(apollonianPacking([-1,2,2])), /four finite/),
    refuses('four lines', () => one(apollonianPacking([0,0,0,0])), /all be zero/),
    refuses('negative depth', () => one(apollonianPacking([-1,2,2,3], {steps:-1})), /integer/),
    writes('packing and residual section share one Descartes search', () => scene({objects: [
        solid('pearls', {shape: apollonianPacking([-1,2,2,3], {steps: 7, pearls: true}), material: clay()}),
        solid('foam', {at: [3,0,0], shape: lib.soddy({steps: 4, cut: 0.3, tilt: -12}), material: clay()}),
        solid('section', {at: [-3,0,0], shape: lib.soddyLimit({steps: 8, cut: 0}),
            material: clay().where(glsl`cavityData.radius > 0.1`, clay())}),
    ]}), g => has(g, 'SoddyBall cavityData = soddyLimitCavityData(')
         ?? has(g, 'soddyDistance(q, 4, 0.3, -12.0)')
         ?? (g.includes('int descartesStep(') ? 'duplicated library definition' : null)),
    writes('regular disk with only vertices', () =>
        one(hyperbolicTiling([7,3], {faces: false, edges: false, vertices: 0.08})),
        g => has(g, 'planeTilingDistance(q, vec3(7.0, 3.0, 2.0), 0, 0.0, 0.0, vec3(0.0, 0.0, 0.08)')),
    writes('triangle band with open faces', () =>
        one(hyperbolicTiling([2,3,7], {model: 'band', length: 3, faces: false, edges: true})),
        g => has(g, 'planeTilingDistance(q, vec3(2.0, 3.0, 7.0), 1, 3.0, 0.0, vec3(0.0, 0.025, 0.0)')),
    writes('both plane charts share the fold and keep their data', () => scene({objects: [
        solid('roundTile', {shape: hyperbolicTiling([3,7], {edges: false}),
            material: clay().where(glsl`tileData.x == 1.0`, clay())}),
        solid('strip', {at: [0,3,0], shape: hyperbolicTiling([4,5], {model: 'band'}).scale(0.5),
            material: clay().where(glsl`chamberData.parity > 0.0`, clay())}),
    ]}), g => has(g, 'PlaneTile chamberData = planeTilingChamberData(')
         ?? has(g, 'vec4 tileData = planeTilingTileData(')
         ?? (g.includes('PlaneTile planeTilingFold(') ? 'duplicated library definition' : null)),
    refuses('Euclidean hexagons', () => hyperbolicTiling([6,3]), /less than pi/),
    refuses('a spherical triangle', () => hyperbolicTiling([2,3,5]), /less than pi/),
    refuses('an invalid triangle order', () => hyperbolicTiling([3,4,3.5]), /integers/),
    refuses('a tiling without parts', () => hyperbolicTiling([7,3], {faces:false, edges:false}), /enable faces/),
    refuses('negative edge width', () => hyperbolicTiling([3,8], {edges:-1}), /nonnegative/),
    refuses('unknown chart', () => hyperbolicTiling([5,5], {model:'flat'}), /disk/),
    refuses('a band of zero length', () => hyperbolicTiling([4,6], {model:'band', length:0}), /positive/),
    writes('a cage and a repeated object share their mirrors', () => {
        const net = honeycomb([5, 3, 4]);
        const cage = net.skeleton({faces: 0.01, edges: 0.02, vertices: 0.04, cells: 0.2});
        const ring = lib.torus({ringRadius: 0.7, tubeRadius: 0.12});
        return one(cage.union(net.repeat(ring, {at: 'edge'})));
    }, g => has(g, 'honeycombDistance(')
         ?? has(g, 'vec4(0.01, 0.02, 0.04, 0.2)')
         ?? has(g, 'honeycombLocal(q, vec3(5.0, 3.0, 4.0), 0, 0.86,')
         ?? has(g, 'torusDistance(q2, 0.7, 0.12)')
         ?? (g.includes('vec4 coxeterFold(') ? 'duplicated library definition' : null)),
    writes('half-space repetition preserves shape data', () => {
        const net = honeycomb([4, 4, 5], {model: 'halfSpace', cut: 0.05});
        const bead = polyhedron('cube', {edges: 0.03});
        return one(net.repeat(bead, {at: 'face'}), {
            material: clay().where(glsl`partData == POLY_EDGE`, clay()),
        });
    }, g => has(g, 'reflectionPolyhedronPartData(honeycombLocal(')
         ?? has(g, 'vec3(4.0, 4.0, 5.0), 1, 0.05,')),
    ...['chamber', 'edge', 'face', 'cell', 'vertex'].map(at =>
        accepts(`finite honeycomb site ${at}`, () =>
            one(honeycomb([4, 3, 5]).repeat(lib.ball({radius: 0.7}), {at})))),
    ...[[4,4,5], [5,4,4], [5,3,4], [3,3,6]].map(symbol =>
        writes(`boundary floor ${symbol}`, () => {
            const net = honeycomb(symbol, {model: 'halfSpace'});
            return one(net.floor(), {
                material: clay().where(glsl`tileData.x < 0.0`, clay()),
            });
        }, g => has(g, 'halfSpaceDistance(')
             ?? has(g, symbol[1] === 4 ? 'vec3 tileData = honeycombBoundary(' : 'vec3 tileData = vec3(-1.0)'))),
    refuses('a boundary floor in the ball', () => honeycomb([4,4,5]).floor(), /halfSpace/),
    writes('folded square inlay', () => {
        const net = honeycomb([4,4,5], {model: 'halfSpace'});
        return one(net.floor({squareInlay: true}), {
            material: clay().where(glsl`tileData.y < 0.01`, clay()),
        });
    }, g => has(g, 'honeycombBoundary((q).xy, vec3(4.0, 4.0, 5.0), vec2(0.0), true)')),
    refuses('square inlay outside the square grid', () =>
        honeycomb([5,4,4], {model: 'halfSpace'}).floor({squareInlay: true}), /squareInlay needs/),
    refuses('a flat cubic grid is not hyperbolic', () => honeycomb([4, 3, 4]), /spherical or Euclidean/),
    refuses('a spherical group', () => honeycomb([3, 3, 3]), /spherical or Euclidean/),
    refuses('a fractional mirror order', () => honeycomb([3.9, 3, 5]), /three integers/),
    refuses('an ideal cell site', () => honeycomb([4, 4, 5]).repeat(ball2(), {at: 'cell'}), /no finite cell/),
    refuses('an ideal vertex site', () => honeycomb([3, 3, 6]).skeleton({vertices: 0.1}), /no finite vertex/),
    refuses('a hyperideal vertex site', () => honeycomb([4, 4, 5]).skeleton({vertices: 0.1}), /no finite vertex/),
    refuses('a cut on the ideal boundary', () => honeycomb([4, 3, 5], {cut: 1}), /below 1/),
    refuses('a repeated multi-region shape', () => honeycomb([5, 3, 4]).repeat(pint()), /several regions/),
    writes('Poincaré primitives share one library file', () => {
        const cutRadius = 0.9, radius = 0.1, a = [0, 0, 0], b = [0.4, 0, 0];
        const u = [1, 0, 0], v = [0, 1, 0];
        return one(lib.hypBall({center: a, radius, cutRadius})
            .union(lib.hypTube({a, b, radius, cutRadius}))
            .union(lib.hypCapsule({a, b, radius, cutRadius}))
            .union(lib.hypIdealTube({u, v, radius, cutRadius}))
            .union(lib.horoball({direction: u, depth: 1, cutRadius}))
            .intersect(lib.hypHalfSpace({direction: v, offset: 1, cutRadius})));
    }, g => has(g, 'hypBallDistance(') ?? (g.includes('float hypBallDistance(') ? 'duplicated library shape' : null)),
    writes('one profile can be turned and extruded independently', () => {
        const bar = profile.segment({a: [-1, 0], b: [1, 0]}).round(0.1);
        const slot = profile.box({halfSize: [0.5, 0.2], rounding: 0.03});
        const cut = bar.subtract(slot, {blend: 0.02});
        return one(cut.revolve(2).union(cut.extrude(0.3)));
    }, g => has(g, 'opRevolution(q, 2.0)')
         ?? has(g, 'sdSegment2D(q2, vec2(-1.0, 0.0), vec2(1.0, 0.0)) - 0.1')
         ?? has(g, 'opSmoothSubtract(d, sdBox2D(q2, vec2(0.5, 0.2), 0.03), 0.02)')
         ?? has(g, 'opExtrusion(opSmoothSubtract(')
         ?? has(g, 'q.z, 0.3, 0.0)')),
    writes('a knob can move one coordinate in a profile', () => {
        const shift = knob('shift', {value: 0.5});
        const disk = profile.circle({radius: 1});
        return one(disk.intersect(disk.translate([shift, 0])).revolve());
    }, g => has(g, 'q2 - vec2(ptKnob_shift, 0.0)') ?? has(g, 'max(d, sdCircle2D(')),
    writes('a bend clips a revolution by the total angle', () =>
        one(profile.circle({radius: 0.1}).bend({radius: 2, angle: 270})),
        g => has(g, 'opRevolution(q, 2.0)') ?? has(g, 'opBend(sdCircle2D(q2, 0.1), q, radians(270.0))')),
    writes('a twist turns through the total angle over the full depth', () =>
        one(profile.box({halfSize: [1, 0.1]}).twist({halfDepth: 2, angle: -90})),
        g => has(g, 'float d = radians(-90.0)/(2.0*2.0);') ?? has(g, 'rot2(d*q.z)*q.xy')
          ?? has(g, 'opTwistedExtrusion(sdBox2D(q2, vec2(1.0, 0.1), 0.0), q, d, 2.0)')),
    refuses('a bend takes at most one turn', () =>
        profile.circle({radius: 1}).bend({radius: 2, angle: 361}), /360 degrees/),
    refuses('a bend needs a nonempty arc', () =>
        profile.circle({radius: 1}).bend({radius: 2, angle: 0}), /positive/),
    refuses('a twist cannot divide by zero', () =>
        profile.circle({radius: 1}).twist({halfDepth: 0, angle: 90}), /halfDepth must be positive/),
    refuses('a twist needs a positive depth across the knob range', () =>
        profile.circle({radius: 1}).twist({halfDepth: knob('depth', {min: 0, max: 2, value: 1}), angle: 0}),
        /halfDepth must be positive/),
    refuses('a 2D profile needs a third dimension', () => one(profile.circle({radius: 1})), /revolve.*extrude/),
    refuses('mixing dimensions in a profile', () => profile.circle({radius: 1}).union(ball2()), /another 2D profile/),
    refuses('a polygon needs three sides', () => profile.polygon({sides: 2, radius: 1}), /at least 3/),
    refuses('an arc has at most one turn', () => profile.arc({halfAngle: 181, radius: 1}), /180 degrees/),
    refuses('a profile takes plane points', () => profile.segment({a: [0, 0, 0], b: [1, 0]}), /expected 2 numbers/),
    refuses('a misspelled extrusion option', () => profile.circle({radius: 1}).extrude(1, {round: 0.1}), /no option 'round'/),
    refuses('an incomplete group', () => one(variety('(x + y')), /expected '\)'/),
    refuses('a missing function delimiter', () => one(variety('cosh(x')), /expected '\)'/),
    refuses('an implicit product', () => one(variety('x y')), /unexpected 'y' after expression/),
    refuses('an invalid coordinate list', () => formulas('float f(float x,float y,float a,float w){return x;}'), /formula starts/),
    refuses('a formula without a return', () => formulas('float f(float x,float y,float z){float a=x;}'), /one return/),
    refuses('two definitions in a file', () => formulas('float f(float x,float y,float z){return x;}'.repeat(2)), /duplicate formula/),
    refuses('a spatially varying level', () => one(variety('x', {level: glsl`q.y`})), /level must/),
    writes('a level changes only the field value', () => one(varieties.schwarzP({level: -0.25})),
        g => has(g, '- vec4(0.0, 0.0, 0.0, -0.25)')),
    writes('inversion pulls back the distance and maps material lookups', () => scene({objects: [solid('a', {
            shape: lib.lattice({spacing: [2, 3, 4], wire: 0.04, bead: 0.1}).invert(),
            material: matte({diffuse: glsl`partData == LATTICE_VERTEX ? vec3(1.0) : vec3(0.5)`})})]}),
        (g) => has(g, 'return opInvertDistance(q, d);')
            ?? has(g, 'int partData = latticePartData(opInvert(q), vec3(2.0, 3.0, 4.0), 0.04, 0.1);')),

];

for(const test of cases){
    const build = () => emit(test.build());
    if(test.throws){
        assert.throws(build, test.throws, test.name);
    }else{
        const problem = test.check(build().glsl);
        assert.equal(problem, null, test.name + ': ' + problem);
    }
}
