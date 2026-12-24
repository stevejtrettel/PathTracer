import {scene, solid, shapes, knob, glsl, lit} from '../../../js/scenegen/index.js';
import {celadon, portraitStudio} from '../../../js/presets/index.js';

export function ceramicFibers({points, palette, thickness, tilt, studio}){
    // The distance between fibers on S³ is half the angle on S².
    // Two tubes touch at a quarter of that angle. A factor of 0.24 leaves a gap.
    let separation = Math.PI;
    points.forEach(([x, y, z], i) => {
        for(const [a, b, c] of points.slice(0, i)){
            separation = Math.min(separation, Math.acos(x*a + y*b + z*c));
        }
    });
    const radius = knob('fiberRadius', {
        label: 'Radius in S³ (radians)',
        min: 0.018,
        max: Math.floor(240*separation)/1000,
        step: 0.001,
        value: thickness,
    });
    const crackle = knob('crackle', {
        label: 'Glaze crackle',
        value: 0.58,
    });
    // Equal radii make the nearest circle the one whose base point
    // maximizes the dot product with the Hopf image of the sample.
    const {bundle} = shapes(`
        const vec3 basePoints[${points.length}] = vec3[](
            ${points.map(p => lit('vec3', p)).join(',\n            ')}
        );

        int nearestFiber(vec3 p){
            float r2 = dot(p, p);
            vec3 h = hopfFiber_map(vec4(2.0*p, r2 - 1.0)/(1.0 + r2));
            int nearest = 0;
            float best = dot(h, basePoints[0]);
            for(int i = 1; i < ${points.length}; i++){
                float score = dot(h, basePoints[i]);
                if(score > best){
                    nearest = i;
                    best = score;
                }
            }
            return nearest;
        }

        vec3 bundleTintData(vec3 p){
            const vec3 colors[${palette.length}] = vec3[](
                ${palette.map(c => lit('vec3', c)).join(',\n                ')}
            );
            return colors[nearestFiber(p) % ${palette.length}];
        }

        float bundleDistance(vec3 p, float radius){
            return hopfFiberDistance(p, basePoints[nearestFiber(p)], radius);
        }
    `);
    return scene({
        objects: [
            solid('fibers', {
                shape: bundle({radius}),
                rotate: {axis: [1, 0, 0], angle: tilt},
                material: celadon({
                    pigment: glsl`tintData`,
                    cells: 8,
                    crackle,
                    roughness: 0.15,
                    gloss: 0.11,
                }),
            }),
        ],
        environment: portraitStudio({size: 2, ...studio}),
        march: {epsilon: 0.000065, maxSteps: 460},
    });
}
