// The generator's own test: small scenes, each built to hit one thing.
//
//   refuses    a mistake in a scene file. the generator must refuse it, and the
//              message must say what is wrong (js/scenegen/check.js). nearly all
//              of these used to produce a wrong picture and no message at all
//   accepts    something that looks like one of those mistakes and is not
//   writes     an input no scene in scenes/ uses, and the GLSL it must give
//
//   npm run gen -- --checks
import {scene, solid, surface, lib, shapes, knob, glsl, field, material, choose, variety, varieties, formulas} from '../../js/scenegen/index.js';
import {matte, glass, gradedIndex, subsurface, fog, fbm2Height} from '../../js/presets/index.js';

const clay  = () => matte({diffuse: [0.7, 0.7, 0.7]});
const ball  = (name, more = {}) => solid(name, {at: [0, 1, 0], shape: lib.ball({radius: 1}), material: clay(), ...more});
const one   = (shape, more = {}) => scene({objects: [solid('a', {at: [0, 1, 0], shape, material: clay(), ...more})]});
const pint  = () => lib.filledPint({height: 2, base: 0.75, flare: 1.5, thickness: 0.01, level: 1});
const halfSpace = () => lib.halfSpace({normal: [0, 1, 0]});
//a region light bends inside: its index is an expression of the point
const graded = () => material({surface: {transmit: 1.0}, medium: {ior: glsl`1.0 + 0.4*exp(-dot(q, q))`}});

//a formula kept beside a scene, by its body
const blob = (body) => formulas(`float blobG(float x, float y, float z){ return ${body}; }`).blobG();
const ball2 = () => lib.ball({radius: 2});

//the generated text is compared with every run of spaces as one, so a case
//does not depend on how far the = signs of a material were moved to line up
const flat  = (text) => text.replace(/[ \t]+/g, ' ');
const has   = (text, piece) => flat(text).includes(flat(piece)) ? null : `missing: ${piece}`;
const count = (text, piece) => flat(text).split(flat(piece)).length - 1;

const refuses = (name, build, message) => ({name, build, throws: message});
const accepts = (name, build) => ({name, build, check: () => null});
const writes  = (name, build, check, settings) => ({name, build, check, settings});


export default [

    // Both libraries expose ordinary, reusable functions named by their GLSL.
    writes('the library exposes its constructors', () => {
        const {ball, halfSpace} = lib;
        if(!Object.keys(lib).includes('ball') || !('halfSpace' in lib) || lib.ball !== ball){
            throw new Error('expected stable, enumerable shape constructors');
        }
        return one(ball({radius: 2}).intersect(halfSpace({normal: [0, 1, 0]})));
    }, g => has(g, 'float d = ballDistance(q, 2.0);')
         ?? has(g, 'return max(d, halfSpaceDistance(q, vec3(0.0, 1.0, 0.0)));')),
    writes('a local shape can be reused with different parameters', () => {
        const {orb} = shapes('float orbDistance(vec3 p, float r){ return ballDistance(p, r); }');
        return one(orb({r: 2}).subtract(orb({r: 1})));
    }, g => has(g, 'float d = orbDistance(q, 2.0);')
         ?? has(g, 'return opSubtract(d, orbDistance(q, 1.0));')),
    refuses('a missing library parameter', () => one(lib.ball()), /ball: missing parameter 'radius'/),
    refuses('a misspelled local parameter', () => {
        const {orb} = shapes('float orbDistance(vec3 p, float r){ return ballDistance(p, r); }');
        return one(orb({radius: 1}));
    }, /orb: no parameter 'radius'/),

    //---- a key or an option that does not exist (a typo) ---------------------
    refuses('a misspelled key on an object', () => scene({objects: [ball('a', {rotat: {axis: [0, 1, 0], angle: 30}})]}),
        /solid 'a': no key 'rotat' \(it takes: at, rotate, scale, shape, clip, material, materials, bound, nestedIn, comment\)/),
    refuses('a misspelled key on a surface', () => scene({objects: [surface('s', {shape: lib.ball({radius: 1}), front: clay(), bakc: clay()})]}),
        /surface 's': no key 'bakc'/),
    refuses('a misspelled key on the scene', () => scene({obejcts: [ball('a')]}),
        /scene: no key 'obejcts' \(it takes: objects, lights, environment, sky, march, glsl, ambient\)/),
    refuses('a non-object in environment', () => scene({objects: [ball('a')], environment: 'room'}),
        /scene: environment must be solid\(\.\.\.\) or surface\(\.\.\.\) entries/),
    accepts('single entry in lights and environment', () => scene({
        objects: [ball('a')],
        lights: ball('sun'),
        environment: ball('floor'),
    })),
    refuses('a misspelled option on a method', () => one(lib.ball({radius: 1}).intersect(halfSpace(), {blnd: 0.2})),
        /\.intersect\(\): no option 'blnd' \(it takes: blend\)/),
    refuses('a misspelled option on carve', () => one(lib.ball({radius: 1}).carve({errosion: 0.2})),
        /\.carve\(\): no option 'errosion' \(it takes: octaves, erosion, gain, blend, seed\)/),
    refuses('a misspelled parameter of a library shape', () => one(lib.ball({raduis: 1})),
        /ball: no parameter 'raduis'/),
    refuses('a misspelled option on a knob', () => one(lib.ball({radius: knob('amp', {lable: 'Amp', value: 1})})),
        /knob 'amp': no key 'lable' \(it takes: type, label, min, max, step, value, group\)/),
    refuses('a misspelled field of a material', () => scene({objects: [ball('a', {material: material({surface: {difuse: [1, 0, 0]}})})]}),
        /material\(\) surface: no key 'difuse' \(it takes: diffuse, specular, emit, roughness, gloss, transmit\)/),
    refuses('a field in uniform glass', () => glass({ior: glsl`1.0 + q.x`, absorb: [0, 0, 0]}),
        /glass.*gradedIndex/),
    refuses('a number in gradedIndex', () => gradedIndex({ior: 1.5}), /gradedIndex.*glass/),
    refuses('a misspelled glass parameter', () => one(ball2(), {material: glass({ior: 1.5, absorb: [0, 0, 0], roughnes: 0.2})}),
        /glass\(\): no key 'roughnes'/),
    refuses('a misspelled argument of a named material', () => scene({objects: [ball('a', {material: matte({difuse: [1, 0, 0]})})]}),
        /matte\(\): no key 'difuse' \(it takes: diffuse, name\)/),
    refuses('a misspelled field of the fog', () => scene({objects: [ball('a')], ambient: {mpf: 12}}),
        /ambient: no key 'mpf' \(it takes: ior, absorb, emit, meanFreePath, scatter\)/),
    refuses('a misspelled library coefficient', () => one(varieties.kummer({params: {mu: 2}})),
        /varieties\.kummer\(\): the equation has no parameter 'mu'/),
    refuses('a missing scene coefficient', () => {
        const {level} = formulas('float level(float x, float y, float z, float h){ return y-h; }');
        return one(level());
    }, /level\(\): the equation needs a value for 'h'/),
    refuses('scale belongs on the shape', () => one(varieties.kummer({scale: 2}).intersect(ball2())),
        /varieties\.kummer\(\): no key 'scale' \(it takes: view, params\)/),

    //---- something missing ------------------------------------------------------
    refuses('no shape', () => scene({objects: [solid('a', {material: clay()})]}), /solid 'a': needs shape/),
    refuses('no material', () => solid('a', {shape: ball2()}), /'a': needs a material:/),
    refuses('a surface with no back', () => scene({objects: [surface('s', {shape: lib.ball({radius: 1}), front: clay()})]}),
        /surface 's': needs back/),
    refuses('repeat with no limit', () => one(lib.ball({radius: 0.3}).repeat({spacing: 1})), /\.repeat\(\): needs limit/),
    refuses('round with nothing given', () => one(lib.ball({radius: 1}).round()), /\.round\(\): needs how far/),
    refuses('intersect with no shape', () => one(lib.ball({radius: 1}).intersect({at: [0, 1, 0]})), /\.intersect\(\): needs a shape first/),
    refuses('displace by a field that does not say how steep it is',
        () => one(lib.ball({radius: 1}).displace(field(glsl`float wob(vec3 q){ return sin(q.x); }`), 0.2)),
        /\.displace\(\): the field 'wob' does not say how steep and how tall it is/),
    refuses('a scene with no objects', () => scene({objects: []}), /objects is a list of solid/),
    refuses('a knob with no value', () => one(lib.ball({radius: knob('amp', {min: 0, max: 2})})), /knob 'amp': needs value/),
    refuses('an equation with a parameter not given', () => one(variety('x^2 + y^2 + z^2 - r').intersect(ball2())),
        /variety\(\): the equation needs a value for 'r'/),

    //---- a value of the wrong kind --------------------------------------------
    refuses('at given as a number', () => scene({objects: [ball('a', {at: 3})]}), /'a': at is \[x, y, z\], not 3/),
    refuses('a translation needs three coordinates', () => one(ball2().translate([1, 2])), /translate.*x, y, z/),
    refuses('a zero rotation axis', () => one(ball2().rotate([0, 0, 0], 45)), /nonzero axis/),
    refuses('a missing rotation angle', () => one(ball2().rotate([1, 0, 0])), /angle in degrees/),
    refuses('a scale knob that reaches zero', () => one(ball2().scale(knob('zeroSize', {min: 0, value: 1}))), /positive minimum/),
    refuses('an integer scale knob', () => one(ball2().scale(knob('intSize', {type: 'int', min: 1, max: 3, value: 2}))), /type float/),
    refuses('zero scale', () => one(ball2().scale(0)), /a scale must be greater than 0/),
    refuses('a negative component', () => one(ball2().scale([1, -1, 1])), /a scale must be greater than 0/),
    refuses('a two-dimensional scale', () => one(ball2().scale([1, 2])), /sx, sy, sz/),
    refuses('placement on a Boolean operation', () => one(ball2().subtract(halfSpace(), {at: [1, 2, 3]})),
        /subtract.*no option 'at'/),
    refuses('a negative scale', () => scene({objects: [ball('a', {scale: [-1, 1, 1]})]}), /'a': a scale must be greater than 0/),
    refuses('a float knob where a vector goes', () => one(lib.box({halfSize: knob('fk', {value: 1})})),
        /the float knob 'fk' cannot fill a vec3 slot/),
    refuses('a float knob as a colour', () => scene({objects: [ball('a', {material: matte({diffuse: knob('grey', {value: 0.5})})})]}),
        /the float knob 'grey' cannot fill a vec3 slot/),
    refuses('a library shape not called', () => scene({objects: [solid('a', {shape: lib.ball, material: clay()})]}),
        /'a': its shape is not a shape/),
    refuses('a material not called', () => scene({objects: [solid('a', {shape: lib.ball({radius: 1}), material: clay})]}),
        /solid 'a': material: expected a material .* This is a function: call it\./),
    refuses('accrete with a gain of 1', () => one(lib.ball({radius: 1}).accrete({gain: 1})),
        /\.accrete\(\): gain must stay at or above 0 and below 1, not 1/),
    refuses('accrete with a gain knob that can reach 1', () => one(lib.ball({radius: 1}).accrete({gain: knob('grow', {min: 0, max: 1, value: 0.5})})),
        /\.accrete\(\): gain must stay at or above 0 and below 1, so the knob 'grow' needs its min and max inside that/),
    refuses('radial with a count that is not whole', () => one(lib.box({halfSize: [1, 1, 1]}).radial(2.5)),
        /\.radial\(\): the number of copies is a whole number, 2 or more, not 2\.5/),
    refuses('radial with a float knob', () => one(lib.box({halfSize: [1, 1, 1]}).radial(knob('folds', {min: 2, max: 9, value: 5}))),
        /\.radial\(\): .* the knob 'folds' needs type: 'int' and a min of at least 2/),
    refuses('modify given a statement', () => one(lib.ball({radius: 1}).modify(glsl`d = d - 0.1;`)),
        /\.modify\(\): needs one expression that gives the new distance/),
    refuses('a bound on an object that is intersected exactly', () => scene({objects: [ball('a', {bound: glsl`length(q) - 2.0`})]}),
        /'a': a bound: is only used when an object is marched/),
    refuses('a surface face with an inside', () => scene({objects: [surface('s', {shape: lib.ball({radius: 1}), front: clay(), back: glass({absorb: [0, 0, 0], ior: 1.5})})]}),
        /surface 's': back sets the inside of its material .* a surface has no inside/),
    refuses('the stereo view of a formula in x, y, z', () => one(variety('x^2 + y^2 + z^2 - 1', {view: 'stereo'}).intersect(ball2())),
        /the stereo view needs a formula in x, y, z, w/),
    refuses('a view that does not exist', () => one(varieties.kummer({view: 'afine'}).intersect(ball2())),
        /varieties\.kummer\(\): view is 'affine' or 'stereo', not "afine"/),

    //---- names -----------------------------------------------------------------
    refuses('a generated region shadows an object', () => scene({objects: [
        solid('cup', {shape: pint(), materials: {glass: clay(), liquid: clay()}}), ball('cup_glass'),
    ]}), /'cup_glass' is used by both 'cup' and 'cup_glass'/),
    refuses('an object named Scene', () => scene({objects: [ball('Scene')]}), /generates sdf_Scene/),
    refuses('a knob masking the distance function', () => one(lib.ball({radius: knob('sdf_a', {value: 1})})),
        /'sdf_a' is already defined/),
    refuses('a reserved object ID', () => scene({objects: [ball('none')]}), /'none' generates ID_NONE/),
    refuses('a solid inside itself', () => scene({objects: [ball('a', {nestedIn: 'a'})]}), /cannot be nested inside itself/),
    refuses('a missing container name', () => scene({objects: [ball('a', {nestedIn: ''})]}), /nestedIn needs the name/),
    refuses('a surface as container', () => scene({objects: [
        ball('a', {nestedIn: 'film'}), surface('film', {shape: ball2(), front: clay(), back: clay()}),
    ]}), /'a' is nestedIn 'film', but a surface has no interior/),
    refuses('both material keys', () => scene({objects: [ball('a', {materials: {extra: clay()}})]}),
        /solid 'a': give either material for one region or materials for several regions/),
    refuses('a single GLSL helper', () => scene({objects: [ball('a')], glsl: 'float f(){ return 1.; }'}),
        /glsl needs a list/),
    refuses('a color missing blue', () => knob('tint', {type: 'color', value: [0, 1]}), /array of 3 numbers/),
    refuses('an invalid vec2', () => knob('center', {type: 'vec2', value: [NaN, 1]}), /array of 2 numbers/),
    refuses('a fractional int', () => knob('copies', {type: 'int', value: 1.2}), /whole number/),
    refuses('a string boolean', () => knob('enabled', {type: 'bool', value: 'false'}), /true or false/),
    refuses('a nonfinite float', () => knob('size', {value: Infinity}), /finite number/),
    refuses('two objects with one name', () => scene({objects: [ball('a'), ball('a')]}), /'a' is the name of 2 objects/),
    refuses('names that differ only by case', () => scene({objects: [ball('rock'), ball('Rock')]}),
        /'rock' and 'Rock' differ only by case/),
    refuses('an object name that is not one word', () => scene({objects: [ball('my ball')]}), /solid "my ball": a name is one word/),
    refuses('a knob named like a generated local', () => one(lib.ball({radius: 1}).carve().intersect(halfSpace(), {blend: knob('d2', {value: 0.1})})),
        /knob 'd2': the generated code uses d, d2, q, q2/),
    refuses('a knob and a field with one name', () => scene({objects: [ball('a', {material: matte({
            diffuse: glsl`vec3(${field(glsl`float wob(vec3 q){ return sin(q.x); }`)}(q))*${knob('wob', {value: 1})}`})})]}),
        /'wob' is both a knob and a field/),
    refuses('a knob with the name of a region', () => scene({objects: [
        solid('gin', {shape: pint(), materials: {glass: clay(), liquid: matte({diffuse: knob('gin_liquid', {type: 'color', value: [1, 1, 1]})})}})]}),
        /'gin_liquid' is both a knob and an object or region/),

    //---- order ------------------------------------------------------------------
    refuses('a nested object listed after its container', () => scene({objects: [ball('outer'), ball('inner', {nestedIn: 'outer'})]}),
        /'inner' is nested in 'outer' but comes after it\. List the inner object first\./),
    refuses('nestedIn naming nothing', () => scene({objects: [ball('inner', {nestedIn: 'outr'}), ball('outer')]}),
        /'inner' is nestedIn 'outr', and there is no object of that name/),

    //---- shapes with several regions ---------------------------------------------
    refuses('a surface with several regions', () => surface('cup', {shape: pint(), front: clay(), back: clay()}),
        /a surface cannot have a shape with several regions/),
    refuses('a nested solid with several regions', () =>
        solid('cup', {shape: pint(), nestedIn: 'shell', materials: {glass: clay(), liquid: clay()}}),
        /nestedIn is not available for an object with several regions/),
    refuses('material: where materials: is needed', () => solid('b', {shape: pint(), material: clay()}),
        /'b': its shape has the regions glass, liquid, so it needs materials: \{glass, liquid\}/),
    refuses('a wrong region name', () => scene({objects: [solid('b', {shape: pint(), materials: {glass: clay(), drink: clay()}})]}),
        /needs materials: \{glass, liquid\}, not \{glass, drink\}/),
    refuses('an extra region name', () => scene({objects: [solid('b', {shape: pint(), materials: {glass: clay(), liquid: clay(), foam: clay()}})]}),
        /not \{glass, liquid, foam\}/),
    refuses('materials: on a shape with one region', () => scene({objects: [solid('a', {shape: lib.ball({radius: 1}), materials: {glass: clay()}})]}),
        /'a': needs a material: \(materials: is for a shape with several regions\)/),
    refuses('a method on a shape with several regions', () => scene({objects: [solid('b', {shape: pint().round(0.1), materials: {glass: clay(), liquid: clay()}})]}),
        /\.round\(\): a shape with several regions \(glass, liquid\) cannot be changed or combined/),

    //---- varieties -----------------------------------------------------------------
    writes('a ball defined by an equation needs no clip', () => one(variety('x^2 + y^2 + z^2 - 1')),
        g => has(g, 'd = min(d, abs(sdf_a(p)));')),
    writes('an unbounded surface needs no clip', () => scene({objects: [
        surface('level', {shape: variety('y'), front: clay(), back: clay()}),
    ]}), g => has(g, 'd = min(d, abs(sdf_level(p)));')
        ?? has(g, 'gSDF[ID_LEVEL] = abs(sdf_level(p));')
        ?? (g.includes('march_level(') ? 'duplicate sheet distance' : null)
        ?? (g.includes('if(front)') ? 'duplicate sheet material' : null)),
    accepts('a variety shelled without a clip', () => one(varieties.kummer().shell({inward: 0.02, outward: 0.02}))),
    refuses('one formula name, two different bodies', () => scene({objects: [
        solid('v1', {at: [-3, 0, 0], material: clay(), shape: blob('x*x + y*y + z*z - 1.0').intersect(ball2())}),
        solid('v2', {at: [3, 0, 0],  material: clay(), shape: blob('x*x + y*y - z*z - 1.0').intersect(ball2())})]}),
        /'v2': two different GLSL functions are named 'blobG' .* for 'v1'\. Rename one\./),

    //---- materials ------------------------------------------------------------------
    refuses('scattering in a graded medium', () => ball('lens', {
        material: material({medium: {...graded().medium, meanFreePath: 0.1}}),
    }), /solid 'lens': material: scattering cannot be combined with a graded index/),
    refuses('adjustable scattering in a graded medium', () => ball('lens', {
        material: material({medium: {...graded().medium, meanFreePath: knob('flight', {value: 0})}}),
    }), /scattering cannot be combined with a graded index/),
    accepts('zero mean free path disables scattering in a graded medium', () => one(ball2(), {
        material: material({medium: {...graded().medium, meanFreePath: 0}}),
    })),
    accepts('scattering and graded media in separate solids', () => scene({objects: [
        ball('lens', {material: graded()}),
        ball('cloud', {at: [4, 1, 0], material: material({medium: {meanFreePath: 0.1}})}),
    ]})),
    refuses('a medium added to a choice', () => one(ball2(), {
        material: {...choose([glsl`q.y > 0.0`, clay()], clay()), medium: graded().medium},
    }), /choose\(\): no key 'medium'/),
    refuses('a graded index in a nested choice', () => one(ball2(), {
        material: choose([glsl`q.y > 0.0`, clay()], choose([glsl`q.x > 0.0`, clay()], graded())),
    }), /choose\(\): a branch cannot have an index/),
    refuses('a choice with a branch that bends light', () => scene({objects: [ball('a', {material: choose([glsl`q.y > 0.0`, graded()], clay())})]}),
        /choose\(\): a branch cannot have an index of refraction that varies from point to point/),
    refuses('fog with no fields', () => scene({objects: [ball('a')], ambient: {}}), /ambient: needs at least one field/),


    //---- things that look like those mistakes and are not ------------------------
    accepts('round after displace', () => one(lib.ball({radius: 1}).displace(fbm2Height('bumpsA', 4), 0.2).round(0.1))),
    accepts('shell after displace', () => one(lib.ball({radius: 1}).displace(fbm2Height('bumpsB', 4), 0.2).shell(0.1))),
    accepts('carve after displace', () => one(lib.ball({radius: 1}).displace(fbm2Height('bumpsC', 4), 0.2).carve())),
    accepts('accrete after displace', () => one(lib.ball({radius: 1}).displace(fbm2Height('bumpsH', 4), 0.2).accrete())),
    accepts('modify after displace', () => one(lib.ball({radius: 1}).displace(fbm2Height('bumpsI', 4), 0.2).modify(glsl`max(d, q.y)`))),
    accepts('intersect, subtract and union after displace', () => one(
        lib.ball({radius: 1}).displace(fbm2Height('bumpsD', 4), 0.2).intersect(halfSpace()).subtract(lib.ball({radius: 0.3})).union(lib.box({halfSize: [1, 0.1, 1]})))),
    accepts('displace twice', () => one(lib.ball({radius: 1}).displace(fbm2Height('bumpsE', 4), 0.2).displace(fbm2Height('bumpsF', 9), 0.05))),
    accepts('round, then displace', () => one(lib.box({halfSize: [1, 1, 1]}).round(0.1).displace(fbm2Height('bumpsG', 4), 0.1))),
    accepts('a variety with a bound and no clip', () => one(varieties.kummer(), {bound: glsl`length(q) - 2.0`})),
    accepts('a variety shelled, then clipped', () => one(varieties.kummer().shell({inward: 0.02, outward: 0.02}).intersect(lib.ball({radius: 2})))),
    writes('nested walls march independently and exclude the core from scattering', () => scene({objects: [
        ball('core', {nestedIn: 'shell', scale: 0.5}),
        ball('shell', {scale: 2, material: subsurface({absorb: [0, 0, 0], ior: 1.5, meanFreePath: 0.1, scatter: 1})}),
    ]}), g => has(g, 'gSDF[ID_CORE] = sdf_core(p);')
        ?? has(g, 'sdf_shell(p) < 0.0 && sdf_core(p) >= 0.0')
        ?? has(g, 'abs(sdf_core(p))')
        ?? has(g, 'abs(sdf_shell(p))')),
    accepts('a nested object listed first', () => scene({objects: [ball('inner', {nestedIn: 'outer'}), ball('outer')]})),
    accepts('a knob named depth', () => one(lib.ball({radius: knob('depth', {value: 1})}))),
    accepts('an object with no position', () => scene({objects: [solid('a', {shape: lib.ball({radius: 1}), material: clay()})]})),
    accepts('radial with a whole-number knob', () => one(lib.box({halfSize: [1, 1, 1]}).radial(knob('folds', {type: 'int', min: 2, max: 9, value: 5})))),
    writes('modify substitutes the point but preserves swizzles and comments', () =>
        one(ball2().modify(glsl`d + vec4(q, 1.0). /* d = q; */ q // q`).scale(2)),
        g => has(g, 'd + vec4(q2, 1.0). /* d = q; */ q // q\n')),
    accepts('modify with a comparison in it', () => one(lib.ball({radius: 1}).modify(glsl`(q.y >= 0.0) ? d : max(d, 0.2 - length(q.xz))`))),
    accepts('accrete with a gain just below 1', () => one(lib.ball({radius: 1}).accrete({gain: knob('grow', {min: 0, max: 0.95, value: 0.5})}))),


    //---- inputs no scene uses, and what they must write ----------------------------

    // The same ball and half-space give a solid, its whole boundary, or either face.
    writes('clipping a solid adds a flat face', () => one(ball2(), {clip: halfSpace()}),
        g => has(g, 'return max(d, halfSpaceDistance(q, vec3(0.0, 1.0, 0.0)));')),
    writes('the boundary of the intersection includes both faces', () => scene({objects: [
        surface('boundary', {shape: ball2().intersect(halfSpace()), front: clay(), back: clay()}),
    ]}), g => has(g, 'return max(d, halfSpaceDistance(q, vec3(0.0, 1.0, 0.0)));')
           ?? has(g, 'abs(sdf_boundary(p))')),
    writes('clipping a plane leaves a disk', () => scene({objects: [
        surface('disk', {shape: halfSpace(), clip: ball2(), front: clay(), back: clay()}),
    ]}), g => has(g, 'return halfSpaceDistance(q, vec3(0.0, 1.0, 0.0));')
           ?? has(g, 'return max(abs(d), ballDistance(q, 2.0));')
           ?? has(g, 'gSDF[ID_DISK] = march_disk(p);')),
    writes('clipping a sphere leaves an open hemisphere', () => scene({objects: [
        surface('dome', {shape: ball2(), clip: halfSpace(), front: clay(), back: clay()}),
    ]}), g => has(g, 'return ballDistance(q, 2.0);')
           ?? has(g, 'return max(abs(d), halfSpaceDistance(q, vec3(0.0, 1.0, 0.0)));')),
    writes('an analytic surface has no interior', () => scene({objects: [
        surface('bubble', {shape: ball2(), front: clay(), back: clay()}),
    ]}), g => has(g, 'gSDF[ID_BUBBLE] = abs(sdf_bubble(p));')
           ?? has(g, 'return sdf_bubble(p);')),
    writes('a clip applies to every region of a solid', () => scene({objects: [
        solid('cup', {shape: pint(), clip: halfSpace(), materials: {glass: clay(), liquid: clay()}}),
    ]}), g => has(g, 'cup_glass = max(cup_glass, d);') ?? has(g, 'cup_liquid = max(cup_liquid, d);')),
    refuses('a clip takes a single region', () => ball('a', {clip: pint()}), /clip needs a shape with one region/),
    refuses('a clip takes a shape directly', () => one(ball2(), {clip: {shape: halfSpace(), blend: 0.1}}),
        /clip needs a shape with one region/),

    // Placement determines whether a shape can use its analytic intersection.
    writes('a translated sphere keeps its analytic hit', () => one(ball2()),
        g => has(g, 'return ballTrace(ray, A_P, 2.0);') ?? has(g, 'd = min(d, trace_a(ray));')),
    writes('a rotated sphere uses the marcher', () => one(ball2(), {rotate: {axis: [0, 1, 0], angle: 30}}),
        g => has(g, 'd = min(d, abs(sdf_a(p)));') ?? (g.includes('trace_a(') ? 'unexpected analytic hit' : null)),
    writes('a scaled sphere keeps its explicit bound in world units', () =>
        one(ball2(), {scale: [2, 0.5, 1], bound: glsl`length(q) - 4.0`}),
        g => has(g, 'vec3 q = toLocal_a(p);\n return ballDistance(q, 2.0)*0.5;')
          ?? has(g, 'float bound_a(vec3 p){\n vec3 q = p - A_P;\n return length(q) - 4.0;')),
    writes('a translated graded-index sphere uses the marcher', () => one(ball2(), {material: graded()}),
        g => has(g, 'd = min(d, abs(sdf_a(p)));') ?? has(g, 'return indexField_a(p - A_P);')),

    // Invert the transformations in reverse order at the sample point.
    writes('a scale knob rescales the point and the estimated distance', () =>
        one(variety('x*x+y*y+z*z-1').scale(knob('sizeFactor', {min: 0.1, max: 3, value: 2}))),
        g => has(g, 'vec3 q2 = q/sizeFactor;')
          ?? has(g, 'float d = varietyDistance(data_a(q2));')
          ?? has(g, 'return d*sizeFactor;')),
    writes('scale, rotate, translate', () => one(ball2().scale([2, 0.5, 1])
        .rotate([0, 1, 0], knob('spin', {value: 90})).translate([3, 0, 0])),
        g => has(g, 'vec3 q2 = q - vec3(3.0, 0.0, 0.0);')
          ?? has(g, 'vec3 q3 = q2*rot3AxisAngle(normalize(vec3(0.0, 1.0, 0.0)), spin);')
          ?? has(g, 'vec3 q4 = q3/vec3(2.0, 0.5, 1.0);')
          ?? has(g, 'float d = ballDistance(q4, 2.0);')
          ?? has(g, 'return d*0.5;')),
    writes('translate before rotating moves the centre', () => one(ball2().translate([3, 0, 0]).rotate([0, 1, 0], 90)),
        g => has(g, 'vec3 q2 = q*rot3AxisAngle(normalize(vec3(0.0, 1.0, 0.0)), 90.0);')
          ?? has(g, 'vec3 q3 = q2 - vec3(3.0, 0.0, 0.0);')),
    writes('a bound follows the transformed shape', () => one(ball2().carve().scale(2).translate([1, 0, 0])),
        g => has(g, 'float bound_a(vec3 p){\n vec3 q = p - A_P;\n vec3 q2 = q - vec3(1.0, 0.0, 0.0);'
                  + '\n vec3 q3 = q2/2.0;\n float d = ballDistance(q3, 2.0);\n return d*2.0;')),
    writes('a translated part in a smooth union', () => one(ball2().union(ball2().translate([1, 0, 0]), {blend: 0.1})),
        g => has(g, 'return opSmoothUnion(d, ballDistance(q2, 2.0), 0.1);')),

    //the smallest scale multiplies the WHOLE distance: `d - r*s` would round a
    //local distance by a world radius
    writes('scale, then a rounded shape', () => one(lib.box({halfSize: [1, 1, 1]}).round(0.2), {scale: [0.5, 0.5, 0.5]}),
        (g) => has(g, 'return (d - 0.2)*0.5;')),
    writes('one number as a scale', () => one(lib.box({halfSize: [1, 1, 1]}), {scale: 2}),
        (g) => has(g, 'return (p - A_P)/2.0;') ?? has(g, 'return boxDistance(q, vec3(1.0))*2.0;')),

    // 0.1*(r - 1) = 0.2 at r = 3. Expanding the old unit ball by 0.2 would miss it.
    writes('round uses the new field scale', () => one(lib.ball({radius: 1}).modify(glsl`0.1*d`).round(0.2)),
        g => has(g, 'float d2 = 0.1*d;') ?? has(g, 'return d2 - 0.2;') ?? has(g, 'd = min(d, abs(sdf_a(p)));')),
    writes('a shell discards the inherited bound', () => one(lib.ball({radius: 1}).modify(glsl`0.1*d`).shell(0.2)),
        g => has(g, 'return abs(d2) - 0.2;') ?? has(g, 'd = min(d, abs(sdf_a(p)));')),
    writes('a smooth union can escape both bounds', () => one(lib.ball({radius: 1}).modify(glsl`0.1*d`).union(ball2(), {blend: 1})),
        g => has(g, 'd = min(d, abs(sdf_a(p)));')),
    writes('a hard union keeps the bounds', () => one(lib.ball({radius: 1}).carve().union(ball2())),
        g => has(g, 'float bound_a(vec3 p)') ?? has(g, 'return min(d, ballDistance(q, 2.0));')),
    writes('a second displacement bounds the first displacement field', () => one(
        lib.ball({radius: 1}).displace(fbm2Height('firstHeight', 4), 0.2).displace(fbm2Height('nextHeight', 9), 0.05)),
        g => has(g.split('float bound_a(vec3 p)')[1]?.split('}')[0] ?? '', 'firstHeight(q)')),
    writes('accretion uses the current field scale', () => one(lib.ball({radius: 1}).modify(glsl`0.1*d`).accrete()),
        g => has(g, 'float d2 = 0.1*d;\n    return d2 - (ACCRETE_REACH')),
    writes('declared growth uses the current field scale', () => one(
        lib.ball({radius: 1}).modify(glsl`0.1*d`).modify(glsl`d - 0.2`, {grow: 0.2})),
        g => count(g, 'float d2 = 0.1*d;\n    return d2 - 0.2;') === 2 ? null : 'the bound must use the rescaled field'),

    //the divisor and the bound's reach use the SIZE of the amp: 1 + amp*grad
    //below 1 would overestimate, and a negative reach would shrink the bound
    writes('displace with a negative amp', () => one(lib.ball({radius: 1}).displace(fbm2Height('bumpsN', 4), -0.3)),
        (g) => has(g, '/(1.0 + 0.3*(2.01*4.0))') ?? has(g, '- 0.5*0.3')),
    writes('displace with a knob that can go negative',
        () => one(lib.ball({radius: 1}).displace(fbm2Height('bumpsK', 4), knob('ampK', {min: -0.5, max: 0.5, value: 0.1}))),
        (g) => has(g, 'abs(ampK)*(2.01*4.0)') ?? has(g, '0.5*abs(ampK)')),

    writes('a whole-number knob where a float goes', () => one(lib.ball({radius: knob('ik', {type: 'int', min: 1, max: 3, value: 1})})),
        (g) => has(g, 'ballTrace(ray, A_P, float(ik))')),

    //a position with a knob in it cannot be a constant: it is written where it is used
    writes('a knob in a position', () => scene({objects: [ball('a', {at: [0, knob('lift', {min: 0, max: 1, value: 0.5}), 0]})]}),
        (g) => has(g, 'vec3(0.0, lift, 0.0)') ?? (g.includes('A_P') ? 'A_P should not be written' : null)),
    writes('an expression in a cutter position', () => one(lib.ball({radius: 1}).intersect(halfSpace().translate([0, glsl`0.5*sin(1.0)`, 0]))),
        (g) => has(g, 'q - vec3(0.0, 0.5*sin(1.0), 0.0)')),

    // Declarations travel with the value that uses them, even across scene() calls.
    writes('a shared shape keeps its inputs in the second scene', () => {
        const radius = knob('sharedRadius', {value: 0.8});
        const size = knob('sharedSize', {min: 0.1, max: 3, value: 1});
        const shape = lib.ball({radius}).scale(size);
        one(shape);
        return one(shape);
    }, (g, s) => s.knobs.map(k => k.name).join() === 'sharedRadius,sharedSize' ? null : 'lost shared controls'),

    writes('a failed construction cannot affect the next scene', () => {
        const radius = knob('retryRadius', {value: 0.2});
        try{ lib.ball({radius}).scale(0); }
        catch{ /* Correct the input and start again. */ }
        return one(lib.ball({radius: knob('retryRadius', {value: 0.7})}));
    }, (g, s) => s.knobs.length === 1 && s.knobs[0].value === 0.7 ? null : 'stale declaration'),

    writes('a reused equation and modifier keep their knobs', () => {
        const a = knob('coefficient', {value: 0.25});
        const offset = knob('levelOffset', {value: 0.1});
        const level = variety('x+y+z-a', {params: {a}}).modify(glsl`d + ${offset}`);
        one(level);
        return one(level);
    }, (g, s) => s.knobs.map(k => k.name).join() === 'coefficient,levelOffset' ? null : 'lost equation or modifier control'),

    writes('unused declarations and abandoned objects stay out', () => {
        ball('other', {shape: lib.ball({radius: knob('unusedRadius', {value: 0.4})})});
        field(glsl`float unusedHeight(vec3 q){ return q.x; }`);
        return one(ball2());
    }, (g, s) => s.knobs.length || g.includes('unusedHeight') ? 'unused declaration leaked' : null),

    writes('a choice brings its fields and their controls in declaration order', () => {
        const strength = knob('strength', {value: 0.4});
        const cutoff = knob('cutoff', {value: 0.5});
        const wave = field(glsl`float wave(vec3 q){ return ${strength}*sin(q.x); }`);
        const height = field(glsl`float height(vec3 q){ return ${wave}(q) + q.y; }`);
        const paint = choose([glsl`${height}(q) > ${cutoff}`, clay()], clay());
        one(ball2(), {material: paint});
        return one(ball2(), {material: paint});
    }, (g, s) => s.knobs.map(k => k.name).join() !== 'strength,cutoff' ? 'wrong knob order'
        : count(g, 'float wave(') !== 1 || count(g, 'float height(') !== 1 ? 'missing or repeated field'
        : g.indexOf('float wave(') > g.indexOf('float height(') ? 'field written before its dependency' : null),

    writes('a field can call a helper that calls another field', () => {
        const wave = field(glsl`float wave(vec3 q){ return sin(q.x); }`);
        const helper = glsl`float sampleWave(vec3 q){ return ${wave}(q); }`;
        const height = field(glsl`float height(vec3 q){ return sampleWave(q) + q.y; }`);
        return scene({glsl: [helper], objects: [ball('a', {shape: ball2().modify(glsl`d + ${height}(q)`)})]});
    }, g => /float wave\(vec3 q\);[^]*float sampleWave\(vec3 q\)[^]*float height\(vec3 q\)\{/.test(g)
        ? null : 'expected the field declaration before the helper and the definition after it'),

    writes('matching declarations in separate objects share one control', () => {
        const sphere = name => ball(name, {shape: lib.ball({radius: knob('commonRadius', {value: 0.7})})});
        return scene({objects: [sphere('left'), sphere('right')]});
    }, (g, s) => s.knobs.length === 1 ? null : 'expected one radius control'),

    refuses('conflicting controls in a single scene', () => {
        const a = lib.ball({radius: knob('sameName', {value: 0.2})});
        const b = lib.ball({radius: knob('sameName', {value: 0.8})});
        return one(a.union(b));
    }, /knob 'sameName' is declared twice, with a different value/),

    writes('default steps for float and integer knobs', () => {
        const amount = knob('amount', {value: 0.5});
        const copies = knob('copies', {type: 'int', min: 2, value: 3, max: 10});
        return one(lib.ball({radius: amount}).radial(copies));
    }, (g, s) => {
        const [amount, copies] = s.knobs;
        if(amount.step !== 0.01 || copies.step !== 1) return 'wrong step for a knob without an explicit step';
        return null;
    }),

    //a saved value (settings.js) replaces the one a knob was declared with
    writes('a saved knob value', () => one(lib.ball({radius: knob('amp', {min: 0, max: 2, value: 0.5})})),
        (g, s, w) => s.knobs.find(k => k.name === 'amp').value !== 1.25 ? 'the saved 1.25 was not used'
                   : w.length ? `a warning that should not be: ${w[0]}` : null,
        {values: {amp: 1.25}}),
    //one that no longer fits is said, and the scene still runs: a knob gets
    //renamed, or changes type, and its value must not go without a word
    writes('a saved value for no knob, and one of the wrong kind', () => one(lib.ball({radius: knob('amp', {min: 0, max: 2, value: 0.5})})),
        (g, s, w) => s.knobs[0].value !== 0.5 ? 'a value of the wrong kind was used'
                   : !w.some(m => m.includes("'oldName'")) ? 'nothing said about the value for no knob'
                   : !w.some(m => m.includes("'amp'") && m.includes('wrong kind')) ? 'nothing said about the value of the wrong kind' : null,
        {values: {amp: [1, 2, 3], oldName: 0.7}}),

    writes('a glass knob is uniform in space', () => one(ball2(), {
        material: glass({ior: knob('lensIndex', {value: 1.5}), absorb: [0, 0, 0]}),
    }), (g, s) => has(g, 'm.medium.ior = lensIndex;') ?? (s.defines.includes('SCENE_HAS_MEDIA') ? 'unexpected curved rays' : null)),
    writes('an absorbing graded lens', () => one(ball2(), {
        material: gradedIndex({ior: glsl`1.5 - 0.1*dot(q, q)`, absorb: [1, 2, 3], roughness: 0.2}),
    }), g => has(g, 'm.medium.ior = indexField_a(') ?? has(g, 'm.medium.absorb = vec3(1.0, 2.0, 3.0);')
        ?? has(g, 'm.surface.roughness = 0.2;')),

    //the index of a region light bends inside is read in the object's own frame
    writes('a rotated curved-light region', () => scene({objects: [solid('lens', {
            at: [0, 1, 0], rotate: {axis: [0, 0, 1], angle: 30}, shape: lib.box({halfSize: [1, 0.5, 0.5]}), material: graded()})]}),
        (g, s) => has(g, 'return indexField_lens(toLocal_lens(p));') ?? (s.defines.includes('SCENE_HAS_MEDIA') ? null : 'no SCENE_HAS_MEDIA')),

    //one formula used by two objects is written once
    writes('two objects, one formula', () => scene({objects: [
            solid('v1', {at: [-3, 0, 0], material: clay(), shape: varieties.kummer().intersect(lib.ball({radius: 2}))}),
            solid('v2', {at: [3, 0, 0],  material: clay(), shape: varieties.kummer({view: 'affine', params: {muSqr: 1.25}}).intersect(lib.ball({radius: 2}))})]}),
        (g) => count(g, 'vec4 kummer(') !== 1 ? 'expected one Kummer definition'
             : has(g, 'kummer(x, y, z, w, 1.5)') ?? has(g, 'kummer(x, y, z, w, 1.25)')),

    //a formula kept beside the scene is written once too, in front of the first object that uses it
    writes('two objects, one formula of the scene', () => scene({objects: [
            solid('v1', {at: [-3, 0, 0], material: clay(), shape: blob('x*x + y*y + z*z - 1.0').intersect(ball2())}),
            solid('v2', {at: [3, 0, 0],  material: clay(), shape: blob('x*x + y*y + z*z - 1.0').scale(0.5).intersect(ball2())})]}),
        (g) => count(g, 'vec4 blobG(') !== 1 ? `the formula is written ${count(g, 'vec4 blobG(')} times`
             : g.indexOf('vec4 blobG(') > g.indexOf('float sdf_v1(') ? 'the formula comes after the sdf that calls it'
             : has(g, 'vec3 q2 = q/0.5;') ?? has(g, 'varietyDistance(data_v2(q2))')),

    //each variety of an object has its own function for the value and gradient
    writes('two varieties in one object', () => one(variety('x^2 + y^2 + z^2 - 1').union(variety('x^2 + y^2 - z^2 - 1')).intersect(ball2())),
        (g) => has(g, 'vec4 data_a(vec3 p){') ?? has(g, 'vec4 data2_a(vec3 p){') ?? has(g, 'varietyDistance(data2_a(q))')),

    // Number the helper, so the second variety of a can't take a2's name.
    ...['a', 'a2'].map(first => writes(`variety names with ${first} listed first`, () => {
        const a = ball('a', {shape: variety('x').union(variety('y'))});
        const a2 = ball('a2', {shape: variety('z')});
        return scene({objects: first === 'a' ? [a, a2] : [a2, a]});
    }, g => count(g, 'vec4 data_a2(vec3 p)') !== 1 ? 'expected one helper for a2'
          : has(g, 'vec4 data2_a(vec3 p)') ?? has(g, 'varietyDistance(data2_a(q))'))),

    writes('a repeated variety reuses its helper', () => {
        const shape = variety('x^2 + y^2 + z^2 - 1');
        return one(shape.union(shape.translate([1, 0, 0])));
    }, g => count(g, 'vec4 data_a(') === 1 && count(g, 'varietyDistance(data_a(') === 2
          ? null : 'expected two calls to one helper'),

    writes('a knob already uses the helper name', () => one(variety('x'), {scale: knob('data_a', {min: 0.1, value: 1})}),
        g => has(g, 'vec4 data2_a(vec3 p)') ?? has(g, 'varietyDistance(data2_a(q))')),

    writes('a variety written as GLSL', () => one(variety(glsl`return vec4(2.0*p, dot(p, p) - 1.0);`).intersect(ball2())),
        (g) => has(g, 'vec4 data_a(vec3 p){\n    return vec4(2.0*p, dot(p, p) - 1.0);\n}')),

    writes('glass sets the surface and medium directly', () => one(ball2(), {
        material: glass({ior: 1.5, absorb: [1, 1, 1], roughness: 0.25, gloss: 0.1}),
    }), g => has(g, 'm.surface.roughness = 0.25;') ?? has(g, 'm.surface.gloss = 0.1;') ?? has(g, 'm.medium.ior = 1.5;')),
    writes('a named scattering medium with a rough surface', () => one(ball2(), {
        material: subsurface({name: 'wax', absorb: [1, 1, 1], ior: 1.5, meanFreePath: 0.3, scatter: 0.5, roughness: 0.25}),
    }), g => has(g, 'Material m = defaultMaterial();  //wax')
          ?? has(g, 'm.surface.roughness = 0.25;') ?? has(g, 'm.medium.meanFreePath = 0.3;')),
    writes('reuse a medium with another surface', () => {
        const clear = glass({ior: 1.4, absorb: [1, 1, 1]});
        const frosted = material({medium: clear.medium, surface: {...clear.surface, roughness: 0.25}});
        return one(ball2(), {material: choose([glsl`q.y > 0.0`, clear], frosted)});
    }, g => count(g, 'm.surface.roughness = 0.25;') === 1 && count(g, 'm.medium.ior = 1.4;') === 2
        ? null : 'expected one rough face and a shared index'),

    //the fields of a material are written with their = signs in one column
    writes('material fields lined up', () => scene({objects: [ball('a', {material: glass({absorb: [0, 0, 0], ior: 1.5})})]}),
        (g) => g.includes('    m.surface.transmit = 1.0;\n    m.medium.ior       = 1.5;\n    m.medium.absorb    = vec3(0.0);') ? null : 'the = signs are not in one column'),

    writes('fog', () => scene({objects: [ball('a')], ambient: fog({meanFreePath: 12})}),
        (g, s) => has(g, 'Medium ambientMedium(){\n    Medium m = defaultMedium();\n    m.meanFreePath = 12.0;\n    m.scatter = 0.49;\n    return m;\n}')
               ?? (s.defines.includes('SCENE_AMBIENT_MEDIUM') ? null : 'no SCENE_AMBIENT_MEDIUM')),

    //a material written as GLSL cannot be read, so the walk through a scattering
    //interior is compiled in, in case it scatters
    writes('a hand-written material', () => scene({objects: [ball('w', {material: glsl`
            Material m = defaultMaterial();
            m.surface.transmit = 1.0;
            m.medium.meanFreePath  = 0.1;
            return m;
        `})]}),
        (g, s) => has(g, 'bool insideOf(int id, vec3 p)') ?? (s.defines.includes('SCENE_SUBSURFACE') ? null : 'no SCENE_SUBSURFACE')),

    writes('a choice with a glass branch', () => scene({objects: [ball('a', {
            material: choose([glsl`q.y > 0.0`, glass({absorb: [0, 0, 0], ior: 1.5})], matte({diffuse: [0, 0, 1]}))})]}),
        (g) => has(g, 'vec3 q = p - A_P;') ?? has(g, 'if(q.y > 0.0){') ?? has(g, 'm.medium.ior = 1.5;')),

    //a surface's faces are materials like any other
    writes('surface faces: a choice and a hand-written body', () => scene({objects: [surface('film', {
            shape: lib.ball({radius: 1}),
            front: choose([glsl`q.y > 0.0`, matte({diffuse: [1, 0, 0]})], clay()),
            back:  glsl`
                Material m = defaultMaterial();
                m.surface.diffuse = vec3(0.5 + 0.5*sin(q.x));
                return m;
            `})]}),
        (g) => has(g, 'Material material_film(vec3 p, inout vec3 n, bool front){') ?? has(g, 'bool isSheet(int id){ return id == ID_FILM; }')),

    // Only references in executable code need material locals.
    writes('a material label is not a shape data request', () =>
        one(lib.room({halfSize: [1, 1, 1]}), {material: material({name: 'faceData', surface: {diffuse: [1, 0, 0]}})}),
        g => has(g, 'Material material_a(vec3 p, inout vec3 n){\n Material m = defaultMaterial(); //faceData')),
    writes('a commented declaration does not use the local point', () => one(ball2(), {material: glsl`
        /* vec3 q = p;
           q.x */
        Material m = defaultMaterial();
        return m;
    `}), g => has(g, 'Material material_a(vec3 p, inout vec3 n){\n /* vec3 q = p;')),
    writes('a vector swizzle does not use the local point', () =>
        one(ball2(), {material: material({surface: {roughness: glsl`vec4(0.2).q`}})}),
        g => has(g, 'Material material_a(vec3 p, inout vec3 n){\n Material m = defaultMaterial();')),
    writes('a comment cannot hide a real shape data request', () =>
        one(lib.room({halfSize: [1, 1, 1]}), {material: glsl`
            // /* ignored
            Material m = defaultMaterial();
            m.surface.diffuse = vec3(float(faceData)); /* use the face */
            return m;
        `}), g => has(g, 'vec3 q = p - A_P;\n int faceData = roomFaceData(q, vec3(1.0));')),
    refuses('a material redeclares the local point', () =>
        one(ball2(), {material: glsl`vec3 q = p * 2.0; return defaultMaterial();`}),
        /material 'a'.*'q'.*already provided/),
    refuses('a material redeclares shape data', () =>
        one(lib.room({halfSize: [1, 1, 1]}), {material: glsl`int faceData = 0; return defaultMaterial();`}),
        /material 'a'.*'faceData'.*already provided/),
    accepts('a local named faceData on a shape without face data', () =>
        one(ball2(), {material: glsl`int faceData = 0; return defaultMaterial();`})),

    //what a shape can say about a point is given to a material that names it
    writes('shape data in a material value', () => scene({objects: [solid('a', {
            shape: lib.room({halfSize: [1, 1, 1]}),
            material: matte({diffuse: glsl`faceData == ROOM_FLOOR ? vec3(1.0) : vec3(0.5)`})})]}),
        (g) => has(g, 'int faceData = roomFaceData(q, vec3(1.0));')),

    //a part placed inside a shape still answers for itself, at its own point
    writes('shape data after chained transforms', () => scene({objects: [solid('a', {
            shape: lib.room({halfSize: [1, 1, 1]}).scale(2).rotate([0, 0, 1], 90).translate([0, 1, 0]),
            material: matte({diffuse: glsl`faceData == ROOM_FLOOR ? vec3(1.0) : vec3(0.5)`})})]}),
        (g) => has(g, 'int faceData = roomFaceData((q - vec3(0.0, 1.0, 0.0))*rot3AxisAngle(normalize(vec3(0.0, 0.0, 1.0)), 90.0)/2.0, vec3(1.0));')),

    //several regions: named from the object, filled by one call
    writes('a shape with several regions', () => scene({objects: [solid('gin', {at: [0, 1, 0], shape: pint(), materials: {glass: clay(), liquid: clay()}})]}),
        (g) => has(g, 'void sdf_gin(vec3 p, out float gin_glass, out float gin_liquid){')
            ?? has(g, 'filledPintDistance(q, 2.0, 0.75, 1.5, 0.01, 1.0, gin_glass, gin_liquid);')
            ?? has(g, 'd = min(d, min(abs(gin_glass), abs(gin_liquid)));')
            ?? has(g, 'sdf_gin(p, gSDF[ID_GIN_GLASS], gSDF[ID_GIN_LIQUID]);')),
];
