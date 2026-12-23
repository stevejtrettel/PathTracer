// Evaluate the tracer's scene functions directly. One float pixel holds
// four measurements, with no camera, random samples or tone mapping.
import {recipe, proceduralColor, slate, granite, lapis} from '../../js/presets/procedural.js';
import {room, studio, quadLight, sphereLight} from '../../js/presets/studio.js';
import {gloss, metal, glass, gradedIndex, light, subsurface} from '../../js/presets/materials.js';
import {fbmHeight, fbm2Height} from '../../js/presets/fields.js';
import Camera, {orbitView} from '../../js/Camera.js';
import FloatImage from '../../js/FloatImage.js';
import ComputeShader from '../../js/ComputeShader.js';
import buildShaders from '../../js/shaderData/buildShaders.js';
import {prepareKnobs} from '../../js/shaderData/engineKnobs.js';
import bulbSampling from '../../scenes/bulbSampling/src/scene.js';
import bangles from '../../scenes/jadeBangles/src/scene.js';
import cups from '../../scenes/porcelainTeacup/src/scene.js';
import trefoils from '../../scenes/materialPortrait/src/scene.js';
import {checkMathematics} from './mathematics.js';
import {scene, shapes, trace, solid, surface, group, lib, material, absorbFor, emit, field, knob, glsl, variety, varieties, profile} from '../../js/scenegen/index.js';

export function checkGeometry(){
    const gl = document.createElement('canvas').getContext('webgl2');
    if(!gl?.getExtension('EXT_color_buffer_float')) throw new Error('Geometry tests require float render targets');

    const pixel = new FloatImage(gl, {x: 1, y: 1});
    const camera = new Camera(orbitView({distance:4}));
    let count = 0;
    function check(name, description, body, expected, updates = []){
        const generated = emit(description);
        const knobs = prepareKnobs(generated.knobs, {});
        const {tracer} = buildShaders(generated, camera, knobs);
        tracer.shader = `#define main tracerMain
${tracer.shader}
#undef main
float raytrace(Ray ray){
    int environment;
    return raytrace(ray, environment, false).distance;
}
void main(){
    ${body}
}`;
        const pass = new ComputeShader(tracer, gl, {x: 1, y: 1});
        try{
            for(const [uniforms, target] of [[{}, expected], ...updates]){
                pass.updateUniforms(uniforms);
                pass.draw(pixel);
                const values = pixel.readPixel(0, 0);
                if(gl.getError() !== gl.NO_ERROR || values.some((v, i) => !Number.isFinite(v) || Math.abs(v - target[i]) > 1e-5)){
                    throw new Error(`${name}: expected [${target}], got [${values}]`);
                }
            }
        }finally{
            gl.deleteProgram(pass.program);
        }
        count++;
    }

    const sphere = lib.ball({radius: 1});
    const clay = material({surface: {diffuse: [0.5, 0.5, 0.5]}});
    const object = (name, shape, options) => solid(name, {shape, material: clay, ...options});
    const one = shape => scene({objects: [object('a', shape)]});
    checkMathematics(check, one);

    // Just inside one grid cell, the next knot is closer. Its outer
    // tip lies at z = -1.72 + (0.48 + 0.2 + 0.135) = -0.905.
    check('first trefoil across a row boundary', trefoils, `
        vec3 p = vec3(0.86, 0.335, -0.859);
        Ray ray = Ray(p, vec3(0,0,-1));
        float t = raymarch(ray, 0.1).distance;
        fragColor = vec4(float(sdf_Scene(p) <= 0.046), float(abs(t - 0.046) < 0.003),
                         sdf_Scene(vec3(p.xy, -0.905)), 0.);
    `, [1,1,0,0]);

    check('capsule endpoints and frame struts', one(sphere), `
        vec3 end = vec3(1,2,3);
        fragColor = vec4(capsuleDistance(end, end, end, 0.5),
                         capsuleDistance(vec3(2,2,3), vec3(0,2,3), end, 0.5),
                         boxFrameDistance(vec3(0,0.9,-0.9), vec3(1), 0.1),
                         boxFrameDistance(vec3(0), vec3(1), 0.1));
    `, [-0.5,0.5,-0.1,0.8*Math.SQRT2]);

    check('cone sides, caps and cylinder limit', one(sphere), `
        vec3 p = vec3(1.3,1.4,0);
        fragColor = vec4(coneDistance(vec3(0.5,0,0), 1., 1., 0.),
                         coneDistance(vec3(0,-1.5,0), 1., 1., 0.),
                         coneDistance(p, 1., 1., 1.) - cylinderDistance(p, 1., 1., 0.),
                         doubleConeDistance(vec3(0.25,-0.5,0), 1., 1.));
    `, [0,0.5,0,-0.25/Math.SQRT2]);

    check('radial folds preserve the rotation axis', one(sphere), `
        fragColor = vec4(length(opRadialX(vec3(3,0,2), 4.) - vec3(3,2,0)),
                         length(opRadialY(vec3(0,3,2), 4.) - vec3(2,3,0)),
                         length(opRadialZ(vec3(0,2,3), 4.) - vec3(2,0,3)),
                         sdPolygon2D(vec2(0), 4, 1.));
    `, [0,0,0,-Math.SQRT1_2]);

    check('octagonal gem axis, table and alternating facets', one(lib.gem({size: 1})), `
        vec3 crown = vec3(1.0,0.1,0.0);
        vec3 base = vec3(0.8,-0.4,0.0);
        fragColor = vec4(sdf_a(vec3(0)), sdf_a(vec3(0,0.38,0)), sdf_a(crown), sdf_a(base));
    `, [-0.38,0,0.5547 + 0.08321 - 0.6213,0.6247*0.8*Math.cos(Math.PI/8) + 0.7809*0.4 - 0.6637]);

    // A neck can be wider than the body. The march must see both outer walls.
    const broadNeck = {
        baseRadius: 0.5, baseHeight: 1, neckRadius: 1, neckHeight: 1,
        thickness: 0.05, rounded: 0.05, smoothJoin: 0.2, bump: 0,
    };
    check('bottle bounds include the neck', scene({objects: [
        object('vase', lib.bottle(broadNeck)),
        object('ring', lib.bottleTorus({
            outer: 1, inner: 0.25, height: 1, base: 2, flare: 1, smoothing: 0.1, thickness: 0.05,
        }), {at: [10,0,0]}),
    ]}), `
        vec3 a = vec3(1.05,1.85,0);
        vec3 b = vec3(12.05,2.25,0);
        fragColor = vec4(sdf_vase(a), sdf_Scene(a), sdf_ring(b), sdf_Scene(b));
    `, [0,0,0,0]);

    const glassAndDrink = {glass: clay, liquid: clay};
    check('filled vessels share the inner wall and stop at the waterline', scene({objects: [
        solid('flask', {shape: lib.filledBottle({...broadNeck, fill: 0.3}), materials: glassAndDrink}),
        solid('cup', {shape: lib.filledPint({height: 2, base: 1, flare: 1, thickness: 0.1, level: 0.5}),
                      materials: glassAndDrink}),
    ]}), `
        vec3 inner = vec3(0.45,0,0);
        fragColor = vec4(sdf_flask_glass(inner), sdf_flask_liquid(inner),
                         sdf_flask_liquid(vec3(0,0.4,0)), sdf_cup_liquid(vec3(0,0.4,0)));
    `, [0,0,0.1,-0.1]);

    // Each expression is one distance, even when written as a sum.
    const reach = glsl`0.1 + 0.2`;
    check('offset expressions and asymmetric walls', scene({objects: [
        object('rounded', sphere.round(reach)),
        object('wall', sphere.shell({inward: reach, outward: 0.1})),
        object('grown', sphere.modify(glsl`d - 0.3`, {grow: reach})),
    ]}), `
        vec3 p = vec3(1.3,0,0);
        fragColor = vec4(sdf_rounded(p), sdf_wall(vec3(0.7,0,0)),
                         sdf_wall(vec3(1.1,0,0)), bound_grown(p));
    `, [0,0,0,0]);

    // Near the long axis the first step must still fit inside the short axis.
    check('ellipsoid interior and exit', one(lib.ellipsoid({radii: [3,1,1]})), `
        Path path = initializePath(Ray(vec3(0.01,0,0), vec3(0,1,0)));
        stepForward(path, false);
        fragColor = vec4(sdfOf(ID_A, vec3(0)), float(regionAt(vec3(0)) == ID_A),
                         float(path.hit.objectID == ID_A), float(abs(path.distance - 1.) < HIT_TOLERANCE));
    `, [-1,1,1,1]);

    // Along this diameter the gradient vanishes. Moving the whole lens
    // beyond maxDist from the world origin must leave the exit unchanged.
    const translatedLens = gradedIndex({ior: glsl`1.5 + q.y*q.y`});
    check('translated graded lens', scene({objects: [
        object('lens', sphere, {at: [120,0,0], material: translatedLens}),
    ]}), `
        Path path = initializePath(Ray(LENS_P, vec3(1,0,0)));
        path.region = ID_LENS;
        path.medium = mediumOf(ID_LENS, LENS_P);
        stepForward(path, false);
        fragColor = vec4(float(path.hit.isSky), float(path.hit.objectID == ID_LENS),
                         float(abs(path.distance - 1.) < HIT_TOLERANCE), path.hit.front.ior);
    `, [0,1,1,1.5]);

    // The rim can change without moving either the foot or the side.
    const rim = knob('rim', {value: 0, max: 0.5});
    check('cylinder outside dimensions', one(lib.cylinder({radius: 2, halfHeight: 0.5, rounding: rim})), `
        fragColor = vec4(sdfOf(ID_A, vec3(2,0,0)), sdfOf(ID_A, vec3(0,-0.5,0)),
                         sdfOf(ID_A, vec3(0,0.5,0)), sdfOf(ID_A, vec3(2,0.5,0)));
    `, [0,0,0,0], [[{ptKnob_rim: 0.25}, [0,0,0,0.25*(Math.SQRT2-1)]]]);
    check('primitive half dimensions', scene({objects: [
        object('cone', lib.cone({halfHeight: 2, radiusLow: 1, radiusHigh: 0.5})),
        object('hour', lib.doubleCone({halfHeight: 2, radius: 1})),
        object('prism', lib.triangle({radius: 2, halfDepth: 3})),
        object('frame', lib.boxFrame({halfSize: [1,1,1], halfThickness: 0.1})),
    ]}), `
        fragColor = vec4(sdfOf(ID_CONE, vec3(0,-2,0)), sdfOf(ID_HOUR, vec3(0,2,0)),
                         sdfOf(ID_PRISM, vec3(0,2,3)), sdfOf(ID_FRAME, vec3(0.9,0.9,0)));
    `, [0,0,0,-0.1]);

    // Reuse the same linked program for all three draws. Start inside
    // the shade just below the bulb, looking up through its center.
    check('switch the Opal Lamp bulb in place', bulbSampling, `
        Path path = initializePath(Ray(BULB_P - vec3(0,.55,0), vec3(0,1,0)));
        stepForward(path, false);
        emitFromSurface(path);
        sdfAll(BULB_P);
        fragColor = vec4(float(numLights()), float(path.hit.objectID == ID_LAMP),
                         float(gSDF[ID_BULB] < 0.), path.radiance.r);
    `, [2,0,1,27], [
        [{ptKnob_aimBulb: true}, [3,1,0,27]],
        [{ptKnob_aimBulb: false}, [2,0,1,27]],
    ]);

    const switchLamp = knob('switchLamp', {type: 'bool', value: false});
    check('switchable lights keep contiguous sampling indices', scene({
        objects: [object('subject', sphere)],
        lights: [
            sphereLight({at: [1,0,0], radius: 1, enabled: switchLamp}),
            sphereLight({at: [2,0,0], radius: 2}),
            quadLight({at: [3,0,0], u: [0,1,0], v: [0,0,1]}),
            quadLight({at: [4,0,0], u: [0,1,0], v: [0,0,1], enabled: switchLamp}),
        ],
    }), `
        fragColor = vec4(float(numLights()), lightSphere(0).radius,
                         lightSphere(numSphereLights()-1).radius, lightQuad(numQuadLights()-1).center.x);
    `, [2,2,2,3], [[{ptKnob_switchLamp: true}, [4,1,2,4]]]);

    // A softbox between the eye and a mirror. With the box hidden the
    // eye sees its reflection. Picking and all guides must stop at the mirror.
    const softbox = quadLight({name:'softbox', at:[0,0,2], u:[2,0,0], v:[0,2,0], power:4});
    const mirror = material({surface:{gloss:1, roughness:0, specular:[0.5,1,1]}});
    const reflected = scene({
        objects:[object('mirror', sphere, {material:mirror})],
        lights:[softbox], sky:{type:'solid',color:[0,0,0]},
    });
    check('camera visibility preserves mirror light and first-hit depth', reflected, `
        initRandom(vec2(1), 1.);
        Path eye = initializePath(Ray(vec3(0,0,4),vec3(0,0,-1)));
        eye.useRoulette = false;
        float depth, previewDepth;
        vec3 rgb = pathTrace(eye, depth);
        opticalPreview(eye, previewDepth);
        SurfaceTrace guide = traceSurface(eye, GUIDE_STEPS);
        fragColor = vec4(rgb.r, depth, previewDepth, guide.firstHit);
    `, [4,2,2,2], [[{cameraVisibleLights:false}, [2,3,3,3]], [{cameraVisibleLights:true}, [4,2,2,2]]]);
    check('surface and march views pick through the hidden light', reflected, `
        Ray ray = Ray(vec3(0,0,4),vec3(0,0,-1));
        float depth, marchDepth;
        surfaceView(VIEW_ALBEDO, initializePath(ray), depth);
        marchView(VIEW_HEATMAP, ray, marchDepth);
        fragColor = vec4(depth, marchDepth, float(numLights()), raytrace(ray));
    `, [2,2,1,2], [[{cameraVisibleLights:false}, [3,3,1,2]]]);

    check('hidden light behind a clear sphere remains visible through it', scene({
        objects:[object('glassBall', sphere, {material:glass({ior:1.5, roughness:0})})],
        lights:[quadLight({at:[0,0,-2], u:[1,0,0], v:[0,1,0], power:3})],
        sky:{type:'solid',color:[0,0,0]},
    }), `
        float energy = 0.;
        for(int i=0;i<12;i++){
            initRandom(vec2(1), float(i+1));
            Path eye = initializePath(Ray(vec3(0,0,4), vec3(0,0,-1)));
            float depth;
            energy += pathTrace(eye,depth).r;
        }
        fragColor = vec4(float(energy > 0.),0.,0.,0.);
    `, [1,0,0,0], [[{cameraVisibleLights:false}, [1,0,0,0]]]);

    // A non-light in the environment still competes for the nearest stop.
    check('camera light switch keeps the backdrop and secondary hits', scene({
        objects:[object('a', sphere, {at:[40,40,40]})],
        lights:[sphereLight({at:[0,0,2], radius:0.5})],
        environment:trace.quad('paper', {at:[0,0,0],u:[4,0,0],v:[0,4,0],material:clay}),
    }), `
        Ray ray = Ray(vec3(0,0,4),vec3(0,0,-1));
        int id, other;
        float depth = traceStop(ray, id, true);
        float bounce = traceStop(ray, other, false);
        float reverse = traceStop(Ray(vec3(0,0,-1),vec3(0,0,1)),other,true);
        fragColor = vec4(depth, float(id == ID_PAPER), bounce, reverse);
    `, [1.5,0,1.5,1], [[{cameraVisibleLights:false}, [4,1,1.5,1]]]);

    // Aim a diffuse bounce at a large lamp. A black sky isolates lamp energy.
    check('hidden softbox still lights a diffuse subject', scene({
        objects:[object('a',sphere)], lights:[softbox], sky:{type:'solid',color:[0,0,0]},
    }), `
        float energy = 0.;
        for(int i=0;i<16;i++){
            initRandom(vec2(1),float(i+1));
            Path eye = initializePath(Ray(vec3(0,0,1.5),vec3(0,0,-1)));
            eye.useRoulette = false;
            float depth;
            energy += pathTrace(eye,depth).r;
        }
        fragColor = vec4(float(energy > 0.),float(numQuadLights()),0.,0.);
    `, [1,1,0,0], [[{cameraVisibleLights:false}, [1,1,0,0]]]);

    // The camera looks through the near wall to the far wall at z = -1.
    const enclosure = environment => scene({
        objects: [object('a', sphere, {at:[40,40,40]})],
        environment,
    });
    check('outside camera sees the far wall', enclosure(trace.room('walls', {halfSize:[1,1,1], material: clay})), `
        Ray ray = Ray(vec3(0,0,3), normalize(vec3(0.1,0.2,-1)));
        float t = raytrace(ray);
        fragColor = vec4(t, ray.pos.z + t*ray.dir.z,
                         float(N_OBJ - 1), float(numLights()));
    `, [4*Math.sqrt(1.05),-1,0,0]);

    // A translated room computes both its face and its inward normal locally.
    const walls = trace.room('walls', {
        at: [2, 3, 4], halfSize: [5, 2, 5],
        material: material({surface: {diffuse: glsl`vec3(faceData == ROOM_FLOOR ? 1. : 0.)`}}),
    });
    check('traced room face and normal', enclosure(walls), `
        vec3 n;
        Surface floorHit = environmentSurface(ID_WALLS, vec3(2,1,4), n);
        fragColor = vec4(n, floorHit.diffuse.r);
    `, [0,1,0,1]);

    const studioRoom = enclosure(room({center: [2,3,4], half: [5,2,7]}));
    check('ceiling is a single aimed quad on the far wall', studioRoom, `
        QuadLight ceiling = lightQuad(0);
        Path up = initializePath(Ray(vec3(2,3,4), vec3(0,1,0)));
        stepForward(up, false);
        Path down = initializePath(Ray(vec3(2,9,4), vec3(0,-1,0)));
        stepForward(down, false);
        fragColor = vec4(float(numLights()), length(ceiling.center-vec3(2,5,4))
            + length(abs(ceiling.u)+abs(ceiling.v)-vec3(5,0,7)),
            up.hit.surface.emit.r, down.distance);
    `, [1,0,0.5,8]);

    // Both bulbs are visible inside the same hollow glass shell. Only
    // the explicitly registered lamp changes the diffuse sampling table.
    for(const aimed of [false, true]){
        const shell = object('glassShell', sphere.shell(0.05), {material: glass()});
        const emit = [3, 2, 1];
        const bulb = object('bulb', lib.ball({radius: 0.25}), {material: light({emit})});
        const lamp = sphereLight({at: [0,0,0], radius: 0.25, color: emit, power: 1});
        check(aimed ? 'aimed bulb' : 'emissive SDF bulb', scene({
            objects: aimed ? [shell] : [bulb, shell],
            lights: aimed ? [lamp] : [],
        }), `
            Path path = initializePath(Ray(vec3(0,0,0.75), vec3(0,0,-1)));
            stepForward(path, false);
            emitFromSurface(path);
            fragColor = vec4(path.radiance, float(numLights()));
        `, [3,2,1,Number(aimed)]);
    }

    const cove = enclosure(trace.cove('walls', {halfSize:[2,2,2], radius:1, material: clay}));
    check('cove faces, edges, corners and seams', cove, `
        fragColor = vec4(raytrace(Ray(vec3(0), vec3(0,-1,0))),
                         raytrace(Ray(vec3(0), normalize(vec3(-1,1,0)))),
                         raytrace(Ray(vec3(0), normalize(vec3(1,-1,-1)))),
                         raytrace(Ray(vec3(1,1,0), vec3(0,0,1))));
    `, [2, 1+Math.sqrt(2), 1+Math.sqrt(3), 2]);
    check('cove far crossing, tangent and clipped corners', cove, `
        vec3 d = vec3(0,0,-1);
        fragColor = vec4(raytrace(Ray(vec3(1.6,0,4), d)),
                         raytrace(Ray(vec3(2,0,4), d)),
                         raytrace(Ray(vec3(1.9,1.9,4), d)) - maxDist,
                         raytrace(Ray(vec3(2.1,0,4), d)) - maxDist);
    `, [5.8, 5, 0, 0]);
    // The outer box exit lies at a corner, but the actual hit is on
    // a cylinder. This exercises a change of feature along the ray.
    check('cove crossing from a corner to an edge', cove, `
        vec3 p = vec3(0., 1.5, 1.5);
        vec3 d = normalize(vec3(4,1,1));
        float t = raytrace(Ray(p,d));
        vec3 hit = p + t*d;
        fragColor = vec4(hit, length(hit.yz - vec2(1.)) - 1.);
    `, [2*Math.sqrt(2)-2, 1+Math.SQRT1_2, 1+Math.SQRT1_2, 0]);
    // Every point on this cove is one unit from the inner cube.
    check('cove exits lie on the rounded wall from both sides', cove, `
        float error = 0.;
        for(int i = 0; i < 512; ++i){
            float z = (float(i)+0.5)/256. - 1.;
            float a = 2.399963*float(i);
            vec3 d = vec3(sqrt(1.-z*z)*vec2(cos(a),sin(a)),z);
            vec3 p = vec3(1.55,-1.42,1.64);
            int env;
            float t = traceStop(Ray(p,d),env,false);
            float outside = traceStop(Ray(p-8.*d,d),env,false);
            vec3 hit = p+t*d;
            float radius = distance(hit, clamp(hit, vec3(-1.), vec3(1.)));
            error = max(error, abs(radius - 1.));
            error = max(error, abs(outside-8.-t));
        }
        fragColor = vec4(error);
    `, [0,0,0,0]);
    check('scaled studio traces walls and both lights', scene({
        ...studio({floor:-2, size:2}), objects:[object('a', sphere)],
    }), `
        vec3 p = vec3(0,10,6);
        Path floorRay = initializePath(Ray(p, vec3(0,-1,0)));
        stepForward(floorRay, false);
        fragColor = vec4(floorRay.distance, raytrace(Ray(p, vec3(0,0,1))),
                         length(floorRay.hit.normal - vec3(0,1,0)), float(numLights()));
    `, [12,22,0,4]);

    // A nearly perpendicular relaxed step can round past the far edge of
    // the previous safe sphere. The two spheres only appear to overlap.
    check('short step across a translated sheet', scene({
        objects: [surface('sheet', {
            at: [0, 0, 5],
            shape: lib.halfSpace({normal: [0, 0, 1]}),
            front: clay,
            back: clay,
        })],
        march: {epsilon: 0.000025},
    }), `
        Ray ray = Ray(vec3(0, 0, 4.99976015), vec3(0, 0, 1));
        MarchResult result = raymarch(ray, 1.);
        fragColor = vec4(result.distance, float(result.status == MARCH_HIT), 0., 0.);
    `, [0.00023985, 1, 0, 0]);

    // A speculative step and a proven clear ray can both end at maxDist.
    const oneStep = scene({
        objects: [object('ball', sphere)],
        march: {maxSteps: 1, maxDist: 1.2},
    });
    check('same distance, different visibility', oneStep, `
        vec3 d = vec3(0, 0, -1);
        MarchResult pending = raymarch(Ray(vec3(0, 0, 2), d), maxDist);
        MarchResult clear = raymarch(Ray(vec3(0, 0, 3), d), maxDist);
        fragColor = vec4(float(pending.status == MARCH_EXHAUSTED && pending.steps == 1),
                         float(clear.status == MARCH_CLEAR && clear.steps == 1),
                         pending.distance, clear.distance);
    `, [1, 1, 1.2, 1.2]);

    check('heatmap flags exhaustion at the sky cutoff', oneStep, `
        Ray ray = Ray(vec3(0, 0, 2), vec3(0, 0, -1));
        float depth;
        vec3 color = marchView(VIEW_HEATMAP, ray, depth);
        fragColor = vec4(color, depth);
    `, [1, 0.1, 0.85, 0]);

    // With one sample the marcher can certify an unobstructed lamp, but
    // it cannot finish the step toward the intervening ball.
    check('unfinished marches cannot see through a blocker', scene({
        objects: [object('blocker', sphere)],
        lights: quadLight({name: 'lamp', at: [0, 0, -2], u: [6, 0, 0], v: [0, 6, 0]}),
        march: {maxSteps: 1},
    }), `
        vec3 d = vec3(0, 0, -1);
        Path blocked = initializePath(Ray(vec3(0, 0, 2), d));
        Path clear = initializePath(Ray(vec3(4, 0, -1), d));
        stepForward(blocked, false);
        stepForward(clear, false);
        fragColor = vec4(float(blocked.keepGoing), float(clear.keepGoing), clear.distance, 0.);
    `, [0, 1, 1, 0]);

    // The nearer ball is absent from traceStop, even with a light's name.
    // An exact panel must clip the march when viewed from the other side.
    check('trace lamps first, then march subjects', scene({
        objects: [object('key', lib.ball({radius: knob('scatter', {value: 1})}))],
        lights: quadLight({name: 'key', at: [0, 0, -2], u: [2, 0, 0], v: [0, 2, 0]}),
    }), `
        Ray ray = Ray(vec3(0,0,4), vec3(0,0,-1));
        int id;
        float stop = traceStop(ray, id, false);
        float nearHit = raytrace(ray, id, false).distance;
        int lamp;
        float reverseHit = raytrace(Ray(vec3(0,0,-4), vec3(0,0,1)), lamp, false).distance;
        fragColor = vec4(stop, nearHit, reverseHit, float(id == ID_NONE && lamp != ID_NONE));
    `, [6, 3, 2, 1]);

    // A ray can land on a lamp, a rounded corner, or a closer marched
    // object. Only the last hit should use the SDF classifier.
    const stage = scene({environment: studio(), objects:[object('a', sphere)]});
    check('lamp and backdrop normals', stage, `
        vec3 p = vec3(0,6,3);
        Path lamp = initializePath(Ray(p,vec3(-1,0,0)));
        stepForward(lamp, false);
        vec3 d = normalize(vec3(1));
        Path corner = initializePath(Ray(p+vec3(7,3,8),d));
        stepForward(corner, false);
        fragColor = vec4(float(lamp.hit.objectID-ID_KEY), length(lamp.hit.normal-vec3(1,0,0)),
                         float(corner.hit.objectID-ID_BACKDROP), length(corner.hit.normal+d));
    `, [0,0,0,0]);
    check('a nearer marched subject supersedes the backdrop', stage, `
        Path path = initializePath(Ray(vec3(0,0,4),vec3(0,0,-1)));
        stepForward(path, false);
        fragColor = vec4(float(path.hit.objectID-ID_A), path.distance,
                         float(path.hit.frontID-ID_NONE), float(path.hit.backID-ID_A));
    `, [0,3,0,0]);
    check('leaving a core for the surrounding glass', scene({objects: [
        object('core', sphere, {material: glass({ior: 1.7})}),
        object('shell', lib.ball({radius: 2}), {material: glass({ior: 1.4})}),
    ]}), `
        Path path = initializePath(Ray(vec3(0), vec3(1,0,0)));
        path.region = ID_CORE;
        path.medium = mediumOf(path.region, path.ray.pos);
        stepForward(path, false);
        fragColor = vec4(float(path.hit.frontID - ID_CORE), path.hit.front.ior,
                         float(path.hit.backID - ID_SHELL), path.hit.back.ior);
    `, [0,1.7,0,1.4]);
    // A mirror inside tinted glass reflects the ray back into the glass.
    // Absorption is sampled at entry, not at the mirror.
    check('reflection keeps the entry tint', scene({objects: [
        object('mirror', sphere, {nestedIn: 'shell', material: material({gloss: 1})}),
        object('shell', lib.ball({radius: 2}), {material: glass({absorb: glsl`vec3(abs(q.x))`})}),
    ]}), `
        seed = 123u;
        wavelength = 0.5;
        Path path = initializePath(Ray(vec3(1,0,0), vec3(-1,0,0)));
        path.region = ID_SHELL;
        path.medium = mediumOf(ID_SHELL, vec3(2,0,0));
        readSurface(path, path.ray.pos);
        scatter(path, 1.);
        fragColor = vec4(path.hit.front.absorb.x, path.medium.absorb.x,
                         float(path.region == ID_SHELL), path.ray.dir.x);
    `, [1,2,1,1]);

    check('gold finish over a porcelain wall', cups, `
        vec3 rim = GILDED_P + vec3(-1, 1.11, 0);
        Path path = initializePath(Ray(rim, vec3(0,1,0)));
        readSurface(path, rim);
        fragColor = vec4(path.hit.surface.gloss, path.hit.surface.transmit,
                         path.hit.front.meanFreePath, path.hit.front.ior);
    `, [1,0,0.045,1.4]);

    check('trace-only panel preserves the surrounding medium', scene({
        objects: [object('a', sphere, {at:[4,0,0]})],
        environment: trace.halfSpace('panel', {at:[0,-2,0], normal:[0,1,0], material: clay}),
    }), `
        Path path = initializePath(Ray(vec3(0),vec3(0,-1,0)));
        path.medium.absorb = vec3(0.25);
        stepForward(path, false);
        fragColor = vec4(float(path.hit.objectID-ID_PANEL), path.ray.pos.y,
                         path.hit.normal.y, path.hit.front.absorb.r);
    `, [0,-2,1,0.25]);

    const panelLight = quadLight({name:'softbox', at:[0,0,2], u:[1,0,0], v:[0.5,1,0], power:3});
    const away = object('subject', sphere, {at:[10,0,0]});
    const watts = knob('watts', {type: 'int', min: 1, max: 5, value: 4});
    const lampColor = glsl`true ? vec3(0.1, 0.2, 0.3) : vec3(0.)`;
    check('lamp power multiplies the entire color expression', scene({
        objects: [away],
        lights: [
            sphereLight({name: 'bulb', at: [0,0,4], radius: 1, power: glsl`1.0 + 2.0`, color: lampColor}),
            quadLight({name: 'panel', at: [0,0,2], u: [1,0,0], v: [0,1,0], power: watts, color: lampColor}),
        ],
    }), `
        vec3 n = vec3(0,0,-1);
        Surface bulb = environmentSurface(ID_BULB, vec3(0,0,3), n);
        Surface panel = environmentSurface(ID_PANEL, vec3(0,0,2), n);
        fragColor = vec4(bulb.emit, panel.emit.g);
    `, [0.3, 0.6, 0.9, 0.8]);
    const panelScene = scene({objects:[away], lights:panelLight});
    check('skew quad footprint, back face, parallel miss', panelScene, `
        vec3 d = vec3(0,0,1);
        Path path = initializePath(Ray(vec3(1.25,0.75,0), d));
        stepForward(path, false);
        fragColor = vec4(path.distance, path.hit.normal.z,
            raytrace(Ray(vec3(-1,0.75,0),d))-maxDist,
            raytrace(Ray(vec3(0),vec3(0,1,0)))-maxDist);
    `, [2,-1,0,0]);
    check('quad sampling and projected area', panelScene, `
        QuadLight panel = lightQuad(0);
        vec3 p = vec3(0), n = vec3(0,0,1);
        vec3 d = sampleQuad(panel, p, vec2(0.75,0.5));
        fragColor = vec4(float(numLights()), length(d-normalize(vec3(0.5,0,2))),
            lightPDF(p,n,d,1./PI,-1), lightPDF(p,n,normalize(vec3(1,0,1)),1./PI,-1));
    `, [1,0,Math.pow(4.25,1.5)/8,0]);
    check('mixed sphere and panel densities, overlap and fallback', scene({
        objects:[away], lights:[panelLight, sphereLight({at:[0,0,4], radius:2})],
    }), `
        vec3 p = vec3(0), n = vec3(0,0,1);
        fragColor = vec4(float(numLights()),float(numQuadLights()),
            lightPDF(p,n,n,1./PI,-1), lightPDF(p,-n,-n,1./PI,-1));
    `, [2,1,(1+1/(2*Math.PI*(1-Math.sqrt(0.75))))/2,1/Math.PI]);
    check('unavailable lights preserve the cosine draw and random stream', stage, `
        seed = 123u;
        vec3 n = vec3(0,-1,0);
        vec3 p = vec3(0,-2,0);
        vec3 sphereDir = aimAtLight(0,p,n,n);
        vec3 panelDir = aimAtLight(2,p,n,n);
        fragColor = vec4(length(sphereDir-n), length(panelDir-n), float(seed), lightPDF(p,n,n,1./PI,-1));
    `, [0,0,123,1/Math.PI]);
    check('scaled studio strip clears the curved wall', scene({
        objects:[away], ...studio({size:2, floor:-1}),
    }), `
        Path path = initializePath(Ray(vec3(0,1.1,6),vec3(1,0,0)));
        stepForward(path, false);
        fragColor = vec4(path.distance, path.hit.normal.x,
            float(path.hit.objectID - ID_RIGHTFILL), float(numQuadLights()));
    `, [18.2,-1,0,2]);

    // A translated plane and the same zero set in a scaled field.
    // Test both lips, the tip, and the unchanged face beyond the groove.
    const slab = lib.halfSpace({normal:[0,0,1]});
    const blade = lib.halfSpace({normal:[1,0,0]}).translate([0.5,0,0]);
    const stripe = field('float stripe(vec3 q){return 3.0*(q.x-0.5);}', {gradBound:3});
    const groove = {width:0.2, depth:0.04};
    check('engraving profile', scene({objects:[
        object('byShape', slab.engrave(blade,groove)),
        object('byField', slab.engrave(stripe,groove)),
    ]}), `
        fragColor = vec4(sdfOf(ID_BYSHAPE, vec3(0.4,0,0)), sdfOf(ID_BYFIELD, vec3(0.6,0,0)),
                         sdfOf(ID_BYSHAPE, vec3(0.5,0,-0.04)), sdfOf(ID_BYFIELD, vec3(0.9,0,0)));
    `, [0,0,0,0]);
    check('fracture through the core', scene({objects:[
        object('splitRock', sphere.crack({through:true, width:0.04})),
        object('incised', sphere.crack({depth:0.03, width:0.04})),
        object('uncut', sphere.crack({through:true, width:0})),
    ]}), `
        float widest = -1.0;
        float core = -1.0;
        for(int i=0; i<=64; ++i){
            vec3 p = vec3(float(i)/64.0-0.5, 0, 0);
            widest = max(widest, sdfOf(ID_SPLITROCK,p));
            core = max(core, sdfOf(ID_INCISED,p));
        }
        fragColor = vec4(widest>0.0 ? 1.0:0.0, core<0.0 ? 1.0:0.0,
                         sdfOf(ID_UNCUT,vec3(0)), opEngrave(-0.7,0.0,0.2,0.0));
    `, [1,1,-1,-0.7]);

    // Sample both sides of the original surface. The weather field
    // stays within the cut band, even for an oblique layer normal.
    check('weather depth, direction and disabled cut', scene({objects:[
        object('worn', sphere.weather({direction:[2,-1,1], depth:0.05})),
        object('parallel', sphere.weather({direction:[4,-2,2], depth:0.05})),
        object('off', sphere.weather({depth:0})),
    ]}), `
        vec4 error = vec4(0);
        float removed = 0.0;
        for(int i=0; i<=32; ++i){
            vec3 p = vec3(0.6,0.0,0.72 + 0.005*float(i));
            float d = length(p)-1.0;
            float w = sdfOf(ID_WORN,p);
            error = max(error, vec4(abs(w-sdfOf(ID_PARALLEL,p)), abs(d-sdfOf(ID_OFF,p)),
                                    d-w, w-(d+0.05)));
            if(i == 16) removed = w;
        }
        fragColor = removed > 0.0 ? error : vec4(1);
    `, [0,0,0,0]);

    // Across y the cut is deepest at half a period. The crest stays
    // fixed along x, and scaling the direction does not change the pitch.
    check('parallel flutes', one(lib.halfSpace({normal:[0,0,1]}).flute({
        direction:[0,3,0], spacing:1, depth:0.1,
    })), `
        fragColor = vec4(sdfOf(ID_A, vec3(0.5,0,0)), sdfOf(ID_A, vec3(0,0.5,-0.1)),
                         sdfOf(ID_A, vec3(0,1,0)), sdfOf(ID_A, vec3(0,0.25,-0.05)));
    `, [0,0,0,0]);

    check('hammer depth and zero setting', one(sphere.hammer({depth:0})), `
        // Use a runtime zero. Constant-folded sin() and the GPU's
        // implementation can yield different jitter for the same site.
        vec3 origin = vec3(floor(gl_FragCoord.x));
        vec3 site = 0.4*(fieldCellPoint(origin) - 0.5);
        fragColor = vec4(sdfOf(ID_A, vec3(0)), hammer_strike(site),
                         opHammer(site, -0.1, 1.0, 0.1, 0.0), opHammer(site, 0.0, 1.0, 0.1, 0.0));
    `, [-1,0.64,0,0.08]);

    // Near face centers the closest sphere can belong to the next
    // cell. Compare both sides against all 64 sites in [-1,2]^3.
    // Any other site is at least 2 away and has radius <= 0.7.
    check('carve across cell faces', one(sphere.carve()), `
        vec4 error = vec4(0);
        for(int i=0; i<256; ++i){
            vec3 base = vec3((i%16)-8, (i/16)-8, (i%7)-3);
            vec3 p = base + vec3(0.0,0.5,0.5);
            float ref = 1.0;
            for(int j=0; j<64; ++j){
                vec3 site = base + vec3(j%4, (j/4)%4, j/16) - 1.0;
                float r = fieldHash(site);
                ref = min(ref, length(p-site) - r*r*0.7);
            }
            float a = opCarveCell(p, 0.7, 1.0);
            float b = opCarveCell(p-vec3(0.0001,0,0), 0.7, 1.0);
            float c = opCarveCell(p, 0.7, 0.43);
            float d = opCarveFbm(p, -1.0, 1, 1.0, 0.5, 0.0, 0.0, 1.0, -1.0);
            error = max(error, vec4(abs(a-ref), abs(a-b)-0.0001,
                                    abs(c-min(ref,0.43)), abs(d+ref)));
        }
        fragColor = error;
    `, [0,0,0,0]);

    // Stopping after a missed octave is safe only when later slope
    // bounds cannot grow. Zero gain must leave the first cut intact.
    check('carve octave limits', one(sphere.carve()), `
        vec3 p = vec3(0.5);
        float first = opCarveFbm(p,-0.8,1,0.5,0.0,0.1,0.0,1.0,-1.0);
        fragColor = vec4(opCarveFbm(p,-0.8,6,0.5,0.0,0.1,0.0,1.0,-1.0)-first,
                         opCarveFbm(p,2.0,3,1.0,0.75,0.1,0.0,1.0,-1.0),
                         opCarveFbm(p,2.0,3,1.0,0.5,0.1,0.0,1.0,-1.0),
                         opCarveFbm(p,-0.8,6,0.0,0.5,0.1,0.0,1.0,-1.0));
    `, [0,2/2.25,2,-0.8]);

    // Scaling the lattice alone is equivalent to shrinking the original
    // solid first and restoring its size after applying the modifier.
    check('modifier scale', scene({objects: [
        object('cut', sphere.carve({scale:2})),
        object('cutRef', sphere.scale(0.5).carve().scale(2)),
        object('shallow', sphere.carve({scale:2, depth:0.05})),
        object('disabled', sphere.carve({depth:0})),
    ]}), `
        vec4 error = vec4(0);
        for(int i=0; i<16; i++){
            vec3 p = vec3(float(i)*0.08,0.4,-0.1);
            float original = length(p) - 1.0;
            float full = sdfOf(ID_CUT,p);
            float shallow = sdfOf(ID_SHALLOW,p);
            error = max(error, vec4(abs(full-sdfOf(ID_CUTREF,p)),
                                    abs(original-sdfOf(ID_DISABLED,p)),
                                    shallow - min(full,original+0.05), original-shallow));
        }
        fragColor = error;
    `, [0,0,0,0]);

    // The center moves from (3,0,0) to (0,3,0). The radius is two.
    const size = knob('size', {min: 0.1, max: 3, value: 2});
    check('transform order', one(sphere.scale(size).translate([3, 0, 0]).rotate([0, 0, 1], 90)), `
        fragColor = vec4(sdfOf(ID_A, vec3(0,3,0)), sdfOf(ID_A, vec3(0,5,0)),
                         sdfOf(ID_A, vec3(0,6,0)), sdfOf(ID_A, vec3(0)));
    `, [-2, 0, 1, 1]);

    // Turning the shape and turning the finished block give the same
    // geometry. Only the latter carries the local pigment along.
    const grain = material({surface: {diffuse: glsl`vec3(q.x)`}});
    const plank = lib.box({halfSize:[1,0.25,0.25]});
    check('shape rotation versus object rotation', scene({objects: [
        object('cut', plank.rotateZ(90), {material:grain}),
        object('placed', plank, {material:grain}).rotateZ(90),
    ]}), `
        vec3 p = vec3(0,1,0), n = p;
        fragColor = vec4(sdfOf(ID_CUT,p), sdfOf(ID_PLACED,p),
            materialOf(ID_CUT,p,n,true).surface.diffuse.r,
            materialOf(ID_PLACED,p,n,true).surface.diffuse.r);
    `, [0,0,0,1]);

    // The inner hinge turns around the group's origin. The arm's scale
    // and the outer placement apply after turning, to both copies.
    const swing = knob('swing', {min:0, max:180, value:90});
    const tip = object('tip', sphere, {
        at:[1,0,0], material:grain, bound:glsl`length(q) - 1.0`,
    });
    const arm = group('arm', [group('hinge', [tip]).rotateZ(swing)]).scale(size);
    check('nested group copies, live hinge, bound and pigment', scene({objects: [
        arm.translate([-4,0,0]), arm.rotateY(180).translate([4,0,0]),
    ]}), `
        vec3 p = vec3(-4,4,0), n = vec3(0,1,0);
        fragColor = vec4(sdfOf(ID_ARM_HINGE_TIP,p), bound_arm_hinge_tip(p),
            materialOf(ID_ARM_HINGE_TIP,p,n,true).surface.diffuse.r,
            sdfOf(ID_ARM_2_HINGE_TIP,vec3(3,0,0)));
    `, [0,0,1,Math.sqrt(5)-2], [
        [{ptKnob_swing:0, ptKnob_size:1}, [Math.sqrt(17)-1, Math.sqrt(17)-1,-1,-1]],
    ]);

    const ring = group('pair', [
        object('dot', sphere, {at:[1,0,0], scale:0.5}).translate([0,1,0]),
    ]).scale([2,3,1]).rotateX(90).translate([0,2,0]);
    check('nonuniform group transforms carry shape bounds', scene({objects:[ring]}), `
        vec3 p = vec3(2,2,3), edge = p + vec3(1,0,0);
        fragColor = vec4(sdfOf(ID_PAIR_DOT,p), sdfOf(ID_PAIR_DOT,edge),
                         sdf_Scene(edge), sdf_Scene(p));
    `, [-0.5,0,0,0.5]);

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

    // Turning the sheet moves its open rim, local color and clip together.
    const cap = surface('cap', {shape:sphere, clip:plane, front:grain, back:clay});
    check('clipped sheet in a scaled group', scene({objects:[
        group('shade', [cap.rotateZ(90)]).scale(2).translate([3,0,0]),
    ]}), `
        vec3 p = vec3(3,2,0), n = vec3(0,1,0);
        fragColor = vec4(sdf_Scene(vec3(5,0,0)), sdf_Scene(vec3(1,0,0)),
                         materialOf(ID_SHADE_CAP,p,n,true).surface.diffuse.r,
                         materialOf(ID_SHADE_CAP,p,n,false).surface.diffuse.r);
    `, [0,2,1,0.5]);

    // The enclosure contains the whole sheet, including the discarded half.
    check('a loose bound cannot replace a clip', scene({objects: [
        surface('dome', {shape: sphere, clip: plane, front: clay, back: clay,
                         bound: glsl`length(q) - 1.5`}).scale(2),
    ]}), `
        vec3 p = vec3(0,2,0);
        sdfAll(p);
        fragColor = vec4(sdf_dome(p), gSDF[ID_DOME], sdf_Scene(p), sdf_Scene(-p));
    `, [0,2,2,0]);

    // 0.1*(r-1) - 0.2 vanishes at radius 3. A stale unit bound misses it.
    check('growth after rescaling the field', one(sphere.modify(glsl`0.1*d`).round(0.2)), `
        fragColor = vec4(sdfOf(ID_A, vec3(1,0,0)), sdfOf(ID_A, vec3(3,0,0)),
                         sdf_Scene(vec3(3,0,0)), sdfOf(ID_A, vec3(4,0,0)));
    `, [-0.2, 0, 0, 0.1]);

    const cloud = material({medium: {meanFreePath: 0.1}});
    // A flight from x=.625 exits the unit ball after .375. Shorter
    // flights must reach their particle with the sampled length intact.
    for(const interior of ['endpoint', 'march']){
        check('sphere flight: ' + interior, scene({
            march: {interior, epsilon: 0.0001},
            objects: [object('ball', sphere, {material: cloud})],
        }), `
            Ray ray = Ray(vec3(.625,0,0), vec3(1,0,0));
            float farDist = .5, nearDist = .25;
            bool farHit = firstBoundary(ray, ID_BALL, farDist);
            bool nearHit = firstBoundary(ray, ID_BALL, nearDist);
            fragColor = vec4(float(farHit), farDist, float(nearHit), nearDist);
        `, [1, .375, 0, .25]);
    }
    // Cross an entire hole. One flight ends back in the material,
    // the other beyond the opposite wall. Both must stop at the first exit.
    check('first exit through a nested core', scene({
        march: {interior:'march', epsilon:0.0001},
        objects: [
            object('core', sphere, {nestedIn:'shell'}),
            object('shell', lib.ball({radius:2}), {material:cloud}),
        ],
    }), `
        Ray ray = Ray(vec3(-1.5,0,0), vec3(1,0,0));
        float a = 3., b = 6.;
        bool hitA = firstBoundary(ray, ID_SHELL, a);
        bool hitB = firstBoundary(ray, ID_SHELL, b);
        fragColor = vec4(float(hitA), a, float(hitB), b);
    `, [1, .5, 1, .5]);
    check('jade bangle stops at the near side of the hole', bangles, `
        Ray ray = Ray(TRANSLUCENT_P - vec3(0.87,0,0), vec3(1,0,0));
        float distance = 1.74;
        bool hit = firstBoundary(ray, ID_TRANSLUCENT, distance);
        fragColor = vec4(float(hit), distance, 0., 0.);
    `, [1,0.28,0,0]);
    check('first exit across a torus', scene({
        march: {interior:'march', epsilon:0.0001},
        objects: [object('ring', lib.torus({ringRadius:2, tubeRadius:.5}), {material:cloud})],
    }), `
        Ray ray = Ray(vec3(-2,0,0), vec3(1,0,0));
        float a = 4., b = 8.;
        bool hitA = firstBoundary(ray, ID_RING, a);
        bool hitB = firstBoundary(ray, ID_RING, b);
        fragColor = vec4(float(hitA), a, float(hitB), b);
    `, [1, .5, 1, .5]);
    const bead = group('bead', [
        object('core', sphere, {nestedIn:'shell'}),
        object('shell', lib.ball({radius:2}), {material:cloud}),
    ]);
    check('each copy excludes only its own inner region', scene({objects:[
        bead, bead.translate([5,0,0]),
    ]}), `
        fragColor = vec4(insideOf(ID_BEAD_SHELL,vec3(0)), insideOf(ID_BEAD_SHELL,vec3(1.5,0,0)),
                         insideOf(ID_BEAD_2_SHELL,vec3(5,0,0)), insideOf(ID_BEAD_2_SHELL,vec3(6.5,0,0)));
    `, [0,1,0,1]);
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

    // Verify the fraction of light remaining after the reference distance.
    const tint = [0.25,0.5,1];
    const depth = knob('tintDepth', {type:'int', min:1, max:3, value:2});
    check('tint, depth and default scattering', scene({objects: [
        object('clear', sphere, {material:glass()}),
        object('green', sphere, {at:[3,0,0], material:glass({tint,depth})}),
        object('wax', sphere, {at:[6,0,0], material:subsurface({tint})}),
    ]}), `
        Medium clearBody = mediumOf(ID_CLEAR, vec3(0));
        Medium greenBody = mediumOf(ID_GREEN, vec3(3,0,0));
        Medium waxBody = mediumOf(ID_WAX, vec3(6,0,0));
        fragColor = vec4(length(clearBody.absorb), exp(-greenBody.absorb.r*2.),
                         exp(-waxBody.absorb.g), waxBody.meanFreePath);
    `, [0,0.25,0.5,0.1]);

    // Both cuts share one recipe. Each branch must use its own coordinates.
    const striped = recipe(glsl`
        float stripeHeight(vec3 p, float rate){ return rate*p.x; }
        vec3 stripeColor(vec3 p, float rate){ return vec3(stripeHeight(p, rate)); }
    `, {rate: 0.8, roughness: 0.1}, {height: 'stripeHeight', variation: 0.3});
    const wide = striped({scale: 4, textured: true});
    const narrow = striped({scale: 2, textured: true});
    check('local recipe cuts and branch scope', scene({objects: [
        object('striped', sphere, {material:wide.where(glsl`q.y > 0.`, narrow)}),
    ]}), `
        vec3 n = vec3(0,1,0);
        Surface a = materialOf(ID_STRIPED, vec3(1,1,0), n, true).surface;
        Surface b = materialOf(ID_STRIPED, vec3(1,-1,0), n, true).surface;
        fragColor = vec4(a.diffuse.r, b.diffuse.r, a.roughness, b.roughness);
    `, [0.4,0.2,0.4,0.1 + 0.3*0.95*0.95*1.1]);

    const dyeColor = proceduralColor(glsl`vec3 dyeColor(vec3 q, float gain, vec3 dye){ return gain*q*dye; }`, {
        gain: 0.5, dye: [1,1,0.5], scale: 2, offset: [1,0,0], pigment: [1,0.5,1],
    });
    const dye = gloss({diffuse: dyeColor, roughness: 0.25});
    check('recipe coordinates and forward declaration', scene({
        glsl: [glsl`vec3 referenceDye(vec3 q){ return dyeColor(q, 1.0, vec3(1.)); }`],
        objects: [solid('dyed', {at:[2,1,0], shape:sphere, material:dye})],
    }), `
        vec3 n = vec3(0,1,0);
        Material m = materialOf(ID_DYED, vec3(4,3,3), n, true);
        fragColor = vec4(m.surface.diffuse, m.surface.roughness);
    `, [0.25,0.25,0.375,0.25]);

    check('zero slate contrast leaves a uniform finish', scene({objects: [
        object('slab', sphere, {material: slate({contrast:0})}),
    ]}), `
        vec3 n = vec3(0,1,0);
        Surface a = materialOf(ID_SLAB, vec3(0,1,0), n, true).surface;
        Surface b = materialOf(ID_SLAB, vec3(0,0,1), n, true).surface;
        fragColor = vec4(a.diffuse-b.diffuse, a.roughness);
    `, [0,0,0,0.52]);

    // At the noise origin, mica darkens and roughens the face without moving it.
    const mica = granite({offset:[0,1,0], scale:2, roughness:0.2, textured:true, bump:0.002});
    check('mica changes the finish and leaves the radius alone', scene({objects: [
        object('rock', sphere, {material:mica}),
    ]}), `
        vec3 p = vec3(0,1,0), n = p;
        Surface s = materialOf(ID_ROCK,p,n,true).surface;
        fragColor = vec4(s.diffuse.r,s.roughness,graniteHeight(vec3(0),14.,0.25),sdfOf(ID_ROCK,p));
    `, [0.024,0.43,0.48,0]);

    check('zero contrast or calcite leaves the normal unchanged', scene({objects: [
        object('shale', sphere, {material:slate({contrast:0, bump:0.005})}),
        object('blue', sphere, {material:lapis({calcite:0, flecks:0, bump:0.005})}),
    ]}), `
        vec3 p = vec3(0,0,1), a = p, b = p;
        Surface s = materialOf(ID_SHALE,p,a,true).surface;
        Surface t = materialOf(ID_BLUE,p,b,true).surface;
        fragColor = vec4(length(a-p),length(b-p),s.roughness,t.roughness);
    `, [0,0,0.52,0.12]);

    const dyeMetal = proceduralColor(glsl`vec3 alloyColor(vec3 q, float red){
        return vec3(red, 0.5, 0.75);
    }`, {red: 0.25, pigment: [1,1,0.5]});
    const alloy = metal({specular: dyeMetal});
    check('a metallic recipe tints the reflection', scene({objects: [
        object('alloy', sphere, {material: alloy}),
    ]}), `
        vec3 n = vec3(0,1,0);
        Surface s = materialOf(ID_ALLOY, vec3(0,1,0), n, true).surface;
        fragColor = vec4(s.specular, s.gloss);
    `, [0.25,0.5,0.375,1]);

    // The two halves of this solid return different media. Moving the ray
    // across the middle does not change the absorption carried by the path.
    const dyeField = glsl`q.x < 0. ? vec3(0.25,1.,1.) : vec3(1.,1.,0.25)`;
    check('surface tint is sampled for each walk', scene({objects: [
        object('pot', sphere, {material:material({medium:{absorb:absorbFor(dyeField,1), meanFreePath:0.016}})}),
        object('control', sphere, {at:[3,0,0], material:clay}),
    ]}), `
        Path path = initializePath(Ray(vec3(-1,0,0), vec3(1,0,0)));
        path.medium = mediumOf(ID_POT,path.ray.pos);
        applyMedium(path,0.5);
        path.ray.pos = vec3(0.5,0,0);
        applyMedium(path,0.5);
        vec3 other = exp(-mediumOf(ID_POT,vec3(1,0,0)).absorb);
        fragColor = vec4(path.throughput.rb, other.b, mediumOf(ID_CONTROL,vec3(4,0,0)).meanFreePath);
    `, [0.25,1,0.25,0]);

    const wave = field(glsl`float wave(vec3 q){ return q.x; }`);
    const helper = glsl`float sampleWave(vec3 q){ return ${wave}(q); }`;
    const height = field(glsl`float height(vec3 q){ return sampleWave(q) + q.y; }`);
    check('field dependencies and local coordinates', scene({glsl: [helper], objects: [
        object('a', sphere.modify(glsl`d + vec4(q, ${height}(q)). /* d = q; */ q // q`).scale(2)),
    ]}), `
        fragColor = vec4(sdfOf(ID_A, vec3(2,0,0)), sdfOf(ID_A, vec3(0,-2,0)),
                         sdfOf(ID_A, vec3(0,0,2)), sdfOf(ID_A, vec3(0)));
    `, [2, -2, 0, -2]);

    // Measure the zero crossings. The step taken between the walls is
    // deliberately shorter than the distance to either wall.
    const sheet = variety('x');
    check('shell before and after scaling', scene({objects: [
        object('fixed', sheet.scale(size).shell(0.05)),
        object('scaled', sheet.shell(0.05).scale(size)),
    ]}), `
        vec3 p = vec3(0.075,0,0);
        fragColor = vec4(sdf_fixed(vec3(-0.05,0,0)), sdf_scaled(vec3(0.05*ptKnob_size,0,0)),
                         sign(sdf_fixed(p)), sign(sdf_scaled(p)));
    `, [0,0,1,-1], [[{ptKnob_size: 1}, [0,0,1,1]]]);

    // 7x = 3.5 becomes y = 2. The equation's coefficient must cancel out.
    const width = knob('width', {min: 0, max: 0.5, value: 0.1});
    const shifted = variety('7*x', {level: 3.5}).scale([2,2,2]).rotateZ(90).translate([0,1,0]);
    check('asymmetric walls at a nonzero level', one(shifted.shell({inward: reach, outward: width})), `
        fragColor = vec4(sdf_a(vec3(0,1.7,0)), sdf_a(vec3(0,2.0+ptKnob_width,0)),
                         sign(sdf_a(vec3(0,2.15,0))), sign(sdf_a(vec3(0,2,0))));
    `, [0,0,1,-1], [[{ptKnob_width: 0.2}, [0,0,-1,-1]]]);

    // On a sphere the gradient changes across the wall. Solve
    // r² - 1 = ±2rt for the two radii of the first-order offset.
    check('curved variety wall', one(variety('x^2 + y^2 + z^2 - 1').shell(0.1)), `
        float r = sqrt(1.01);
        fragColor = vec4(sdf_a(vec3(r-0.1,0,0)), sdf_a(vec3(r+0.1,0,0)),
                         sign(sdf_a(vec3(0))), sign(sdf_a(vec3(1,0,0))));
    `, [0,0,1,-1]);

    const tube = profile.circle({radius: 1}).shell({inward: width}).revolve(2);
    check('one-sided profile wall', one(tube), `
        fragColor = vec4(sdf_a(vec3(3,0,0)), sdf_a(vec3(2.9,0,0)),
                         sdf_a(vec3(2.95,0,0)), sdf_a(vec3(3.1,0,0)));
    `, [0,0,-0.05,0.1]);

    // Local x becomes world y. Uniform scaling preserves the slope of
    // the painted ramp and the surface stays at radius two.
    const ramp = field('float paintedRamp(vec3 q){ return q.x; }');
    check('bump changes the normal only, in the placed frame', scene({objects: [
        solid('coated', {shape:sphere, scale:2, rotate:{axis:[0,0,1], angle:90},
            material:material({bump:{pattern:ramp, depth:0.75}})}),
    ]}), `
        vec3 p = vec3(0,0,2), n = vec3(0,0,1);
        Material paint = materialOf(ID_COATED,p,n,true);
        fragColor = vec4(n, sdfOf(ID_COATED,p));
    `, [0,0.6,0.8,0]);

    const cover = knob('cover', {type:'bool', value:false});
    const pigment = red => material({surface:{diffuse:[red,0,0]}});
    const inlaid = pigment(0.1)
        .where(glsl`q.x > 0.0`, pigment(0.2))
        .where(glsl`q.y > 0.0`, pigment(0.3))
        .where(cover, pigment(0.4));
    check('last matching decoration wins at an overlap', scene({objects:[
        object('painted', sphere, {material:inlaid}),
    ]}), `
        vec3 n = vec3(0,0,1);
        fragColor = vec4(materialOf(ID_PAINTED,vec3(-1,-1,0),n,true).surface.diffuse.r,
                         materialOf(ID_PAINTED,vec3( 1,-1,0),n,true).surface.diffuse.r,
                         materialOf(ID_PAINTED,vec3(-1, 1,0),n,true).surface.diffuse.r,
                         materialOf(ID_PAINTED,vec3( 1, 1,0),n,true).surface.diffuse.r);
    `, [0.1,0.2,0.3,0.3], [[{ptKnob_cover:true},[0.4,0.4,0.4,0.4]]]);

    check('only the selected material bends the normal', scene({objects: [
        object('split', sphere, {
            material: material({bump:{pattern:glsl`q.y`, depth:0.75}})
                .where(glsl`q.z > 0.0`, material({bump:{pattern:ramp, depth:0.75}})),
        }),
    ]}), `
        vec3 a = vec3(0,0,1), b = -a;
        Material top = materialOf(ID_SPLIT,vec3(0,0,1),a,true);
        Material bottom = materialOf(ID_SPLIT,vec3(0,0,-1),b,true);
        fragColor = vec4(a.xy,b.xy);
    `, [0.6,0,0,0.6]);

    // At y=0 the height is one and the displaced radius is 1.25.
    const ridge = field(glsl`float ridge(vec3 q){ return cos(q.y); }`, {gradBound: glsl`1.0`, range: [-1, 1]});
    const amp = knob('amplitude', {min: -1, max: 1, value: -0.25});
    check('negative displacement and its bound', one(sphere.displace(ridge, amp)), `
        fragColor = vec4(sdfOf(ID_A, vec3(1.25,0,0)), sdf_Scene(vec3(1.25,0,0)),
                         sdfOf(ID_A, vec3(1,0,0)), sdfOf(ID_A, vec3(1.5,0,0)));
    `, [0, 0, -0.2, 0.2]);

    // Local x intercepts solve |x| - 1 + 0.25*clamp(x,-1,1) = 0.
    // Rotation sends x to y, then scale and translation give 4.6 and 0.5.
    const stain = field('float stain(vec3 q){ return clamp(q.x,-1.,1.); }', {gradBound:1, range:[-1,1]});
    const stained = material({surface: {diffuse: glsl`vec3(0.5 + 0.5 * ${stain}(q))`}});
    check('texture stays aligned after placement', scene({objects: [
        solid('a', {at:[1,3,0], rotate:{axis:[0,0,1],angle:90}, scale:2, shape:sphere.displace(stain, 0.25), material:stained}),
    ]}), `
        vec3 a = vec3(1,4.6,0), b = vec3(1,0.5,0), n = vec3(0,1,0);
        fragColor = vec4(sdfOf(ID_A,a), sdfOf(ID_A,b),
                         materialOf(ID_A,a,n,true).surface.diffuse.r,
                         materialOf(ID_A,b,n,true).surface.diffuse.r);
    `, [0, 0, 0.9, 0]);

    check('value noise interpolates the lattice with cubic weights', one(sphere), `
        vec3 cell = gl_FragCoord.x * vec3(-4, 6, 2);
        float left = fieldHash(cell);
        float right = fieldHash(cell + vec3(1,0,0));
        float quarter = valueNoise(cell + vec3(0.25,0,0));
        fragColor = vec4(valueNoise(cell) - left, quarter - mix(left, right, 0.15625),
                         valueNoise(cell + vec3(1,0,0)) - right, length(fieldWarp(cell, 0.) - cell));
    `, [0,0,0,0]);

    check('cellular noise measures sites and gaps in cell units', one(sphere), `
        // Keep both site calculations on the GPU. Constant-folded sin can
        // round differently from sin evaluated inside the search loop.
        vec3 q = gl_FragCoord.x * vec3(-0.5, 2.25, 1.5);
        vec3 cell = floor(q);
        float first = 8., second = 8.;
        for(int i = 0; i < 27; ++i){
            vec3 offset = vec3(i%3, (i/3)%3, i/9) - 1.;
            float d = length(q - fieldCellPoint(cell + offset));
            if(d < first){
                second = first;
                first = d;
            }else if(d < second){
                second = d;
            }
        }
        fragColor = vec4(worley(q/2., 2.) - first, worleyEdge(q, 1.) - (second - first),
                         worley(fieldCellPoint(cell), 1.), worleyEdge(q, 1.) - worleyEdge(q/2., 2.));
    `, [0,0,0,0]);

    // At the origin both noises are zero before centering. Mirroring a
    // pattern must preserve its slope bound, including for integer knobs.
    const frequency = knob('grainFreq', {type:'int', min:-8, max:8, value:-3});
    check('signed noise frequency', scene({objects: [
        object('a', sphere.displace(fbm2Height('twoOctaves', frequency), 0.5)),
        object('b', sphere.displace(fbmHeight('fourOctaves', -3), 0.5)),
    ]}), `
        fragColor = vec4(sdfOf(ID_A,vec3(0)), sdfOf(ID_B,vec3(0)),
                         twoOctaves(vec3(0)), fourOctaves(vec3(0)));
    `, [-1.25/(1+1.5*2.33), -1.25/(1+1.5*3.55), -0.5, -0.5]);

    // Rotating around z carries the floor to the right wall.
    const {block} = shapes(`
        float blockDistance(vec3 p){ return boxDistance(p, vec3(1.)); }
        int blockFaceData(vec3 p){ return p.y < -0.99 ? 1 : 0; }
    `);
    const turned = block().scale(2).rotate([0, 0, 1], 90).translate([0, 1, 0]);
    const paint = material({surface: {diffuse: glsl`faceData == 1 ? vec3(1.) : vec3(0.)`}});
    check('material data on a transformed SDF', scene({objects: [object('roomBox', turned, {material: paint})]}), `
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

    // Sign-independent tests of the principal frame, including a rotated saddle.
    const measure = material({surface: {diffuse: glsl`vec3(geometryData.shapeIndex,
        geometryData.curvedness, abs(geometryData.dirMax.x))`}});
    for(const [name, eq, point, expected] of [
        ['sphere', 'x^2+y^2+z^2-4', '2,0,0', [1,0.5,0]],
        ['plane', 'z', '0,0,0', [0,0,0]],
        ['cylinder', 'x^2+y^2-1', '0,1,0', [0.5,Math.SQRT1_2,1]],
        ['saddle', 'z-x*y', '0,0,0', [0,1,Math.SQRT1_2]],
    ]){
        check('principal frame ' + name, scene({objects: [solid('test', {
            shape: variety(eq), material: measure,
        })]}), `
            vec3 n = vec3(0,0,1);
            fragColor = vec4(materialOf(ID_TEST, vec3(${point}), n, true).surface.diffuse, 1.);
        `, [...expected,1]);
    }

    // Two camera rays near a change of branch in the replacement search, one
    // toward a white sphere and one toward a blue. The alternate word must
    // respect the cut.
    check('Soddy branch change', one(lib.soddy({steps: 5, cut: 0.4, tilt: 12})), `
        vec3 p = vec3(-0.725870855,-0.105923816,0.634970522);
        vec3 q = vec3(-0.688537472,0.266378835,0.617330685);
        fragColor = vec4(sdfOf(ID_A,p), sdfOf(ID_A,q),
            soddyBallData(p,5,0.4,12.).radius, soddyBallData(q,5,0.4,12.).radius);
    `, [0.42*0.027958, 0.42*0.022455, 0.075486, 0.059096]);

    check('profile radius knob', one(profile.circle({radius: size}).extrude(0.5)), `
        fragColor = vec4(sdfOf(ID_A, vec3(0)), sdfOf(ID_A, vec3(2,0,0)),
                         sdfOf(ID_A, vec3(0,0,1)), sdfOf(ID_A, vec3(3,0,0)));
    `, [-0.5, 0, 0.5, 1]);

    return `${count} geometry cases passed`;
}
