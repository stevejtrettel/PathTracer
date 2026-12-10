//-------------------------------------------------
// Studio presets: the room, the light, and fog
//
// A preset is a plain function over the public scene vocabulary, written
// once and imported by any scene. Presets import from the generator; the
// generator never imports a preset.
//-------------------------------------------------

import {object, knob, glsl, lib, choose} from '../scenegen/index.js';
import {light, matte} from './materials.js';


//fog in the open air, for a scene's `ambient:` key. The fields are the Medium
//model's own: mfp is the scatter mean free path, blur the phase width (0 to 1),
//absorb and emit are optional [r,g,b]. One left out is not emitted.
export function fog({mfp, blur = 0.7, absorb, emit} = {}){
    if(mfp === undefined) throw new Error('scenegen: fog() needs mfp (the scatter mean free path)');
    return {mfp, blur, absorb, emit};
}


//a sphere that emits light, with no knobs
export function sphereLight({at, radius, color = [0.9, 0.9, 0.9], power = 100, name = 'light'} = {}){
    return object(name, {
        at,
        shape: lib.sphere({radius}),
        material: light({emit: glsl`${power}*${color}`}),
    });
}


//the closed room, seen from inside. It is one object whose solid is everything
//outside the box, and its material is chosen by which wall was hit. It declares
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
    const k = (name, defaults) => knob(name, {...defaults, ...(knobs[name] ?? {})});

    const slate = [0.1006, 0.1194, 0.1412];      //every wall starts this colour
    const roomLight  = k('roomLight',  {label: 'Room Light', min: 0, max: 2, step: 0.01, value: 0.5});
    const floorColor = k('floorColor', {type: 'color', label: 'Floor',      value: slate});
    const warmColor  = k('warmColor',  {type: 'color', label: 'Left Wall',  value: slate});
    const coolColor  = k('coolColor',  {type: 'color', label: 'Right Wall', value: slate});
    const wallColor  = k('wallColor',  {type: 'color', label: 'Walls',      value: slate});
    //there is no roughness knob: the walls are matte, so they have no
    //reflection for a roughness to blur

    return object('room', {
        at: center,
        shape: lib.room({halfSize: half}),
        comment: 'the room SOLID is everything outside the box, so its interior is open air and\n'
               + 'regionAt() returns ID_NONE there',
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
