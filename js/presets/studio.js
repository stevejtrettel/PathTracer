//-------------------------------------------------
// Studio presets: the room, the light, and fog
//
// A preset is a plain function over the public scene vocabulary, written
// once and imported by any scene. Presets import from the generator; the
// generator never imports a preset.
//-------------------------------------------------

import {trace, knob, glsl, isGlsl, lit, scalar, take, REQUIRED, fail} from '../scenegen/index.js';
import {light, matte, gloss} from './materials.js';


//fog in the open air, for a scene's `ambient:` key. The fields are the Medium
//model's own. meanFreePath sets the average flight length and scatter the turn.
//absorb and emit are optional [r,g,b]. One left out is not emitted.
export function fog(spec){
    return take('fog()', spec, {meanFreePath: REQUIRED, scatter: 0.49, absorb: undefined, emit: undefined});
}


// Power and color can each be a whole expression.
function lamp(power, color){
    const intensity = scalar(power);
    lit('vec3', color);
    const group = value => isGlsl(value) ? glsl`(${value})` : value;
    return light({emit: glsl`${group(intensity)}*${group(color)}`});
}

// Put these in lights to guide diffuse bounces. For a bulb that belongs
// to a sculpture, an ordinary solid with light({emit}) is enough.
export function sphereLight(options){
    const {at, radius, color, power, name, enabled} = take('sphereLight()', options, {
        at: undefined, radius: undefined, color: [0.9, 0.9, 0.9], power: 100, name: 'light', enabled: undefined,
    });
    return trace.ball(name, {
        at,
        radius,
        enabled,
        material: lamp(power, color),
    });
}


// A two-sided softbox. u and v point from the centre to the edge midpoints.
export function quadLight(options){
    const {at, u, v, color, power, name, enabled} = take('quadLight()', options, {
        at: undefined, u: undefined, v: undefined, color: [1, 1, 1], power: 100, name: 'light', enabled: undefined,
    });
    return trace.quad(name, {
        at,
        u, v,
        enabled,
        material: lamp(power, color),
    });
}


// A closed room seen from inside. Its material depends on the wall hit. It declares
//the room knobs; each scene's values for them are in its settings.js.
const ROOM_KNOBS = ['roomLight', 'floorColor', 'warmColor', 'coolColor', 'wallColor'];

export function room(options){
    const {center, half, knobs} = take('room()', options, {center: undefined, half: undefined, knobs: {}});
    //a scene may change a knob's declaration (its range, its starting value):
    //for a brighter ceiling, pass knobs: {roomLight: {max: 3}}. A name the room
    //does not have is an error.
    for(const name of Object.keys(knobs)){
        if(!ROOM_KNOBS.includes(name)){
            throw new Error(`room(): no knob '${name}' to override (have: ${ROOM_KNOBS.join(', ')})`);
        }
    }
    const k = (name, defaults) => knob(name, {group: 'Room', ...defaults, ...(knobs[name] ?? {})});

    const slate = [0.1006, 0.1194, 0.1412];      //every wall starts this colour
    const roomLight  = k('roomLight',  {label: 'Room Light', min: 0, max: 2, step: 0.01, value: 0.5});
    const floorColor = k('floorColor', {type: 'color', label: 'Floor',      value: slate});
    const warmColor  = k('warmColor',  {type: 'color', label: 'Left Wall',  value: slate});
    const coolColor  = k('coolColor',  {type: 'color', label: 'Right Wall', value: slate});
    const wallColor  = k('wallColor',  {type: 'color', label: 'Walls',      value: slate});
    //there is no roughness knob: the walls are matte, so they have no
    //reflection for roughness to blur

    const bounds = {at: center, halfSize: half};
    const ceiling = trace.roomPanel('ceiling', {
        ...bounds,
        outward: [0, 1, 0],
        material: light({emit: glsl`${roomLight}*vec3(1.0)`}),
    });
    const walls = trace.room('room', {
        ...bounds,
        material: matte({diffuse: wallColor})
            .where(glsl`faceData == ROOM_RIGHT`, matte({diffuse: coolColor}))
            .where(glsl`faceData == ROOM_LEFT`, matte({diffuse: warmColor}))
            .where(glsl`faceData == ROOM_FLOOR`, matte({diffuse: floorColor})),
    });
    return {environment: walls, lights: [ceiling]};
}


// A long reflected strip reveals small changes in roughness and normal.
export function rakingLight(){
    return {
        environment: trace.halfSpace('ground', {
            normal: [0, 1, 0],
            material: matte({diffuse: [0.04, 0.035, 0.03]}),
        }),
        lights: [
            quadLight({
                name: 'strip', at: [0, 2.65, -6],
                u: [4, 0, 0], v: [0, 0.54, 0], power: 2.5,
            }),
            quadLight({
                name: 'key', at: [-4, 4, 3],
                u: [2, 0, 2], v: [0, 2, 0], power: 2,
            }),
        ],
        sky: {type: 'gradient', top: [0.32, 0.36, 0.42], bottom: [0.08, 0.07, 0.06]},
    };
}

// A broad window above and behind the table shines through thin objects.
export function backlitTable(){
    return {
        environment: trace.halfSpace('table', {
            normal: [0, 1, 0],
            material: matte({diffuse: [0.046, 0.036, 0.038]}),
        }),
        lights: [
            quadLight({
                name: 'window', at: [0, 4.8, -4],
                u: [6, 0, 0], v: [0, 1.5, 1.5],
                power: 9, color: [1, 0.88, 0.68],
            }),
            quadLight({
                name: 'fill', at: [-6, 3, 5],
                u: [1.2, 0, 1.2], v: [0, 2.5, 0],
                power: 2, color: [0.81, 0.91, 1],
            }),
            quadLight({
                name: 'strip', at: [7, 2.5, 4],
                u: [0, 2.4, 0], v: [0, 0, 0.55], power: 3,
            }),
        ],
        sky: {type: 'gradient', top: [0.14, 0.17, 0.24], bottom: [0.04, 0.03, 0.02]},
    };
}

// A tabletop studio. Look toward -z, with the subject at x = z = 0.
// size is the radius of a typical object. Scale the lights with the room
// so their apparent size stays the same.
export function studio(options){
    const {floor, size, color} = take('studio()', options, {floor: 0, size: 1, color: [0.075, 0.10, 0.14]});
    if(!(size > 0)) throw new Error('studio(): size must be positive');
    const power = (name, label, value) => knob(name, {
        group: 'Studio', label, min: 0, max: 20, step: 0.1, value,
    });
    const key = power('studioKey', 'Key', 9);
    const rim = power('studioRim', 'Rim', 9);
    const fill = power('studioFill', 'Fill', 3);
    const paper = knob('studioColor', {group: 'Studio', label: 'Backdrop', type: 'color', value: color});

    const at = (x, y, z) => [size*x, floor + size*y, size*z];

    const backdrop = trace.cove('backdrop', {
        at: at(0, 6, 3),
        halfSize: [10*size, 6*size, 11*size],
        radius: 3*size,
        material: gloss({diffuse: paper, gloss: 0.018, roughness: 0.35}),
    });

    // At the lower edge (y = 1) the cove curves in to x = 7 + sqrt(5).
    // Keep the full height clear of the wall and face both panels inward.
    const strip = (name, side) => quadLight({
        name, at: at(side*9.1, 4, 3), power: fill,
        u: [0, 3*size, 0], v: [0, 0, -side*1.9*size],
    });

    return {
        environment: backdrop,
        lights: [
            sphereLight({name: 'key', at: at(-4, 6, 3), radius: 2*size, power: key, color: [1, 0.89, 0.76]}),
            sphereLight({name: 'rim', at: at(5, 8, -3), radius: 1.7*size, power: rim, color: [0.6, 0.8, 1]}),
            strip('leftFill', -1),
            strip('rightFill', 1),
        ],
    };
}

// Daylight on a tabletop at y = 0, viewed from +z. The two windows
// are each a single light for sampling. Thin quads just inside the
// bright pane cast shadows and split its reflection in curved glass.
export function windowRoom(options){
    const {table, size, power, fill, windowZ} = take('windowRoom()', options, {
        table: REQUIRED, size: 1, power: 6, fill: 2.5, windowZ: -1.5,
    });
    if(!Number.isFinite(size) || size <= 0) fail('windowRoom(): size must be positive');
    if(!Number.isFinite(windowZ)) fail('windowRoom(): windowZ must be a number');
    if(![power,fill].every(x => Number.isFinite(x) && x >= 0 && x <= 16)){
        fail('windowRoom(): power and fill must be between 0 and 16');
    }
    const scale = v => v.map(x => x*size);
    const panel = (name,at,u,v,material) => trace.quad(name, {
        at: scale(at), u: scale(u), v: scale(v), material,
    });
    const brightness = (name,label,value) => knob(name, {
        label, value, group: 'Daylight', min: 0, max: 16, step: 0.05,
    });
    const frame = matte({diffuse: [0.056,0.042,0.03]});
    const plaster = matte({diffuse: [0.67,0.59,0.49]});
    return {
        lights: [
            quadLight({name: 'window', at: scale([-6.2,3.4,windowZ]),
                u: scale([0,2.8,0]), v: scale([0,0,2.52]), color: [1,0.863,0.698],
                power: brightness('daylight','Window',power)}),
            quadLight({name: 'skylight', at: scale([6.2,3.8,-2.7]),
                u: scale([0,2.75,0]), v: scale([0,0,1.22]), color: [0.7,0.835,1],
                power: brightness('skyFill','Cool fill',fill)}),
        ],
        environment: [
            trace.halfSpace('table', {normal: [0,1,0], material: table}),
            panel('mullion',[-6.14,3.4,windowZ],[0,2.83,0],[0,0,0.122],frame),
            panel('rail',[-6.13,3.02,windowZ],[0,0.112,0],[0,0,2.54],frame),
            panel('reveal',[-6.17,3.45,windowZ+4.35],[0,3.45,0],[0,0,1.83],plaster),
            panel('bounce',[6.2,4,2.55],[0,4,0],[0,0,3.96],plaster),
            panel('farWall',[0,4.5,13],[8,0,0],[0,4.5,0],plaster),
            // A dark upper cabinet breaks up broad reflections on polished metal.
            panel('cabinet',[3.45,5.6,-5.2],[2.13,0,0],[0,2.4,0],frame),
        ],
        sky: {type: 'gradient', top: [0.47,0.51,0.595], bottom: [0.108,0.09,0.079]},
    };
}

// A vertical window and two narrow softboxes for curved, polished subjects.
// Size is the approximate subject radius. Omit floor for a suspended study.
export function portraitStudio(options){
    const {size, floor, color, key, rim, fill} = take('portraitStudio()', options, {
        size: 1, floor: null, color: [0.04, 0.05, 0.07], key: 8, rim: 14, fill: 3,
    });
    if(!Number.isFinite(size) || size <= 0) fail('portraitStudio(): size must be positive');
    if(floor !== null && !Number.isFinite(floor)) fail('portraitStudio(): floor must be a number');
    const v = (x, y, z) => [x*size, y*size, z*size];
    const paper = gloss({diffuse: color, gloss: 0.012, roughness: 0.42});
    const environment = floor === null
        ? trace.quad('paper', {
            at: v(0, 0, -4), u: v(9, 0, 0), v: v(0, 9, 0), material: paper,
        })
        : trace.cove('sweep', {
            at: [0, floor + 7*size, 4*size], halfSize: v(10, 7, 10),
            radius: 2*size, material: paper,
        });

    return {
        environment,
        lights: [
            quadLight({
                name: 'window', at: v(-3, 2.6, 2.2), u: v(1, 0, 1.2), v: v(0, 2.1, 0),
                power: key, color: [1, 0.87, 0.73],
            }),
            quadLight({
                name: 'edge', at: v(4.25, 2.15, -2.3), u: v(0.45, 0, 0.72), v: v(0, 2, 0),
                power: rim, color: [0.64, 0.81, 1],
            }),
            quadLight({
                name: 'strip', at: v(2.7, 0.35, 2.9), u: v(0.27, 0, -0.27), v: v(0, 1.25, 0),
                power: fill,
            }),
        ],
        sky: {type: 'gradient', top: [0.24, 0.27, 0.33], bottom: [0.016, 0.012, 0.01]},
    };
}
