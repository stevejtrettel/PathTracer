// The generator's own test: small scenes, each built to hit one thing.
//
//   refuses    a mistake in a scene file. the generator must refuse it, and the
//              message must say what is wrong (js/scenegen/check.js). nearly all
//              of these used to produce a wrong picture and no message at all
//   accepts    something that looks like one of those mistakes and is not
//   writes     an input no scene in scenes/ uses, and the GLSL it must give
//
//   npm run gen -- --checks
import {scene, object, sheet, lib, knob, glsl, field, material, choose, variety, varieties} from '../../js/scenegen/index.js';
import {matte, glass, fbm2Height} from '../../js/presets/index.js';

const clay  = () => matte({diffuse: [0.7, 0.7, 0.7]});
const ball  = (name, more = {}) => object(name, {at: [0, 1, 0], shape: lib.sphere({radius: 1}), material: clay(), ...more});
const one   = (shape, more = {}) => scene({objects: [object('a', {at: [0, 1, 0], shape, material: clay(), ...more})]});
const pint  = () => lib.filledPint({height: 2, base: 0.75, flare: 1.5, thickness: 0.01, level: 1});
const plane = () => lib.plane({normal: [0, 1, 0]});
//a region light bends inside: its index is an expression of the point
const graded = () => material({surf: {transmit: 1.0}, interior: {ior: glsl`1.0 + 0.4*exp(-dot(q, q))`}});

const has   = (text, piece) => text.includes(piece) ? null : `missing: ${piece}`;
const count = (text, piece) => text.split(piece).length - 1;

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
        /scene: no key 'obejcts' \(it takes: objects, sky, march, glsl, ambient\)/),
    refuses('a misspelled option on a method', () => one(lib.sphere({radius: 1}).clip(plane(), {blnd: 0.2})),
        /\.clip\(\): no option 'blnd' \(it takes: at, blend\)/),
    refuses('a misspelled option on carve', () => one(lib.sphere({radius: 1}).carve({errosion: 0.2})),
        /\.carve\(\): no option 'errosion' \(it takes: octaves, erosion, gain, blend, seed\)/),
    refuses('a misspelled parameter of a library shape', () => one(lib.sphere({raduis: 1})),
        /sphere: no parameter 'raduis'/),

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

    //---- a value of the wrong kind --------------------------------------------
    refuses('at given as a number', () => scene({objects: [ball('a', {at: 3})]}), /'a': at is \[x, y, z\], not 3/),
    refuses('a negative scale', () => scene({objects: [ball('a', {scale: [-1, 1, 1]})]}), /'a': a scale must be greater than 0/),
    refuses('a float knob where a vector goes', () => one(lib.box({halfSize: knob('fk', {value: 1})})),
        /the float knob 'fk' cannot fill a vec3 slot/),
    refuses('a float knob as a colour', () => scene({objects: [ball('a', {material: matte({diffuse: knob('grey', {value: 0.5})})})]}),
        /the float knob 'grey' cannot fill a vec3 slot/),
    refuses('a library shape not called', () => scene({objects: [object('a', {shape: lib.sphere, material: clay()})]}),
        /'a': its shape is not a shape/),

    //---- names -----------------------------------------------------------------
    refuses('two objects with one name', () => scene({objects: [ball('a'), ball('a')]}), /'a' is the name of 2 objects/),
    refuses('names that differ only by case', () => scene({objects: [ball('rock'), ball('Rock')]}),
        /'rock' and 'Rock' differ only by case/),
    refuses('an object name that is not one word', () => scene({objects: [ball('my ball')]}), /object "my ball": a name is one word/),
    refuses('a knob named like a generated local', () => one(lib.sphere({radius: 1}).carve().clip(plane(), {blend: knob('d2', {value: 0.1})})),
        /knob 'd2': the generated code uses d, d2, q, q2/),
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
        object('v1', {at: [-3, 0, 0], material: clay(), bound: glsl`length(q) - 2.0`,
                      shape: variety({fns: 'float blobG(float x, float y, float z){ return x*x + y*y + z*z - 1.0; }'})}),
        object('v2', {at: [3, 0, 0], material: clay(), bound: glsl`length(q) - 2.0`,
                      shape: variety({fns: 'float blobG(float x, float y, float z){ return x*x + y*y - z*z - 1.0; }'})})]}),
        /variety function 'blobG' is defined by both .* with different bodies/),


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


    //---- inputs no scene uses, and what they must write ----------------------------

    //the smallest scale multiplies the WHOLE distance: `d - r*s` would round a
    //local distance by a world radius
    writes('scale, then a rounded shape', () => one(lib.box({halfSize: [1, 1, 1]}).round(0.2), {scale: [0.5, 0.5, 0.5]}),
        (g) => has(g, 'return (d - 0.2) * 0.5;')),
    writes('one number as a scale', () => one(lib.box({halfSize: [1, 1, 1]}), {scale: 2}),
        (g) => has(g, 'return (p - A_P) / 2.0;') ?? has(g, ') * 2.0;')),

    //the divisor and the bound's reach use the SIZE of the amp: 1 + amp*grad
    //below 1 would overestimate, and a negative reach would shrink the bound
    writes('displace with a negative amp', () => one(lib.sphere({radius: 1}).displace(fbm2Height('bumpsN', 4), -0.3)),
        (g) => has(g, '/(1.0 + 0.3*(2.01*4.0))') ?? has(g, '- 0.5*0.3')),
    writes('displace with a knob that can go negative',
        () => one(lib.sphere({radius: 1}).displace(fbm2Height('bumpsK', 4), knob('ampK', {min: -0.5, max: 0.5, value: 0.1}))),
        (g) => has(g, 'abs(ampK)*(2.01*4.0)') ?? has(g, '0.5*abs(ampK)')),

    writes('a whole-number knob where a float goes', () => one(lib.sphere({radius: knob('ik', {type: 'int', min: 1, max: 3, value: 1})})),
        (g) => has(g, 'sphereTrace(tv, A_P, float(ik))')),

    //a position with a knob in it cannot be a constant: it is written where it is used
    writes('a knob in a position', () => scene({objects: [ball('a', {at: [0, knob('lift', {min: 0, max: 1, value: 0.5}), 0]})]}),
        (g) => has(g, 'vec3(0.0, lift, 0.0)') ?? (g.includes('A_P') ? 'A_P should not be written' : null)),
    writes('an expression in a cutter position', () => one(lib.sphere({radius: 1}).clip(plane(), {at: [0, glsl`0.5*sin(1.0)`, 0]})),
        (g) => has(g, 'q - vec3(0.0, 0.5*sin(1.0), 0.0)')),

    //a saved value (settings.js) replaces the one a knob was declared with
    writes('a saved knob value', () => one(lib.sphere({radius: knob('amp', {min: 0, max: 2, value: 0.5})})),
        (g, s) => s.params.find(k => k.name === 'amp').value === 1.25 ? null : 'the saved 1.25 was not used',
        {values: {amp: 1.25}}),

    //the index of a region light bends inside is read in the object's own frame
    writes('a rotated curved-light region', () => scene({objects: [object('lens', {
            at: [0, 1, 0], rotate: {axis: [0, 0, 1], angle: 30}, shape: lib.box({halfSize: [1, 0.5, 0.5]}), material: graded()})]}),
        (g, s) => has(g, 'return indexField_lens(toLocal_lens(p));') ?? (s.defines.includes('SCENE_HAS_MEDIA') ? null : 'no SCENE_HAS_MEDIA')),

    //one formula used by two objects is written once
    writes('two objects, one formula', () => scene({objects: [
            object('v1', {at: [-3, 0, 0], material: clay(), shape: variety(varieties.kummer).clip(lib.sphere({radius: 2}))}),
            object('v2', {at: [3, 0, 0],  material: clay(), shape: variety(varieties.kummer, {view: 'affine'}).clip(lib.sphere({radius: 2}))})]}),
        (g) => count(g, 'vec4 kummer(') === 1 ? null : `the formula is written ${count(g, 'vec4 kummer(')} times`),

    //a material written as GLSL cannot be read, so the walk through a scattering
    //interior is compiled in, in case it scatters
    writes('a hand-written material', () => scene({objects: [ball('w', {material: glsl`
            Material m = defaultMaterial();
            m.surf.transmit = 1.0;
            m.interior.mfp  = 0.1;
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
        (g) => has(g, 'Material material_film(vec3 p, inout Vector n, bool front){') ?? has(g, 'bool isSheet(int id){ return id == ID_FILM; }')),

    //what a shape can say about a point is given to a material that names it
    writes('shape data in a material value', () => scene({objects: [object('a', {
            shape: lib.room({halfSize: [1, 1, 1]}),
            material: matte({diffuse: glsl`faceData == ROOM_FLOOR ? vec3(1.0) : vec3(0.5)`})})]}),
        (g) => has(g, 'int faceData = roomFaceData(q, vec3(1.0));')),

    //several regions: named from the object, filled by one call
    writes('a shape with several regions', () => scene({objects: [object('gin', {at: [0, 1, 0], shape: pint(), materials: {glass: clay(), liquid: clay()}})]}),
        (g) => has(g, 'void sdf_gin(vec3 p, out float gin_glass, out float gin_liquid){')
            ?? has(g, 'filledPintDistance(q, 2.0, 0.75, 1.5, 0.01, 1.0, gin_glass, gin_liquid);')
            ?? has(g, 'sdf_gin(p, gSDF[ID_GIN_GLASS], gSDF[ID_GIN_LIQUID]);')),
];
