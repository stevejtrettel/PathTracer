//-------------------------------------------------
// STUDIO PRESETS — the room and the light every scene shares
//
// A preset is CONTENT, not mechanism: plain JS over the public scenegen
// schema, written once, imported everywhere. Nothing in js/scenegen/ knows
// these exist — presets import FROM the generator, never the reverse.
//-------------------------------------------------

import {object, knob, glsl, lib, choose} from '../scenegen/index.js';
import {light, matte} from './materials.js';


//open-air fog: the medium of region ID_NONE (mfp = scatter mean free path,
//blur = phase width 0..1, absorb/emit optional [r,g,b]). Field names are the
//Medium model's own (no renames). Pass to a scene's `ambient:` key.
export function fog({mfp, blur = 0.7, absorb, emit} = {}){
    if(mfp === undefined) throw new Error('scenegen: fog() needs mfp (the scatter mean free path)');
    const m = {mfp, blur};
    if(absorb !== undefined) m.absorb = absorb;
    if(emit   !== undefined) m.emit   = emit;
    return m;
}


//a spherical emitter. The knobless studio light every scene shares.
export function sphereLight({at, radius, color = [0.9, 0.9, 0.9], power = 100, name = 'light'} = {}){
    return object(name, {
        at,
        shape: lib.sphere({radius}),
        material: light({emit: glsl`${power}*${color}`}),
    });
}


//the closed room, seen from inside: ONE region whose solid is everything
//outside the box, with the six walls as a material field over it (roomFace
//picks the wall). Declares the shared room knobs; per-scene values come from
//settings.js as usual. The name is fixed — the material body references the
//object's own ROOM_HALFSIZE const.
const ROOM_KNOBS = ['roomLight', 'floorColor', 'warmColor', 'coolColor', 'wallColor'];

export function room({center, half, knobs = {}} = {}){
    //declaration overrides per knob name (ranges, defaults): a scene that
    //wants a hotter ceiling passes knobs: {roomLight: {max: 3}}. An override
    //for a knob the room does not have would silently do nothing — refuse it.
    for(const name of Object.keys(knobs)){
        if(!ROOM_KNOBS.includes(name)){
            throw new Error(`room(): no knob '${name}' to override (have: ${ROOM_KNOBS.join(', ')})`);
        }
    }
    const k = (name, defaults) => knob(name, {...defaults, ...(knobs[name] ?? {})});

    const slate = [0.1006, 0.1194, 0.1412];      //the default wall colour, everywhere
    const roomLight  = k('roomLight',  {label: 'Room Light', min: 0, max: 2, step: 0.01, value: 0.5});
    const floorColor = k('floorColor', {type: 'color', label: 'Floor',      value: slate});
    const warmColor  = k('warmColor',  {type: 'color', label: 'Left Wall',  value: slate});
    const coolColor  = k('coolColor',  {type: 'color', label: 'Right Wall', value: slate});
    const wallColor  = k('wallColor',  {type: 'color', label: 'Walls',      value: slate});
    //(no Wall Roughness: the walls are matte — with no gloss and no index step
    //there is no reflection for a roughness to blur, so that knob did nothing)

    return object('room', {
        at: center,
        shape: lib.room({halfSize: half}),
        comment: 'the room SOLID is everything outside the box, so its interior is open air and\n'
               + 'regionAt() returns ID_NONE there',
        //faceData is a shape DATA output (room.glsl): the emitter supplies it to
        //any value or condition that names it (docs/shape-data.md). The ceiling
        //is the light; every other wall is matte.
        material: choose(
            [glsl`faceData == ROOM_CEILING`, light({emit: glsl`${roomLight}*vec3(1.0)`})],
            [glsl`faceData == ROOM_FLOOR`,   matte({diffuse: floorColor})],
            [glsl`faceData == ROOM_LEFT`,    matte({diffuse: warmColor})],
            [glsl`faceData == ROOM_RIGHT`,   matte({diffuse: coolColor})],
            matte({diffuse: wallColor}),
        ),
    });
}
