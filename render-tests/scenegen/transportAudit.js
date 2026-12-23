// Diagnostic rays through an ellipsoid, a bumped mirror and a graded lens.
// It reports measurements rather than passing or failing.
// Run with node scripts/render-diff.mjs --transport-audit.
import Camera, {orbitView} from '../../js/Camera.js';
import FloatImage from '../../js/FloatImage.js';
import ComputeShader from '../../js/ComputeShader.js';
import buildShaders from '../../js/shaderData/buildShaders.js';
import {prepareKnobs} from '../../js/shaderData/engineKnobs.js';
import {emit, glsl, lib, material, scene, solid} from '../../js/scenegen/index.js';
import {glass, gradedIndex} from '../../js/presets/materials.js';
import bangles from '../../scenes/jadeBangles/src/scene.js';
import cups from '../../scenes/porcelainTeacup/src/scene.js';

function subject(shape, finish, at = [0, 0, 0]){
    return scene({objects: [solid('sampleObject', {shape, material: finish, at})]});
}

export function measureTransport(){
    const gl = document.createElement('canvas').getContext('webgl2');
    if(!gl?.getExtension('EXT_color_buffer_float')) throw new Error('Float render targets required');
    const size = {x: 1, y: 1};
    const pixel = new FloatImage(gl, size);
    const camera = new Camera(orbitView({distance: 4}));
    const results = {};

    function measure(name, description, labels, body){
        const generated = emit(description);
        const {tracer} = buildShaders(generated, camera, prepareKnobs(generated.knobs, {}));
        tracer.shader = `#define main tracerMain
${tracer.shader}
#undef main
float raytrace(Ray ray){
    int environment;
    return raytrace(ray, environment, false).distance;
}
void main(){
    seed = 123u;
    wavelength = 0.5;
    ${body}
}`;
        const pass = new ComputeShader(tracer, gl, size);
        try{
            pass.draw(pixel);
            const values = pixel.readPixel(0, 0);
            results[name] = Object.fromEntries(labels.map((key, i) => [key, values[i]]));
        }finally{
            gl.deleteProgram(pass.program);
        }
    }

    try{
        const oval = lib.ellipsoid({radii: [3, 1, 1]});
        measure('ellipsoid', subject(oval, glass()), ['center', 'region', 'nearCenter', 'exit'], `
            vec3 p = vec3(0.01, 0, 0);
            float exitDistance = raytrace(Ray(p, vec3(0, 1, 0)));
            fragColor = vec4(sdfOf(0, vec3(0)), float(regionAt(vec3(0))), sdfOf(0, p), exitDistance);
        `);

        const plane = lib.halfSpace({normal: [0, 1, 0]});
        const mirror = material({gloss: 1, bump: {pattern: glsl`q.x`, depth: 0.1}});
        measure('mirror', subject(plane, mirror), ['incidentDotNormal', 'outgoingY', 'originY', 'nextHit'], `
            Path path = initializePath(Ray(vec3(0), normalize(vec3(1, -0.05, 0))));
            readSurface(path, path.ray.pos);
            float facing = dot(path.ray.dir, path.hit.normal);
            scatter(path, 1.);
            fragColor = vec4(facing, path.ray.dir.y, path.ray.pos.y, raytrace(path.ray));
        `);

        // The index has zero gradient along this diameter. Translating the
        // sphere and its ray together should preserve the unit exit length.
        const lens = gradedIndex({ior: glsl`1.5 + q.y*q.y`});
        for(const x of [0, 120]){
            const ball = subject(lib.ball({radius: 1}), lens, [x, 0, 0]);
            measure('lens at ' + x, ball, ['sky', 'distance', 'endX', 'object'], `
                Path path = initializePath(Ray(vec3(${x}.0, 0, 0), vec3(1, 0, 0)));
                path.region = 0;
                path.medium = mediumOf(0, path.ray.pos);
                stepForward(path, false);
                fragColor = vec4(float(path.hit.isSky), path.distance, path.ray.pos.x, float(path.hit.objectID));
            `);
        }

        // Start in one side of the tube and aim through the hole.
        for(const interior of ['endpoint', 'march']){
            const study = {...bangles, march: {...bangles.march, interior}};
            measure(interior, study, ['hit', 'distance', 'startSdf', 'endSdf'], `
                Ray ray = Ray(TRANSLUCENT_P - vec3(0.87, 0, 0), vec3(1, 0, 0));
                float d = 1.74;
                bool hit = firstBoundary(ray, ID_TRANSLUCENT, d);
                fragColor = vec4(float(hit), d, sdf_translucent(ray.pos), sdf_translucent(ray.pos + 1.74*ray.dir));
            `);
        }

        // A ray in the porcelain reflects from the inside of the gold rim.
        measure('gold rim', cups, ['before', 'after', 'region', 'hit'], `
            vec3 rim = GILDED_P + vec3(-1, 1.11, 0);
            Path path = initializePath(Ray(rim, vec3(0, 1, 0)));
            path.region = ID_GILDED;
            path.medium = mediumOf(ID_GILDED, GILDED_P + vec3(-0.8, 0.48, 0));
            float before = path.medium.meanFreePath;
            readSurface(path, rim);
            scatter(path, 1.);
            fragColor = vec4(before, path.medium.meanFreePath, float(path.region), float(path.hit.objectID));
        `);
        return results;
    }finally{
        pixel.dispose();
    }
}
