// Evaluate the tracer's scene functions directly. One float pixel holds
// four measurements, with no camera, random samples or tone mapping.
import {procedural, proceduralMetal, slate} from '../../js/presets/procedural.js';
import {studio, quadLight, sphereLight} from '../../js/presets/studio.js';
import {glass, subsurface} from '../../js/presets/materials.js';
import ComputeShader from '../../js/ComputeShader.js';
import buildShaders from '../../js/shaderData/buildShaders.js';
import {prepareKnobs} from '../../js/shaderData/engineKnobs.js';
import {scene, shapes, solid, surface, lib, material, absorbFor, emit, field, knob, glsl, variety, varieties, profile} from '../../js/scenegen/index.js';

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
            const logs = gl.getAttachedShaders(pass.program).map(s => gl.getShaderInfoLog(s));
            throw new Error(name + ': ' + logs.join(' ') + gl.getProgramInfoLog(pass.program));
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

    // A camera outside the room sees through the near wall. The signed
    // field still has both crossings for surface lookup and normals.
    check('outside camera sees the far wall', one(lib.room({halfSize:[1,1,1]})), `
        Ray ray = Ray(vec3(0,0,3), normalize(vec3(0.1,0.2,-1)));
        fragColor = vec4(raytrace(ray), sdfOf(ID_A,vec3(0,0,1)),
                         sdf_Scene(vec3(0)) - maxDist, float(numLights()));
    `, [4*Math.sqrt(1.05),0,0,0]);

    const cove = one(lib.cove({halfSize:[2,2,2], radius:1}));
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
        fragColor = vec4(p + t*d, sdfOf(ID_A, p + t*d));
    `, [2*Math.sqrt(2)-2, 1+Math.SQRT1_2, 1+Math.SQRT1_2, 0]);
    check('cove exits agree with its SDF from both sides', cove, `
        float error = 0.;
        for(int i = 0; i < 512; ++i){
            float z = (float(i)+0.5)/256. - 1.;
            float a = 2.399963*float(i);
            vec3 d = vec3(sqrt(1.-z*z)*vec2(cos(a),sin(a)),z);
            vec3 p = vec3(1.55,-1.42,1.64);
            float t = trace_Scene(Ray(p,d));
            float outside = trace_Scene(Ray(p-8.*d,d));
            error = max(error, abs(sdfOf(ID_A, p+t*d)));
            error = max(error, abs(outside-8.-t));
        }
        fragColor = vec4(error);
    `, [0,0,0,0]);
    check('scaled studio traces walls and both lights', scene({
        ...studio({floor:-2, size:2}), objects:[object('a', sphere)],
    }), `
        vec3 p = vec3(0,10,6);
        Path floorRay = initializePath(Ray(p, vec3(0,-1,0)));
        stepForward(floorRay);
        fragColor = vec4(floorRay.distance, raytrace(Ray(p, vec3(0,0,1))),
                         length(floorRay.hit.normal - vec3(0,1,0)), float(numLights()));
    `, [12,22,0,4]);

    // A ray can land on a lamp, a rounded corner, or a closer marched
    // object. Only the last hit should use the SDF classifier.
    const stage = scene({...studio(), objects:[object('a', sphere.scale(1))]});
    check('lamp and backdrop normals', stage, `
        vec3 p = vec3(0,6,3);
        Path lamp = initializePath(Ray(p,vec3(-1,0,0)));
        stepForward(lamp);
        vec3 d = normalize(vec3(1));
        Path corner = initializePath(Ray(p+vec3(7,3,8),d));
        stepForward(corner);
        fragColor = vec4(float(lamp.hit.objectID-ID_KEY), length(lamp.hit.normal-vec3(1,0,0)),
                         float(corner.hit.objectID-ID_BACKDROP), length(corner.hit.normal+d));
    `, [0,0,0,0]);
    check('a nearer marched subject supersedes the backdrop', stage, `
        Path path = initializePath(Ray(vec3(0,0,4),vec3(0,0,-1)));
        stepForward(path);
        fragColor = vec4(float(path.hit.objectID-ID_A), path.distance,
                         float(path.hit.frontID-ID_NONE), float(path.hit.backID-ID_A));
    `, [0,3,0,0]);
    const {panel} = shapes(`
        float panelTrace(Ray ray, vec3 centre){ return halfSpaceTrace(ray, centre, vec3(0,1,0)); }
        vec3 panelNormal(vec3 p){ return vec3(0,1,0); }
    `);
    check('trace-only panel preserves the surrounding medium', scene({
        objects: [object('a', sphere, {at:[4,0,0]})],
        environment: object('panel', panel(), {at:[0,-2,0]}),
    }), `
        Path path = initializePath(Ray(vec3(0),vec3(0,-1,0)));
        path.medium.absorb = vec3(0.25);
        stepForward(path);
        fragColor = vec4(float(path.hit.objectID-ID_PANEL), path.ray.pos.y,
                         path.hit.normal.y, path.hit.front.absorb.r);
    `, [0,-2,1,0.25]);

    const panelLight = quadLight({name:'softbox', at:[0,0,2], u:[1,0,0], v:[0.5,1,0], power:3});
    const away = object('subject', sphere, {at:[10,0,0]});
    const panelScene = scene({objects:[away], lights:panelLight});
    check('skew quad footprint, back face, parallel miss', panelScene, `
        vec3 d = vec3(0,0,1);
        Path path = initializePath(Ray(vec3(1.25,0.75,0), d));
        stepForward(path);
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
    check('older sphere table with a quad', scene({
        objects:[away], lights:panelLight, glsl:[glsl`
            #define SCENE_LIGHTS
            int numLights(){ return 2; }
            void lightSphere(int i, out vec3 c, out float r){ c = vec3(0,0,4); r = 2.; }
        `],
    }), `
        SphereLight lamp = lightSphere(0);
        fragColor = vec4(float(numSphereLights()), float(numQuadLights()), lamp.centre.z, lamp.radius);
    `, [1,1,4,2]);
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
        stepForward(path);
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
        fragColor = vec4(sdfOf(ID_A, vec3(0)), hammerStrike(site),
                         opHammer(site, -0.1, 1.0, 0.1, 0.0), opHammer(site, 0.0, 1.0, 0.1, 0.0));
    `, [-1,0.64,0,0.08]);

    // Near face centres the closest sphere can belong to the next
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

    const dye = procedural(glsl`vec3 dyeColor(vec3 q, float gain, vec3 pigment){ return gain*q*pigment; }`, {
        gain: 0.5, pigment: [1,1,0.5], scale: 2, offset: [1,0,0], tint: [1,0.5,1], roughness: 0.25,
    });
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

    const alloy = proceduralMetal(glsl`vec3 alloyColor(vec3 q, float red){
        return vec3(red, 0.5, 0.75);
    }`, {red: 0.25, tint: [1,1,0.5]});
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
        fragColor = vec4(path.light.rb, other.b, mediumOf(ID_CONTROL,vec3(4,0,0)).meanFreePath);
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

    // Two camera rays just before the old five-replacement search skipped
    // a white and a blue sphere. The alternate word must respect the cut.
    check('Soddy branch change', one(lib.soddy({steps: 5, cut: 0.4, tilt: 12})), `
        vec3 p = vec3(-0.725870855,-0.105923816,0.634970522);
        vec3 q = vec3(-0.688537472,0.266378835,0.617330685);
        fragColor = vec4(sdfOf(ID_A,p), sdfOf(ID_A,q),
            soddyBallData(p,5,0.4,12.).y, soddyBallData(q,5,0.4,12.).y);
    `, [0.42*0.027958, 0.42*0.022455, 0.075486, 0.059096]);

    check('profile radius knob', one(profile.circle({radius: size}).extrude(0.5)), `
        fragColor = vec4(sdfOf(ID_A, vec3(0)), sdfOf(ID_A, vec3(2,0,0)),
                         sdfOf(ID_A, vec3(0,0,1)), sdfOf(ID_A, vec3(3,0,0)));
    `, [-0.5, 0, 0.5, 1]);

    return `${count} geometry cases passed`;
}
