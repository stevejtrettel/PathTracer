// Evaluate the tracer's scene functions directly. One float pixel holds
// four measurements, with no camera, random samples or tone mapping.
import ComputeShader from '../../js/ComputeShader.js';
import buildShaders from '../../js/shaderData/buildShaders.js';
import {prepareKnobs} from '../../js/shaderData/engineKnobs.js';
import {scene, solid, surface, lib, material, emit, field, knob, glsl, variety, varieties, profile} from '../../js/scenegen/index.js';

export function checkGeometry(){
    const gl = document.createElement('canvas').getContext('webgl2');
    if(!gl?.getExtension('EXT_color_buffer_float')) throw new Error('Geometry tests require float render targets');

    let count = 0;
    function check(name, description, body, expected){
        const generated = emit(description);
        const knobs = prepareKnobs(generated.knobs, {});
        const {tracer} = buildShaders(generated, {}, knobs);
        tracer.shader = `#define main tracerMain
${tracer.shader}
#undef main
void main(){
    ${body}
}`;
        const pass = new ComputeShader(tracer, gl, {x: 1, y: 1}, 1);
        if(!gl.getProgramParameter(pass.program, gl.LINK_STATUS)){
            throw new Error(name + ': ' + gl.getProgramInfoLog(pass.program));
        }
        pass.render();
        const values = pass.readPixel(0, 0);
        if(gl.getError() !== gl.NO_ERROR || values.some((v, i) => !Number.isFinite(v) || Math.abs(v - expected[i]) > 1e-5)){
            throw new Error(`${name}: expected [${expected}], got [${values}]`);
        }
        count++;
    }

    const sphere = lib.ball({radius: 1});
    const clay = material({surface: {diffuse: [0.5, 0.5, 0.5]}});
    const object = (name, shape, options) => solid(name, {shape, material: clay, ...options});
    const one = shape => scene({objects: [object('a', shape)]});

    // The centre moves from (3,0,0) to (0,3,0). The radius is two.
    const size = knob('size', {min: 0.1, max: 3, value: 2});
    check('transform order', one(sphere.scale(size).translate([3, 0, 0]).rotate([0, 0, 1], 90)), `
        fragColor = vec4(sdfOf(ID_A, vec3(0,3,0)), sdfOf(ID_A, vec3(0,5,0)),
                         sdfOf(ID_A, vec3(0,6,0)), sdfOf(ID_A, vec3(0)));
    `, [-2, 0, 1, 1]);

    // The clipped solid has a flat cap. The clipped sheet has an open rim.
    const plane = lib.halfSpace({normal: [0, 1, 0]});
    check('solid and sheet clipping', scene({objects: [
        object('closed', sphere, {clip: plane}),
        surface('openDome', {shape: sphere, clip: plane, front: clay, back: clay}),
    ]}), `
        sdfAll(vec3(0));
        vec2 cap = vec2(gSDF[ID_CLOSED], gSDF[ID_OPENDOME]);
        sdfAll(vec3(0,-0.5,0));
        fragColor = vec4(cap, gSDF[ID_CLOSED], gSDF[ID_OPENDOME]);
    `, [0, 1, -0.5, 0.5]);

    // 0.1*(r-1) - 0.2 vanishes at radius 3. A stale unit bound misses it.
    check('growth after rescaling the field', one(sphere.modify(glsl`0.1*d`).round(0.2)), `
        fragColor = vec4(sdfOf(ID_A, vec3(1,0,0)), sdfOf(ID_A, vec3(3,0,0)),
                         sdf_Scene(vec3(3,0,0)), sdfOf(ID_A, vec3(4,0,0)));
    `, [-0.2, 0, 0, 0.1]);

    const cloud = material({medium: {meanFreePath: 0.1}});
    check('nested scattering region', scene({objects: [
        object('core', sphere, {nestedIn: 'shell'}),
        object('shell', lib.ball({radius: 2}), {material: cloud}),
    ]}), `
        fragColor = vec4(insideOf(ID_SHELL, vec3(0)), insideOf(ID_SHELL, vec3(1.5,0,0)),
                         insideOf(ID_SHELL, vec3(3,0,0)), insideOf(ID_CORE, vec3(0)));
    `, [0, 1, 0, 1]);

    // Use an asymmetric index so a missing rotation changes the answer.
    const lens = material({medium: {ior: glsl`1.5 + 0.1*q.x`}});
    check('index in local coordinates', scene({objects: [
        object('lens', sphere, {material: lens, at: [1, 2, 0], rotate: {axis: [0, 0, 1], angle: 90}}),
    ]}), `
        fragColor = vec4(indexFieldOf(ID_LENS, vec3(1,2,0)), indexFieldOf(ID_LENS, vec3(1,2.5,0)),
                         indexFieldOf(ID_LENS, vec3(1,1.5,0)), indexFieldOf(ID_LENS, vec3(1.5,2,0)));
    `, [1.5, 1.55, 1.45, 1.5]);

    const wave = field(glsl`float wave(vec3 q){ return q.x; }`);
    const helper = glsl`float sampleWave(vec3 q){ return ${wave}(q); }`;
    const height = field(glsl`float height(vec3 q){ return sampleWave(q) + q.y; }`);
    check('field dependencies and local coordinates', scene({glsl: [helper], objects: [
        object('a', sphere.modify(glsl`d + vec4(q, ${height}(q)). /* d = q; */ q // q`).scale(2)),
    ]}), `
        fragColor = vec4(sdfOf(ID_A, vec3(2,0,0)), sdfOf(ID_A, vec3(0,-2,0)),
                         sdfOf(ID_A, vec3(0,0,2)), sdfOf(ID_A, vec3(0)));
    `, [2, -2, 0, -2]);

    // At each axis intercept the variety vanishes, so its shell is exactly
    // 0.05 inside. Scaling the whole shell doubles that depth as well.
    const level = variety('x^2 + y^2 + z^2 - 1');
    check('shell before and after scaling', scene({objects: [
        object('outer', level.scale(2).shell(0.05)),
        object('inner', level.shell(0.05).scale(2)),
    ]}), `
        fragColor = vec4(sdfOf(ID_OUTER, vec3(2,0,0)), sdfOf(ID_INNER, vec3(2,0,0)),
                         sdfOf(ID_OUTER, vec3(0,-2,0)), sdfOf(ID_INNER, vec3(0,-2,0)));
    `, [-0.05, -0.1, -0.05, -0.1]);

    // At y=0 the height is one and the displaced radius is 1.25.
    const ridge = field(glsl`float ridge(vec3 q){ return cos(q.y); }`, {gradBound: glsl`1.0`, range: [-1, 1]});
    const amp = knob('amplitude', {min: -1, max: 1, value: -0.25});
    check('negative displacement and its bound', one(sphere.displace(ridge, amp)), `
        fragColor = vec4(sdfOf(ID_A, vec3(1.25,0,0)), sdf_Scene(vec3(1.25,0,0)),
                         sdfOf(ID_A, vec3(1,0,0)), sdfOf(ID_A, vec3(1.5,0,0)));
    `, [0, 0, -0.2, 0.2]);

    // Rotating around z carries the floor to the right wall.
    const room = lib.room({halfSize: [1, 1, 1]}).scale(2).rotate([0, 0, 1], 90).translate([0, 1, 0]);
    const paint = material({surface: {diffuse: glsl`faceData == ROOM_FLOOR ? vec3(1.) : vec3(0.)`}});
    check('material on a transformed room', scene({objects: [object('roomBox', room, {material: paint})]}), `
        vec3 n = vec3(1,0,0);
        fragColor = vec4(materialOf(ID_ROOMBOX, vec3(2,1,0), n, true).surface.diffuse,
                         materialOf(ID_ROOMBOX, vec3(0,-1,0), n, true).surface.diffuse.r);
    `, [1, 1, 1, 0]);

    // At the waist the principal curvatures are ±1/radius.
    const curvaturePaint = material({surface: {diffuse: glsl`vec3(geometryData.K, geometryData.H, geometryData.kMax)`}});
    check('scaled catenoid', scene({objects: [surface('waist', {
        shape: varieties.catenoid().scale(size), keep: glsl`geometryData.K < 0.`,
        front: curvaturePaint, back: curvaturePaint,
    })]}), `
        vec3 p = vec3(2,0,0), n = vec3(1,0,0);
        fragColor = vec4(materialOf(ID_WAIST, p, n, true).surface.diffuse, sdf_Scene(p));
    `, [-0.25, 0, 0.5, 0]);

    check('profile radius knob', one(profile.circle({radius: size}).extrude(0.5)), `
        fragColor = vec4(sdfOf(ID_A, vec3(0)), sdfOf(ID_A, vec3(2,0,0)),
                         sdfOf(ID_A, vec3(0,0,1)), sdfOf(ID_A, vec3(3,0,0)));
    `, [-0.5, 0, 0.5, 1]);

    return `${count} geometry cases passed`;
}
