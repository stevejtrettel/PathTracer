// [p,q] draws regular p-gons, q meeting at each vertex.
// [p,q,r] draws all the triangles with angles pi/p, pi/q, pi/r.
import {lib, glsl, take, fail} from '../scenegen/index.js';

function width(value, standard){
    if(value === true) return standard;
    if(value === false) return 0;
    if(value?.__knob && value.type === 'float' && value.min >= 0) return value;
    if(Number.isFinite(value) && value >= 0) return value;
    fail('hyperbolicTiling(): edge and vertex widths must be nonnegative');
}

export function hyperbolicTiling(symbol, options){
    if(!Array.isArray(symbol) || ![2, 3].includes(symbol.length)){
        fail('hyperbolicTiling(): use [p,q] for polygons or [p,q,r] for triangles');
    }
    const [p, q, r = 2] = symbol;
    const orders = [p, q, r].map(x => {
        if(x?.__knob && x.type === 'int') return x.min;
        return x;
    });
    if(!orders.every(n => Number.isInteger(n) && n >= 2)){
        fail('hyperbolicTiling(): orders must be integers of at least 2');
    }
    if(orders.reduce((sum, n) => sum + 1/n, 0) >= 1 - 1e-12){
        fail('hyperbolicTiling(): angles must sum to less than pi across the slider range');
    }

    const {model, length, slide, faces, edges, vertices, depth, relief} = take('hyperbolicTiling()', options, {
        model: 'disk', length: 2.4, slide: 0,
        faces: true, edges: true, vertices: false,
        depth: 0.025, relief: 0,
    });
    if(!['disk', 'band'].includes(model)) fail("hyperbolicTiling(): model is 'disk' or 'band'");
    if(typeof faces !== 'boolean' && !(faces?.__knob && faces.type === 'bool')){
        fail('hyperbolicTiling(): faces must be true or false');
    }
    const fill = faces?.__knob ? glsl`float(${faces})` : Number(faces);
    const edge = width(edges, 0.025);
    const vertex = width(vertices, 0.075);
    if(!faces && !(edge?.min ?? edge) && !(vertex?.min ?? vertex)){
        fail('hyperbolicTiling(): enable faces, edges or vertices');
    }
    if(!((depth?.min ?? depth) > 0 && (relief?.min ?? relief) >= 0)){
        fail('hyperbolicTiling(): use positive depth and nonnegative relief');
    }
    if(model === 'band' && !((length?.min ?? length) > 0)){
        fail('hyperbolicTiling(): band half-length must be positive');
    }
    return lib.planeTiling({
        orders: glsl`vec3(${p}, ${q}, ${r})`,
        triangles: symbol.length === 3 ? 1 : 0,
        extent: model === 'band' ? length : 0,
        slide,
        parts: glsl`vec3(${fill}, ${edge}, ${vertex})`,
        depth,
        relief,
    });
}
