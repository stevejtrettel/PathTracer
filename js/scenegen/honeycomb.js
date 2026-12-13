// A Schläfli symbol and a view define one reflection chamber.
// Use it to draw the cells themselves or to repeat a local shape.
import {Shape, lib} from './shapes.js';
import {libraryFile} from './catalogue.js';
import {take, fail} from './check.js';
import {lit, F, glsl} from './glsl.js';

const zero = [0, 0, 0];

// A point in Klein coordinates gives a finite site only inside the ball.
// The distance to the nearest mirror missing that site sets its scale.
function site(x, y, z, side){
    const w2 = 1 - x*x - y*y - z*z;
    if(w2 < 1e-10) return null;
    const w = Math.sqrt(w2);
    // Fit the unit motif inside 80% of the inscribed hyperbolic radius.
    // The remaining clearance bounds steps towards neighbouring copies.
    const radius = Math.tanh(0.4*Math.asinh(side/w));
    return [x/(1+w), y/(1+w), z/(1+w), radius];
}

function chamber(symbol){
    if(!Array.isArray(symbol) || symbol.length !== 3 || !symbol.every(n => Number.isInteger(n) && n >= 3)){
        fail('honeycomb(): give three integers of at least 3, e.g. [5, 3, 4]');
    }
    const [a,b,c] = symbol.map(n => Math.cos(Math.PI/n));
    const s = Math.sin(Math.PI/symbol[2]);
    const h2 = a*a + (b/s)**2 - 1;
    if(h2 <= 1e-10) fail('honeycomb(): this symbol is spherical or Euclidean, choose a hyperbolic one');
    const h = Math.sqrt(h2);

    // Intersect triples of mirrors in the Klein ball. For the chamber
    // incentre, require all four signed mirror products to be equal.
    const t = (1+c)/s;
    const k = h/(1+a+b*t/s);
    return {
        chamber: site(-k, -k, -k*t, k),
        edge: site(0, 0, 0, h),
        face: site(0, 0, -h*s/b, h*s*s/b),
        vertex: site(-h/a, 0, 0, h/a),
        cell: site(0, -s*s*h/(b*c), -s*h/b, s*s*h/(b*c)),
    };
}

export function honeycomb(symbol, options){
    const sites = chamber(symbol);
    symbol = [...symbol];
    const {model, cut} = take('honeycomb()', options, {
        model: 'ball', cut: options?.model === 'halfSpace' ? 0.025 : 0.86,
    });
    if(!['ball', 'halfSpace'].includes(model)) fail("honeycomb(): model is 'ball' or 'halfSpace'");
    const view = model === 'ball' ? 0 : 1;
    const lo = cut?.__knob ? cut.min : cut;
    const hi = cut?.__knob ? cut.max : cut;
    if(!(lo > 0 && Number.isFinite(hi)) || (model === 'ball' && hi >= 1)){
        fail('honeycomb(): cut must be positive and below 1 in the ball');
    }
    const center = sites.cell?.slice(0,3) ?? zero;
    const vertex = sites.vertex?.slice(0,3) ?? zero;

    function anchor(at){
        if(!Object.hasOwn(sites, at)) fail('honeycomb(): choose chamber, edge, face, vertex or cell');
        if(!sites[at]) fail(`honeycomb(): [${symbol}] has no finite ${at} site`);
        return sites[at];
    }

    function skeleton(parts = {edges: 0.04}){
        const {faces, edges, vertices, cells} = take('skeleton()', parts, {
            faces: 0, edges: 0, vertices: 0, cells: 0,
        });
        const widths = [faces, edges, vertices, cells];
        const minima = widths.map(x => x?.__knob ? x.min : x);
        if(minima.some(x => !Number.isFinite(x) || x < 0) || !minima.some(x => x > 0)){
            fail('skeleton(): use nonnegative radii with at least one positive');
        }
        if(vertices) anchor('vertex');
        if(cells) anchor('cell');
        return lib.coxeter({symbol, model: view, cut, center, vertex,
            widths: glsl`vec4(${faces}, ${edges}, ${vertices}, ${cells})`});
    }

    function repeat(shape, options){
        if(!(shape instanceof Shape)) fail('repeat(): give a shape to repeat');
        shape.single('repeat()');
        const {at} = take('repeat()', options, {at: 'chamber'});
        const site = anchor(at);
        const args = [lit('vec3', symbol), view, F(cut), lit('vec3', center), lit('vec4', site)];
        const local = p => `honeyLocal(${p}, ${args.join(', ')})`;
        return new Shape({
            args: [shape, cut],
            uses: [libraryFile('coxeter'), ...shape.uses],
            bound: (b, p) => `honeyCut(${p}, ${view}, ${F(cut)})`,
            dist: (b, p) => {
                const q = b.let('vec3', local(p));
                const d = shape.dist(b, q);
                return `honeyRepeat(${p}, ${view}, ${F(cut)}, ${q}, ${F(site[3])}, ${d})`;
            },
            data: (shape.data ?? []).map(d => ({...d, call: (q, dataFor, scale) => d.call(local(q), dataFor, scale)})),
        });
    }

    // tileData gives triangle parity and distances to the nearest
    // triangle and polygon edges. Only a hyperideal corner opens a disk.
    function floor(options){
        if(model !== 'halfSpace') fail('floor(): use the halfSpace model');
        const {bend, squareInlay} = take('floor()', options, {bend: [0, 0], squareInlay: false});
        const plane = lib.halfSpace({normal: [0, 0, 1]});
        const [p,q,r] = symbol;
        const disks = p*q > 2*(p+q) || q*r > 2*(q+r);
        if(squareInlay && (p !== 4 || q !== 4)) fail('floor(): squareInlay needs [4, 4, r]');
        const square = typeof squareInlay === 'boolean' ? String(squareInlay) : lit('bool', squareInlay);
        const args = [lit('vec3', symbol), lit('vec2', bend), square];
        return new Shape({
            dist: plane.dist, trace: plane.trace, args: [plane, options],
            uses: disks ? [...plane.uses, libraryFile('coxeter')] : plane.uses,
            data: [{name: 'tileData', type: 'vec3', call: q => disks
                ? `coxeterBoundary((${q}).xy, ${args.join(', ')})` : 'vec3(-1.0)'}],
        });
    }

    return {skeleton, repeat, floor};
}
