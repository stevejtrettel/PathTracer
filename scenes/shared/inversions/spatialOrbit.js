import {solid, shapes, knob, glsl} from '../../../js/scenegen/index.js';
import source from './spatialOrbit.glsl?raw';

// The input balls may touch. Scaling their radii below 1 opens a gap
// that separates neighboring branches at every generation.
// Each ball is [x, y, z, radius]. With ringSize, the list holds the main
// mirrors first, then ringSize small mirrors for each main one.
export function spatialOrbit({
    balls,
    radiusScale,
    depth,
    base,
    accent,
    necklace = false,
    band = false,
    ringSize = 0,
}){
    for(const [i, p] of balls.entries()){
        if(!(p[3] > 0)) throw Error('Nonpositive mirror radius');
        for(const q of balls.slice(0, i)){
            const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
            if(d < p[3] + q[3] - 1e-9 || d + Math.max(p[3], q[3]) > 3){
                throw Error('Invalid mirror separation');
            }
        }
    }
    const vectors = list => list
        .map(p => 'vec4(' + p.map(v => v.toFixed(10)).join(',') + ')')
        .join(',\n');
    const data = vectors(balls);
    const mainCount = balls.length/(1 + ringSize);
    let code = source;
    const params = {};
    if(ringSize){
        // Each consecutive block of small mirrors gets a bounding ball.
        const bounds = balls.slice(0, mainCount).map((_, i) => {
            const start = mainCount + i*ringSize;
            const ring = balls.slice(start, start + ringSize);
            const c = [0, 1, 2].map(k => ring.reduce((s, p) => s + p[k], 0)/ringSize);
            const radius = Math.max(...ring.map(([x, y, z, r]) =>
                Math.hypot(x - c[0], y - c[1], z - c[2]) + r
            ));
            return [...c, radius + 1e-6];
        });
        const ringBounds = `const vec4 ringBounds[${mainCount}] = vec4[${mainCount}](`
            + vectors(bounds) + ');';
        code = code
            .replace('// RING_DATA', ringBounds)
            .replaceAll('RING_SIZE', ringSize);
        params.rings = knob('rings', {
            label: 'Mirrors per join',
            type: 'int',
            min: 0,
            max: ringSize,
            value: ringSize,
        });
    }

    // Which mirrors take the accent material.
    let mark = 'index == 0';
    if(ringSize){
        mark = `i == depth && index >= ${mainCount}`;
    } else if(necklace){
        // The first and last beads are neighbors too.
        const last = balls.length - 1;
        mark = `prev >= 0 && abs(index - prev) != 1 && abs(index - prev) != ${last}`;
    } else if(band){
        mark = 'i == depth && mirrors3D[index].w > 0.1 && mirrors3D[index].w < 0.2';
    }

    const {spatial} = shapes(code
        .replaceAll('MIRROR_COUNT', balls.length)
        .replaceAll('MAIN_COUNT', mainCount)
        .replaceAll('RING_ARG', ringSize ? ', int rings' : '')
        .replaceAll('RING_PASS', ringSize ? ', rings' : '')
        .replaceAll('RING_SIZE', 0)
        .replace('// RING_DATA\n\n', '')
        .replace('MIRROR_DATA', data)
        .replace('MARK_LETTER', mark));
    const steps = knob('steps', {
        label: 'Inversions',
        type: 'int',
        min: 0,
        max: 7,
        value: depth,
    });
    // Keep a gap throughout the slider range for scenes with separated mirrors.
    const radius = knob('radius', {
        label: 'Relative mirror radius',
        min: 0.84,
        max: radiusScale === 1 ? 1 : 0.9995,
        step: 0.0005,
        value: radiusScale,
    });
    return solid('orbit', {
        shape: spatial({depth: steps, size: radius, ...params}),
        material: base.where(glsl`partData == 1`, accent),
    });
}
