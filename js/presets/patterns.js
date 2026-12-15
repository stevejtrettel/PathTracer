// Material patterns. A scene supplies the coordinates (local, intrinsic,
// or shape data). Masks plug into .where(), colours into material values.
// Widths are half widths in the supplied coordinates.
import {glsl, lit, field, isGlsl, take, fail, REQUIRED} from '../scenegen/index.js';

// Use the generator's typed slots for literals and knobs. A GLSL
// expression is checked by the shader compiler.
function typed(type, v){
    const text = lit(type, v);
    if(type === 'float' && v?.type === 'int') return glsl`float(${v})`;
    return isGlsl(v) || v?.__knob ? v : glsl([text]);
}
const scalar = v => typed('float', v);
const pair = v => typed('vec2', v);
const rgb = v => typed('vec3', v);

function lineWidth(width){
    if(typeof width === 'number' && width < 0) fail('A line width must be nonnegative');
    return scalar(width);
}

// One contour of a scalar field.
export function isoline(value, options){
    const {level, width} = take('isoline()', options, {level: 0, width: REQUIRED});
    return glsl`(abs((${scalar(value)}) - (${scalar(level)})) < (${lineWidth(width)}))`;
}

// One contour at every integer. Divide the input by the desired spacing.
export function isolines(value, options){
    const {width} = take('isolines()', options, {width: REQUIRED});
    return glsl`(abs(fract((${scalar(value)}) + 0.5) - 0.5) < (${lineWidth(width)}))`;
}

// Both sets of integer contours in a vec2 coordinate system.
export function grid(uv, options){
    const {width} = take('grid()', options, {width: REQUIRED});
    return glsl`any(lessThan(abs(fract((${pair(uv)}) + 0.5) - 0.5), vec2(${lineWidth(width)})))`;
}

// Even cells, including the cell with lower corner (0,0).
export function checker(uv){
    return glsl`(mod(dot(floor(${pair(uv)}), vec2(1.0)), 2.0) < 1.0)`;
}

// Interpolate two colours smoothly, holding each colour beyond its end.
export function colorRamp(value, options){
    const {from, to, min, max} = take('colorRamp()', options, {from: REQUIRED, to: REQUIRED, min: 0, max: 1});
    if(typeof min === 'number' && typeof max === 'number' && min >= max){
        fail('colorRamp(): min must be less than max');
    }
    return glsl`mix(${rgb(from)}, ${rgb(to)}, smoothstep(${scalar(min)}, ${scalar(max)}, ${scalar(value)}))`;
}

// Phase is in turns. RGB vectors allow independent tuning per channel.
export function cosinePalette(value, options){
    const {base, amplitude, frequency, phase} = take('cosinePalette()', options, {
        base: [0.5,0.5,0.5], amplitude: [0.5,0.5,0.5], frequency: [1,1,1], phase: [0,0.33,0.67],
    });
    return glsl`(${rgb(base)} + (${rgb(amplitude)})*cos(2.0*PI*((${rgb(frequency)})*(${scalar(value)}) + (${rgb(phase)}))))`;
}

// A small, static point set. An optional integer count restricts the
// search to a prefix, e.g. the first few generations of an orbit.
export function pointCloudDistance(name, points, options){
    if(!Array.isArray(points) || !points.length) fail('pointCloudDistance(): provide at least one point');
    const {count} = take('pointCloudDistance()', options, {count: points.length});
    const dynamic = isGlsl(count) || (count?.__knob && count.type === 'int');
    if(!dynamic && !(Number.isInteger(count) && count >= 1 && count <= points.length)){
        fail('pointCloudDistance(): count must be an integer from 1 through the number of points or an integer expression');
    }
    const entries = points.map(p => {
        if(!Array.isArray(p) || p.length !== 3 || !p.every(Number.isFinite)){
            fail('pointCloudDistance(): each point must be three finite numbers');
        }
        return lit('vec3', p);
    });
    return field(glsl`float ${glsl([name])}(vec3 q){
    int pointLimit = clamp(${typed('int', count)}, 1, ${glsl([String(points.length)])});
    const vec3 points[] = vec3[](
        ${glsl([entries.join(',\n        ')])}
    );
    vec3 delta = q - points[0];
    float best = dot(delta, delta);
    for(int i = 1; i < pointLimit; ++i){
        delta = q - points[i];
        best = min(best, dot(delta, delta));
    }
    return sqrt(best);
}`);
}

// Differential geometry of the underlying level set in variety coordinates.
// Use the scalars with colorRamp/isoline and the predicates with .where() or keep.
export const curvature = {
    gaussian: glsl`geometryData.K`,
    mean: glsl`geometryData.H`,
    kMin: glsl`geometryData.kMin`,
    kMax: glsl`geometryData.kMax`,
    curvedness: glsl`geometryData.curvedness`,
    shapeIndex: glsl`geometryData.shapeIndex`,
    dirMin: glsl`geometryData.dirMin`,
    dirMax: glsl`geometryData.dirMax`,
    hasDirections: glsl`(dot(geometryData.dirMax,geometryData.dirMax) > 0.5)`,
    normal: glsl`geometryData.normal`,
    regular: glsl`geometryData.regular`,
    negative: glsl`(geometryData.regular && geometryData.K < 0.0)`,
    positive: glsl`(geometryData.regular && geometryData.K > 0.0)`,
};

// Two smooth ramps meet at the neutral colour. The endpoints are the
// colours at -extent and +extent. Outliers saturate without extrapolation.
export function diverging(value, options){
    const {negative, zero, positive, extent} = take('diverging()', options, {
        negative: [0.012,0.13,0.37], zero: [0.89,0.83,0.65], positive: [0.68,0.063,0.02], extent: 1,
    });
    if(typeof extent === 'number' && extent <= 0) fail('diverging(): extent must be positive');
    const t = glsl`( (${scalar(value)}) / max(1.e-20, ${scalar(extent)}) )`;
    return glsl`mix(${rgb(zero)}, (${t} < 0.0 ? ${rgb(negative)} : ${rgb(positive)}), smoothstep(0.,1.,abs(${t})))`;
}
