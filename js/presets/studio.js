//-------------------------------------------------
// Studio presets: the room, the light, and fog
//
// A preset is a plain function over the public scene vocabulary, written
// once and imported by any scene. Presets import from the generator; the
// generator never imports a preset.
//-------------------------------------------------

import {solid, knob, glsl, lib, choose, take, REQUIRED} from '../scenegen/index.js';
import {light, matte, gloss} from './materials.js';


//fog in the open air, for a scene's `ambient:` key. The fields are the Medium
//model's own. meanFreePath sets the average flight length and scatter the turn.
//absorb and emit are optional [r,g,b]. One left out is not emitted.
export function fog(spec){
    return take('fog()', spec, {meanFreePath: REQUIRED, scatter: 0.49, absorb: undefined, emit: undefined});
}


//a sphere that emits light, with no knobs
export function sphereLight({at, radius, color = [0.9, 0.9, 0.9], power = 100, name = 'light'} = {}){
    return solid(name, {
        at,
        shape: lib.ball({radius}),
        material: light({emit: glsl`${power}*${color}`}),
    });
}


// A two-sided softbox. u and v point from the centre to the edge midpoints.
export function quadLight({at, u, v, color = [1, 1, 1], power = 100, name = 'light'} = {}){
    return solid(name, {
        at,
        shape: lib.quad({u, v}),
        material: light({emit: glsl`${power}*${color}`}),
    });
}


// A closed room seen from inside. Its material depends on the wall hit. It declares
//the room knobs; each scene's values for them are in its settings.js.
const ROOM_KNOBS = ['roomLight', 'floorColor', 'warmColor', 'coolColor', 'wallColor'];

export function room({center, half, knobs = {}} = {}){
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

    return solid('room', {
        at: center,
        shape: lib.room({halfSize: half}),
        //faceData says which wall was hit. It is data the room shape reports
        //(room.glsl, docs/shape-data.md). The ceiling is the light and the
        //other walls are matte.
        material: choose(
            [glsl`faceData == ROOM_CEILING`, light({emit: glsl`${roomLight}*vec3(1.0)`})],
            [glsl`faceData == ROOM_FLOOR`,   matte({diffuse: floorColor})],
            [glsl`faceData == ROOM_LEFT`,    matte({diffuse: warmColor})],
            [glsl`faceData == ROOM_RIGHT`,   matte({diffuse: coolColor})],
            matte({diffuse: wallColor}),
        ),
    });
}


// A tabletop studio. Look toward -z, with the subject at x = z = 0.
// size is the radius of a typical object. Scale the lights with the room
// so their apparent size stays the same.
export function studio({floor = 0, size = 1, color = [0.075, 0.10, 0.14]} = {}){
    if(!(size > 0)) throw new Error('studio(): size must be positive');
    const power = (name, label, value) => knob(name, {
        group: 'Studio', label, min: 0, max: 20, step: 0.1, value,
    });
    const key = power('studioKey', 'Key', 9);
    const rim = power('studioRim', 'Rim', 9);
    const fill = power('studioFill', 'Fill', 3);
    const paper = knob('studioColor', {group: 'Studio', label: 'Backdrop', type: 'color', value: color});

    const at = (x, y, z) => [size*x, floor + size*y, size*z];

    const backdrop = solid('backdrop', {
        at: at(0, 6, 3),
        shape: lib.cove({halfSize: [10*size, 6*size, 11*size], radius: 3*size}),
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

// Open display with low circular plinths. The top of each is y = 0.
// Return the objects separately so authors can add their own exhibits.
export function gallery({positions = [0], size = 1, color = [0.048,0.044,0.04]} = {}){
    const power = (name, label, value) => knob(name, {
        group: 'Gallery lighting', label, min: 0, max: 18, step: 0.1, value,
    });
    const key = power('galleryKey', 'Warm key', 5);
    const rim = power('galleryRim', 'Edge light', 8);
    const fill = power('galleryFill', 'Cool fill', 2);
    const stone = gloss({diffuse: color, gloss: 0.055, roughness: 0.29});
    const objects = positions.map((x, i) => solid('plinth'+i, {
        at: [x,-0.19*size,0],
        shape: lib.cylinder({radius: 1.12*size, height: 0.17*size, rounded: 0.02*size}),
        material: stone,
    }));
    const at = (x,y,z) => [size*x,size*y,size*z];
    return {
        objects,
        environment: solid('floor', {
            at: at(0,-0.38,0), shape: lib.halfSpace({normal: [0,1,0]}),
            material: matte({diffuse: [0.025,0.034,0.05]}),
        }),
        lights: [
            sphereLight({name: 'key', at: at(-4,6,4), radius: 2.6*size, power: key, color: [1,0.87,0.7]}),
            sphereLight({name: 'rim', at: at(1,5,-4), radius: 1.75*size, power: rim, color: [1,0.91,0.81]}),
            sphereLight({name: 'fill', at: at(5,3,3), radius: 2*size, power: fill, color: [0.58,0.78,1]}),
        ],
        sky: {type: 'gradient', top: [0.34,0.42,0.55], bottom: [0.018,0.024,0.036]},
    };
}
