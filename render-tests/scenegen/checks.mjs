// The generator's own test: small scenes, each built to hit one thing.
//
//   refuses    a mistake in a scene file. the generator must refuse it, and the
//              message must say what is wrong (js/scenegen/check.js). nearly all
//              of these used to produce a wrong picture and no message at all
//   accepts    something that looks like one of those mistakes and is not
//   writes     an input no scene in scenes/ uses, and the GLSL it must give
//
//   npm run gen -- --checks
import {scene, object, sheet, lib, knob, glsl, field, material, choose, variety, varieties, formulas} from '../../js/scenegen/index.js';
import {matte, glass, subsurface, fog, fbm2Height} from '../../js/presets/index.js';

const clay  = () => matte({diffuse: [0.7, 0.7, 0.7]});
const ball  = (name, more = {}) => object(name, {at: [0, 1, 0], shape: lib.sphere({radius: 1}), material: clay(), ...more});
const one   = (shape, more = {}) => scene({objects: [object('a', {at: [0, 1, 0], shape, material: clay(), ...more})]});
const pint  = () => lib.filledPint({height: 2, base: 0.75, flare: 1.5, thickness: 0.01, level: 1});
const plane = () => lib.plane({normal: [0, 1, 0]});
//a region light bends inside: its index is an expression of the point
const graded = () => material({surf: {transmit: 1.0}, interior: {ior: glsl`1.0 + 0.4*exp(-dot(q, q))`}});

//a formula kept beside a scene, by its body
const blob = (body) => formulas(`float blobG(float x, float y, float z){ return ${body}; }`).blobG;
const ball2 = () => lib.sphere({radius: 2});

//the generated text is compared with every run of spaces as one, so a case
//does not depend on how far the = signs of a material were moved to line up
const flat  = (text) => text.replace(/[ \t]+/g, ' ');
const has   = (text, piece) => flat(text).includes(flat(piece)) ? null : `missing: ${piece}`;
const count = (text, piece) => flat(text).split(flat(piece)).length - 1;

const refuses = (name, build, message) => ({name, build, throws: message});
const accepts = (name, build) => ({name, build, check: () => null});
const writes  = (name, build, check, settings) => ({name, build, check, settings});


export default [

    //---- a key or an option that does not exist (a typo) ---------------------
    refuses('a misspelled key on an object', () => scene({objects: [ball('a', {rotat: {axis: [0, 1, 0], angle: 30}})]}),
        /object 'a': no key 'rotat' \(it takes: at, rotate, scale, shape, material, materials, bound, nestedIn, comment\)/),
    refuses('a misspelled key on a sheet', () => scene({objects: [sheet('s', {shape: lib.sphere({radius: 1}), front: clay(), bakc: clay()})]}),
        /sheet 's': no key 'bakc'/),
    refuses('a misspelled key on the scene', () => scene({obejcts: [ball('a')]}),
        /scene: no key 'obejcts' \(it takes: objects, lights, environment, sky, march, glsl, ambient\)/),
    refuses('a non-object in environment', () => scene({objects: [ball('a')], environment: 'room'}),
        /scene: environment must be object\(\.\.\.\) or sheet\(\.\.\.\) entries/),
    accepts('single entry in lights and environment', () => scene({
        objects: [ball('a')],
        lights: ball('sun'),
        environment: ball('floor'),
    })),
    refuses('a misspelled option on a method', () => one(lib.sphere({radius: 1}).clip(plane(), {blnd: 0.2})),
        /\.clip\(\): no option 'blnd' \(it takes: at, blend\)/),
    refuses('a misspelled option on carve', () => one(lib.sphere({radius: 1}).carve({errosion: 0.2})),
        /\.carve\(\): no option 'errosion' \(it takes: octaves, erosion, gain, blend, seed\)/),
    refuses('a misspelled parameter of a library shape', () => one(lib.sphere({raduis: 1})),
        /sphere: no parameter 'raduis'/),
    refuses('a misspelled option on a knob', () => one(lib.sphere({radius: knob('amp', {lable: 'Amp', value: 1})})),
        /knob 'amp': no key 'lable' \(it takes: type, label, min, max, step, value, group\)/),
    refuses('a misspelled field of a material', () => scene({objects: [ball('a', {material: material({surf: {difuse: [1, 0, 0]}})})]}),
        /material\(\) surf: no key 'difuse' \(it takes: diffuse, specular, emit, roughness, gloss, transmit\)/),
    refuses('a misspelled field in withSurface', () => scene({objects: [ball('a', {material: clay().withSurface({roughnes: 0.2})})]}),
        /\.withSurface\(\): no option 'roughnes'/),
    refuses('a misspelled argument of a named material', () => scene({objects: [ball('a', {material: matte({difuse: [1, 0, 0]})})]}),
        /matte\(\): no key 'difuse' \(it takes: diffuse\)/),
    refuses('a misspelled field of the fog', () => scene({objects: [ball('a')], ambient: {mpf: 12}}),
        /ambient: no key 'mpf' \(it takes: ior, absorb, emit, meanFreePath, scatter\)/),
    refuses('a misspelled option on a variety', () => one(variety(varieties.kummer, {scael: 2}).clip(ball2())),
        /variety\(\): no key 'scael' \(it takes: scale, view, params\)/),

    //---- something missing ------------------------------------------------------
    refuses('no shape', () => scene({objects: [object('a', {material: clay()})]}), /object 'a': needs shape/),
    refuses('no material', () => scene({objects: [object('a', {shape: lib.sphere({radius: 1})})]}), /'a': needs a material:/),
    refuses('a sheet with no back', () => scene({objects: [sheet('s', {shape: lib.sphere({radius: 1}), front: clay()})]}),
        /sheet 's': needs back/),
    refuses('repeat with no limit', () => one(lib.sphere({radius: 0.3}).repeat({spacing: 1})), /\.repeat\(\): needs limit/),
    refuses('round with nothing given', () => one(lib.sphere({radius: 1}).round()), /\.round\(\): needs how far/),
    refuses('clip with no shape', () => one(lib.sphere({radius: 1}).clip({at: [0, 1, 0]})), /\.clip\(\): needs a shape first/),
    refuses('displace by a field that does not say how steep it is',
        () => one(lib.sphere({radius: 1}).displace(field(glsl`float wob(vec3 q){ return sin(q.x); }`), 0.2)),
        /\.displace\(\): the field 'wob' does not say how steep and how tall it is/),
    refuses('a scene with no objects', () => scene({objects: []}), /objects is a list of object/),
    refuses('a knob with no value', () => one(lib.sphere({radius: knob('amp', {min: 0, max: 2})})), /knob 'amp': needs value/),
    refuses('an equation with a parameter not given', () => one(variety('x^2 + y^2 + z^2 - r').clip(ball2())),
        /variety\(\): the equation needs a value for 'r'/),

    //---- a value of the wrong kind --------------------------------------------
    refuses('at given as a number', () => scene({objects: [ball('a', {at: 3})]}), /'a': at is \[x, y, z\], not 3/),
    refuses('a negative scale', () => scene({objects: [ball('a', {scale: [-1, 1, 1]})]}), /'a': a scale must be greater than 0/),
    refuses('a float knob where a vector goes', () => one(lib.box({halfSize: knob('fk', {value: 1})})),
        /the float knob 'fk' cannot fill a vec3 slot/),
    refuses('a float knob as a colour', () => scene({objects: [ball('a', {material: matte({diffuse: knob('grey', {value: 0.5})})})]}),
        /the float knob 'grey' cannot fill a vec3 slot/),
    refuses('a library shape not called', () => scene({objects: [object('a', {shape: lib.sphere, material: clay()})]}),
        /'a': its shape is not a shape/),
    refuses('a material not called', () => scene({objects: [object('a', {shape: lib.sphere({radius: 1}), material: clay})]}),
        /object 'a': material: expected a material .* This is a function: call it\./),
    refuses('accrete with a gain of 1', () => one(lib.sphere({radius: 1}).accrete({gain: 1})),
        /\.accrete\(\): gain must stay at or above 0 and below 1, not 1/),
    refuses('accrete with a gain knob that can reach 1', () => one(lib.sphere({radius: 1}).accrete({gain: knob('grow', {min: 0, max: 1, value: 0.5})})),
        /\.accrete\(\): gain must stay at or above 0 and below 1, so the knob 'grow' needs its min and max inside that/),
    refuses('radial with a count that is not whole', () => one(lib.box({halfSize: [1, 1, 1]}).radial(2.5)),
        /\.radial\(\): the number of copies is a whole number, 2 or more, not 2\.5/),
    refuses('radial with a float knob', () => one(lib.box({halfSize: [1, 1, 1]}).radial(knob('folds', {min: 2, max: 9, value: 5}))),
        /\.radial\(\): .* the knob 'folds' needs type: 'int' and a min of at least 2/),
    refuses('modify given a statement', () => one(lib.sphere({radius: 1}).modify(glsl`d = d - 0.1;`)),
        /\.modify\(\): needs one expression that gives the new distance/),
    refuses('a bound on an object that is intersected exactly', () => scene({objects: [ball('a', {bound: glsl`length(q) - 2.0`})]}),
        /'a': a bound: is only used when an object is marched/),
    refuses('a sheet face with an inside', () => scene({objects: [sheet('s', {shape: lib.sphere({radius: 1}), front: clay(), back: glass({absorb: [0, 0, 0], ior: 1.5})})]}),
        /sheet 's': back sets the inside of its material .* a sheet has no inside/),
    refuses('the stereo view of a formula in x, y, z', () => one(variety('x^2 + y^2 + z^2 - 1', {view: 'stereo'}).clip(ball2())),
        /the stereo view needs a formula in x, y, z, w/),
    refuses('a view that does not exist', () => one(variety(varieties.kummer, {view: 'afine'}).clip(ball2())),
        /variety\(\): view is 'affine' or 'stereo', not "afine"/),

    //---- names -----------------------------------------------------------------
    refuses('two objects with one name', () => scene({objects: [ball('a'), ball('a')]}), /'a' is the name of 2 objects/),
    refuses('names that differ only by case', () => scene({objects: [ball('rock'), ball('Rock')]}),
        /'rock' and 'Rock' differ only by case/),
    refuses('an object name that is not one word', () => scene({objects: [ball('my ball')]}), /object "my ball": a name is one word/),
    refuses('a knob named like a generated local', () => one(lib.sphere({radius: 1}).carve().clip(plane(), {blend: knob('d2', {value: 0.1})})),
        /knob 'd2': the generated code uses d, d2, q, q2/),
    refuses('a knob and a field with one name', () => scene({objects: [ball('a', {material: matte({
            diffuse: glsl`vec3(${field(glsl`float wob(vec3 q){ return sin(q.x); }`)}(q))*${knob('wob', {value: 1})}`})})]}),
        /'wob' is both a knob and a field/),
    refuses('a knob with the name of a region', () => scene({objects: [
        object('gin', {shape: pint(), materials: {glass: clay(), liquid: matte({diffuse: knob('gin_liquid', {type: 'color', value: [1, 1, 1]})})}})]}),
        /'gin_liquid' is both a knob and an object or region/),

    //---- order ------------------------------------------------------------------
    refuses('round after displace', () => one(lib.sphere({radius: 1}).displace(fbm2Height('bumpsA', 4), 0.2).round(0.1)),
        /\.round\(\) after \.displace\(\): a displaced shape's distance is no longer exact/),
    refuses('shell after displace', () => one(lib.sphere({radius: 1}).displace(fbm2Height('bumpsB', 4), 0.2).shell(0.1)),
        /\.shell\(\) after \.displace\(\)/),
    refuses('carve after displace', () => one(lib.sphere({radius: 1}).displace(fbm2Height('bumpsC', 4), 0.2).carve()),
        /\.carve\(\) after \.displace\(\)/),
    refuses('a nested object listed after its container', () => scene({objects: [ball('outer'), ball('inner', {nestedIn: 'outer'})]}),
        /'inner' is nested in 'outer' but comes after it\. List the inner object first\./),
    refuses('nestedIn naming nothing', () => scene({objects: [ball('inner', {nestedIn: 'outr'}), ball('outer')]}),
        /'inner' is nestedIn 'outr', and there is no object of that name/),

    //---- shapes with several regions ---------------------------------------------
    refuses('material: where materials: is needed', () => scene({objects: [object('b', {shape: pint(), material: clay()})]}),
        /'b': its shape has the regions glass, liquid, so it needs materials: \{glass, liquid\}/),
    refuses('a wrong region name', () => scene({objects: [object('b', {shape: pint(), materials: {glass: clay(), drink: clay()}})]}),
        /needs materials: \{glass, liquid\}, not \{glass, drink\}/),
    refuses('an extra region name', () => scene({objects: [object('b', {shape: pint(), materials: {glass: clay(), liquid: clay(), foam: clay()}})]}),
        /not \{glass, liquid, foam\}/),
    refuses('materials: on a shape with one region', () => scene({objects: [object('a', {shape: lib.sphere({radius: 1}), materials: {glass: clay()}})]}),
        /'a': needs a material: \(materials: is for a shape with several regions\)/),
    refuses('a method on a shape with several regions', () => scene({objects: [object('b', {shape: pint().round(0.1), materials: {glass: clay(), liquid: clay()}})]}),
        /\.round\(\): a shape with several regions \(glass, liquid\) cannot be changed or combined/),

    //---- varieties -----------------------------------------------------------------
    refuses('a variety neither clipped nor bounded', () => one(variety(varieties.kummer)),
        /'a': a variety goes on forever\. Clip it/),
    refuses('a variety shelled but not clipped', () => one(variety(varieties.kummer).shell({inward: 0.02, outward: 0.02})),
        /a variety goes on forever/),
    refuses('one formula name, two different bodies', () => scene({objects: [
        object('v1', {at: [-3, 0, 0], material: clay(), shape: variety(blob('x*x + y*y + z*z - 1.0')).clip(ball2())}),
        object('v2', {at: [3, 0, 0],  material: clay(), shape: variety(blob('x*x + y*y - z*z - 1.0')).clip(ball2())})]}),
        /'v2': two different GLSL functions are named 'blobG' .* for 'v1'\. Rename one\./),

    //---- materials ------------------------------------------------------------------
    refuses('a change to a material written as GLSL', () => scene({objects: [ball('a', {
            material: choose([glsl`q.y > 0.0`, glsl`return defaultMaterial();`], clay()).withSurface({roughness: 0.3})})]}),
        /\.withSurface\(\): a material written as glsl`\.\.\.` has no fields to change/),
    refuses('a name for a choice', () => scene({objects: [ball('a', {material: choose([glsl`q.y > 0.0`, clay()], clay()).named('two')})]}),
        /\.named\(\): only a material made of fields takes a name/),
    refuses('a choice with a branch that bends light', () => scene({objects: [ball('a', {material: choose([glsl`q.y > 0.0`, graded()], clay())})]}),
        /choose\(\): a branch cannot have an index of refraction that varies from point to point/),
    refuses('fog with no fields', () => scene({objects: [ball('a')], ambient: {}}), /ambient: needs at least one field/),


    //---- things that look like those mistakes and are not ------------------------
    accepts('clip, subtract and union after displace', () => one(
        lib.sphere({radius: 1}).displace(fbm2Height('bumpsD', 4), 0.2).clip(plane()).subtract(lib.sphere({radius: 0.3})).union(lib.box({halfSize: [1, 0.1, 1]})))),
    accepts('displace twice', () => one(lib.sphere({radius: 1}).displace(fbm2Height('bumpsE', 4), 0.2).displace(fbm2Height('bumpsF', 9), 0.05))),
    accepts('round, then displace', () => one(lib.box({halfSize: [1, 1, 1]}).round(0.1).displace(fbm2Height('bumpsG', 4), 0.1))),
    accepts('a variety with a bound and no clip', () => one(variety(varieties.kummer), {bound: glsl`length(q) - 2.0`})),
    accepts('a variety shelled, then clipped', () => one(variety(varieties.kummer).shell({inward: 0.02, outward: 0.02}).clip(lib.sphere({radius: 2})))),
    accepts('a nested object listed first', () => scene({objects: [ball('inner', {nestedIn: 'outer'}), ball('outer')]})),
    accepts('a knob named depth', () => one(lib.sphere({radius: knob('depth', {value: 1})}))),
    accepts('an object with no position', () => scene({objects: [object('a', {shape: lib.sphere({radius: 1}), material: clay()})]})),
    accepts('radial with a whole-number knob', () => one(lib.box({halfSize: [1, 1, 1]}).radial(knob('folds', {type: 'int', min: 2, max: 9, value: 5})))),
    accepts('modify with a comparison in it', () => one(lib.sphere({radius: 1}).modify(glsl`(q.y >= 0.0) ? d : max(d, 0.2 - length(q.xz))`))),
    accepts('accrete with a gain just below 1', () => one(lib.sphere({radius: 1}).accrete({gain: knob('grow', {min: 0, max: 0.95, value: 0.5})}))),


    //---- inputs no scene uses, and what they must write ----------------------------

    //the smallest scale multiplies the WHOLE distance: `d - r*s` would round a
    //local distance by a world radius
    writes('scale, then a rounded shape', () => one(lib.box({halfSize: [1, 1, 1]}).round(0.2), {scale: [0.5, 0.5, 0.5]}),
        (g) => has(g, 'return (d - 0.2)*0.5;')),
    writes('one number as a scale', () => one(lib.box({halfSize: [1, 1, 1]}), {scale: 2}),
        (g) => has(g, 'return (p - A_P)/2.0;') ?? has(g, 'return boxDistance(q, vec3(1.0))*2.0;')),

    //the divisor and the bound's reach use the SIZE of the amp: 1 + amp*grad
    //below 1 would overestimate, and a negative reach would shrink the bound
    writes('displace with a negative amp', () => one(lib.sphere({radius: 1}).displace(fbm2Height('bumpsN', 4), -0.3)),
        (g) => has(g, '/(1.0 + 0.3*(2.01*4.0))') ?? has(g, '- 0.5*0.3')),
    writes('displace with a knob that can go negative',
        () => one(lib.sphere({radius: 1}).displace(fbm2Height('bumpsK', 4), knob('ampK', {min: -0.5, max: 0.5, value: 0.1}))),
        (g) => has(g, 'abs(ampK)*(2.01*4.0)') ?? has(g, '0.5*abs(ampK)')),

    writes('a whole-number knob where a float goes', () => one(lib.sphere({radius: knob('ik', {type: 'int', min: 1, max: 3, value: 1})})),
        (g) => has(g, 'sphereTrace(ray, A_P, float(ik))')),

    //a position with a knob in it cannot be a constant: it is written where it is used
    writes('a knob in a position', () => scene({objects: [ball('a', {at: [0, knob('lift', {min: 0, max: 1, value: 0.5}), 0]})]}),
        (g) => has(g, 'vec3(0.0, lift, 0.0)') ?? (g.includes('A_P') ? 'A_P should not be written' : null)),
    writes('an expression in a cutter position', () => one(lib.sphere({radius: 1}).clip(plane(), {at: [0, glsl`0.5*sin(1.0)`, 0]})),
        (g) => has(g, 'q - vec3(0.0, 0.5*sin(1.0), 0.0)')),

    writes('default steps for float and integer knobs', () => {
        knob('amount', {value: 0.5});
        knob('copies', {type: 'int', value: 3, max: 10});
        return one(ball2());
    }, (g, s) => {
        const [amount, copies] = s.knobs;
        if(amount.step !== 0.01 || copies.step !== 1) return 'wrong step for a knob without an explicit step';
        return null;
    }),

    //a saved value (settings.js) replaces the one a knob was declared with
    writes('a saved knob value', () => one(lib.sphere({radius: knob('amp', {min: 0, max: 2, value: 0.5})})),
        (g, s, w) => s.knobs.find(k => k.name === 'amp').value !== 1.25 ? 'the saved 1.25 was not used'
                   : w.length ? `a warning that should not be: ${w[0]}` : null,
        {values: {amp: 1.25}}),
    //one that no longer fits is said, and the scene still runs: a knob gets
    //renamed, or changes type, and its value must not go without a word
    writes('a saved value for no knob, and one of the wrong kind', () => one(lib.sphere({radius: knob('amp', {min: 0, max: 2, value: 0.5})})),
        (g, s, w) => s.knobs[0].value !== 0.5 ? 'a value of the wrong kind was used'
                   : !w.some(m => m.includes("'oldName'")) ? 'nothing said about the value for no knob'
                   : !w.some(m => m.includes("'amp'") && m.includes('wrong kind')) ? 'nothing said about the value of the wrong kind' : null,
        {values: {amp: [1, 2, 3], oldName: 0.7}}),

    //the index of a region light bends inside is read in the object's own frame
    writes('a rotated curved-light region', () => scene({objects: [object('lens', {
            at: [0, 1, 0], rotate: {axis: [0, 0, 1], angle: 30}, shape: lib.box({halfSize: [1, 0.5, 0.5]}), material: graded()})]}),
        (g, s) => has(g, 'return indexField_lens(toLocal_lens(p));') ?? (s.defines.includes('SCENE_HAS_MEDIA') ? null : 'no SCENE_HAS_MEDIA')),

    //one formula used by two objects is written once
    writes('two objects, one formula', () => scene({objects: [
            object('v1', {at: [-3, 0, 0], material: clay(), shape: variety(varieties.kummer).clip(lib.sphere({radius: 2}))}),
            object('v2', {at: [3, 0, 0],  material: clay(), shape: variety(varieties.kummer, {view: 'affine'}).clip(lib.sphere({radius: 2}))})]}),
        (g) => count(g, 'vec4 kummer(') === 1 ? null : `the formula is written ${count(g, 'vec4 kummer(')} times`),

    //a formula kept beside the scene is written once too, in front of the first object that uses it
    writes('two objects, one formula of the scene', () => scene({objects: [
            object('v1', {at: [-3, 0, 0], material: clay(), shape: variety(blob('x*x + y*y + z*z - 1.0')).clip(ball2())}),
            object('v2', {at: [3, 0, 0],  material: clay(), shape: variety(blob('x*x + y*y + z*z - 1.0'), {scale: 2}).clip(ball2())})]}),
        (g) => count(g, 'vec4 blobG(') !== 1 ? `the formula is written ${count(g, 'vec4 blobG(')} times`
             : g.indexOf('vec4 blobG(') > g.indexOf('float sdf_v1(') ? 'the formula comes after the sdf that calls it'
             : has(g, 'varietyDistance(data_v2(2.0*q), 2.0)')),

    //each variety of an object has its own function for the value and gradient
    writes('two varieties in one object', () => one(variety('x^2 + y^2 + z^2 - 1').union(variety('x^2 + y^2 - z^2 - 1')).clip(ball2())),
        (g) => has(g, 'vec4 data_a(vec3 p){') ?? has(g, 'vec4 data_a2(vec3 p){') ?? has(g, 'varietyDistance(data_a2(q), 1.0)')),

    writes('a variety written as GLSL', () => one(variety(glsl`return vec4(2.0*p, dot(p, p) - 1.0);`).clip(ball2())),
        (g) => has(g, 'vec4 data_a(vec3 p){\n    return vec4(2.0*p, dot(p, p) - 1.0);\n}')),

    //a material is changed by a method, and a choice passes the change to every branch
    writes('withSurface and withInterior', () => scene({objects: [ball('a', {
            material: subsurface({absorb: [1, 1, 1], ior: 1.5, meanFreePath: 0.1, scatter: 0.5}).withSurface({roughness: 0.25}).withInterior({meanFreePath: 0.3}).named('mine')})]}),
        (g) => has(g, 'Material m = defaultMaterial();  //mine') ?? has(g, 'm.surf.roughness = 0.25;') ?? has(g, 'm.interior.meanFreePath = 0.3;')
            ?? (g.includes('m.interior.meanFreePath = 0.1;') ? 'the old meanFreePath is still written' : null)),
    writes('withSurface on a choice', () => scene({objects: [ball('a', {
            material: choose([glsl`q.y > 0.0`, glass({absorb: [0, 0, 0], ior: 1.5})], matte({diffuse: [0, 0, 1]})).withSurface({roughness: 0.25})})]}),
        (g) => count(g, 'm.surf.roughness = 0.25;') === 2 ? null : `roughness is written ${count(g, 'm.surf.roughness = 0.25;')} times, not on both branches`),

    //the fields of a material are written with their = signs in one column
    writes('material fields lined up', () => scene({objects: [ball('a', {material: glass({absorb: [0, 0, 0], ior: 1.5})})]}),
        (g) => g.includes('    m.surf.transmit   = 1.0;\n    m.interior.ior    = 1.5;\n    m.interior.absorb = vec3(0.0);') ? null : 'the = signs are not in one column'),

    writes('fog', () => scene({objects: [ball('a')], ambient: fog({meanFreePath: 12})}),
        (g, s) => has(g, 'Medium ambientMedium(){\n    Medium m = defaultMedium();\n    m.meanFreePath = 12.0;\n    m.scatter = 0.49;\n    return m;\n}')
               ?? (s.defines.includes('SCENE_AMBIENT_MEDIUM') ? null : 'no SCENE_AMBIENT_MEDIUM')),

    //a material written as GLSL cannot be read, so the walk through a scattering
    //interior is compiled in, in case it scatters
    writes('a hand-written material', () => scene({objects: [ball('w', {material: glsl`
            Material m = defaultMaterial();
            m.surf.transmit = 1.0;
            m.interior.meanFreePath  = 0.1;
            return m;
        `})]}),
        (g, s) => has(g, 'bool insideOf(int id, vec3 p)') ?? (s.defines.includes('SCENE_SUBSURFACE') ? null : 'no SCENE_SUBSURFACE')),

    writes('a choice with a glass branch', () => scene({objects: [ball('a', {
            material: choose([glsl`q.y > 0.0`, glass({absorb: [0, 0, 0], ior: 1.5})], matte({diffuse: [0, 0, 1]}))})]}),
        (g) => has(g, 'vec3 q = p - A_P;') ?? has(g, 'if(q.y > 0.0){') ?? has(g, 'm.interior.ior = 1.5;')),

    //a sheet's faces are materials like any other
    writes('sheet faces: a choice and a hand-written body', () => scene({objects: [sheet('film', {
            shape: lib.sphere({radius: 1}),
            front: choose([glsl`q.y > 0.0`, matte({diffuse: [1, 0, 0]})], clay()),
            back:  glsl`
                Material m = defaultMaterial();
                m.surf.diffuse = vec3(0.5 + 0.5*sin(q.x));
                return m;
            `})]}),
        (g) => has(g, 'Material material_film(vec3 p, inout vec3 n, bool front){') ?? has(g, 'bool isSheet(int id){ return id == ID_FILM; }')),

    //what a shape can say about a point is given to a material that names it
    writes('shape data in a material value', () => scene({objects: [object('a', {
            shape: lib.room({halfSize: [1, 1, 1]}),
            material: matte({diffuse: glsl`faceData == ROOM_FLOOR ? vec3(1.0) : vec3(0.5)`})})]}),
        (g) => has(g, 'int faceData = roomFaceData(q, vec3(1.0));')),

    //a part placed inside a shape still answers for itself, at its own point
    writes('shape data after placed', () => scene({objects: [object('a', {
            shape: lib.room({halfSize: [1, 1, 1]}).placed({at: [0, 1, 0]}),
            material: matte({diffuse: glsl`faceData == ROOM_FLOOR ? vec3(1.0) : vec3(0.5)`})})]}),
        (g) => has(g, 'int faceData = roomFaceData(q - vec3(0.0, 1.0, 0.0), vec3(1.0));')),

    //several regions: named from the object, filled by one call
    writes('a shape with several regions', () => scene({objects: [object('gin', {at: [0, 1, 0], shape: pint(), materials: {glass: clay(), liquid: clay()}})]}),
        (g) => has(g, 'void sdf_gin(vec3 p, out float gin_glass, out float gin_liquid){')
            ?? has(g, 'filledPintDistance(q, 2.0, 0.75, 1.5, 0.01, 1.0, gin_glass, gin_liquid);')
            ?? has(g, 'sdf_gin(p, gSDF[ID_GIN_GLASS], gSDF[ID_GIN_LIQUID]);')),
];
