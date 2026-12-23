// Check the mathematics in WebGL independently of the camera and lighting.
import {lib, glsl, material, scene, solid, surface, varieties} from '../../js/scenegen/index.js';
import {apollonianPacking} from '../../js/presets/packings.js';
import mosaic from '../../scenes/apollonianPlane/src/scene.js';
import shell from '../../scenes/apollonianShell/src/scene.js';
import marble from '../../scenes/enneperMarble/src/scene.js';
import star from '../../scenes/enneperStar/src/scene.js';

export function checkMathematics(check, one){
    const example = one(lib.ball({radius: 1}));
    checkHyperbolicGeometry(check, example);
    checkPackings(check, example);
    checkSurfaces(check, example);
}

function checkHyperbolicGeometry(check, example){
    // A translation to a takes -a to the origin and fixes the two
    // endpoints of that diameter, even close to the ideal boundary.
    check('Poincare translation near the rim', example, `
        vec3 a = vec3(0.9999,0,0);
        vec3 u = vec3(1,0,0);
        fragColor = vec4(hypTranslate(-a,a), hypTranslate(-u,a).x);
    `, [0,0,0,-1]);

    // Directly over the pole of the half-space bend, height h becomes
    // 1/h. The horizontal coordinate is -1 at every positive height.
    check('half-space bend near its boundary pole', example, `
        float h = 0.0002*gl_FragCoord.x;
        vec2 bend = vec2(1,0);
        vec3 p = vec3(1,0,h);
        vec3 q = hypHalfSpaceBend(p,bend);
        fragColor = vec4(q.x, q.y, h*q.z, length(hypHalfSpaceBend(q,-bend) - p));
    `, [-1,0,1,0]);

    // Compare with the defining two inversions off the axis, including
    // the bend values used in Chamber and Hexagonal Pavilion.
    check('half-space bend preserves the metric', example, `
        vec3 p = vec3(0.32,-0.4,0.23), q = vec3(-0.13,0.17,0.51);
        float d = length(p-q)/sqrt(p.z*q.z);
        vec4 errors = vec4(0);
        for(int i=0; i<2; ++i){
            vec2 a = vec2(0,i == 0 ? -0.25 : 0.045);
            vec3 u = hypHalfSpaceBend(p,a), v = hypHalfSpaceBend(q,a);
            errors[2*i] = length(u - opInvert(opInvert(p) - vec3(a,0)));
            errors[2*i+1] = length(u-v)/sqrt(u.z*v.z) - d;
        }
        fragColor = errors;
    `, [0,0,0,0]);

    check('hyperbolic translations and reflections are isometries', example, `
        vec3 p = vec3(0.21,-0.32,0.08), q = vec3(0.04,0.35,0.2);
        vec3 a = vec3(-0.4,0.2,0.3);
        vec4 mirror = hypPlane(vec3(1,2,3),0.42);
        vec3 t = hypTranslate(p,a), r = hypReflect(p,mirror);
        float d = hypDistance(p,q);
        fragColor = vec4(length(hypTranslate(t,-a) - p), hypDistance(t,hypTranslate(q,a)) - d,
                         length(hypReflect(r,mirror) - p), hypDistance(r,hypReflect(q,mirror)) - d);
    `, [0,0,0,0]);

    // Join two ideal points by their orthogonal circle, centered at (1,1).
    // The same arc is the intersection of two perpendicular mirrors.
    check('geodesic, ideal endpoints and perpendicular planes agree', example, `
        vec3 u = vec3(1,0,0), v = vec3(0,1,0);
        vec3 p = (1.0 - inversesqrt(2.0))*(u + v);
        vec3 q = vec3(0.2,0.1,0.13);
        vec4 a = vec4(0,0,1,0), b = vec4(1,1,0,1);
        fragColor = vec4(hypIdealLineDistance(p,u,v), hypEdgeDistance(p,a,b),
                         hypIdealLineDistance(q,u,v) - hypEdgeDistance(q,a,b),
                         hypIdealLineDistance(vec3(0),u,v));
    `, [0,0,0,Math.asinh(1)]);

    // In the ball, a point on the normal at hyperbolic distance h
    // has Euclidean coordinate tanh(h/2).
    check('Euclidean gap to an offset hyperbolic plane', example, `
        vec3 n = vec3(1,0,0);
        fragColor = vec4(hypHalfSpaceDistance(0.5*n,n,0.6,0.9),
                         hypHalfSpaceDistance(0.1*n,n,0.6,0.9),
                         hypHalfSpaceDistance(0.5*n,n,0.0,0.9),
                         hypHalfSpaceDistance(-n,n,0.6,0.9));
    `, [0.5-Math.tanh(0.3),0.1-Math.tanh(0.3),0.5,0.1]);

    check('folding and unfolding a dodecahedral honeycomb', example, `
        CoxeterMirrors m = coxeterMirrors(vec3(5,3,4));
        vec4 x = hypLift(vec3(0.4,0.5,0.3));
        mat4 back;
        float parity;
        vec4 q = coxeterFold(x,m,false,back,parity);
        float side = dot(q.yz,m.side);
        float slant = dot(q.xyz,m.slant.xyz) - q.w*m.slant.w;
        fragColor = vec4(length(back*q - x), dot(q.xyz,q.xyz) - q.w*q.w,
                         max(0.0,max(max(q.x,q.y),max(side,slant))), float(parity >= 0.0));
    `, [0,-1,0,1]);

    // In the Klein model, the polar plane of (2,0,0) is x = 1/2.
    // Its Lorentz normal is (2,0,0,1)/sqrt(3).
    check('ball, hyperboloid and polar plane agree', example, `
        vec3 p = vec3(0.3,-0.4,0.2);
        vec4 x = hypLift(p);
        vec3 pole = vec3(2,0,0);
        vec4 plane = vec4(pole,1)/sqrt(3.0);
        vec4 foot = hypLift(vec3(2.0 - sqrt(3.0),0,0));
        fragColor = vec4(length(hypProject(x) - p), hypPolarProduct(x,pole) - hypPlaneSinh(p,plane),
                         hypPolarProduct(foot,pole), hypPolarProduct(vec4(1,0,0,1),pole));
    `, [0,0,0,1/Math.sqrt(3)]);

    // Mirrors 2 and 3 meet along the x axis. For mirrors 0 and 1,
    // removing the x component from the slanted normal leaves length sin(π/5).
    check('oblique mirror pairs and their common edges', example, `
        CoxeterMirrors m = coxeterMirrors(vec3(5,3,4));
        vec4 x = hypLift(vec3(-0.22,-0.11,-0.15));
        vec4 sides = coxeterSides(x,m);
        float u = (m.slant.z*x.z - m.slant.w*x.w)/sin(PI/5.0);
        float primal = hypEdgeDistance(sides.z,sides.w,PI/4.0);
        float dual = hypEdgeDistance(sides.x,sides.y,PI/5.0);
        fragColor = vec4(primal - asinh(length(x.yz)), dual - asinh(length(vec2(x.x,u))),
                         sides.x + x.x, sides.w + x.y);
    `, [0,0,0,0]);

    // In a {7,3} tiling, B is a vertex and C an edge midpoint.
    check('hyperbolic triangle angles and folding', example, `
        H2Triangle t = h2Triangle(7,3,2);
        vec3 p = h2Disk(vec2(0.05,0.01));
        vec3 q = h2Fold(h2Reflect(p,t.a),t);
        fragColor = vec4(h2Dot(t.b,t.c), h2Dot(t.c,t.a), h2Dot(t.a,t.b), length(q - p));
    `, [-Math.cos(Math.PI/7),-0.5,0,0]);

    // A step toward the nearest rim realizes the hyperbolic clearance.
    check('disk, band and half-space convert to the same clearance', example, `
        float d = 0.32;
        vec2 p = vec2(0.5,0), q = p.yx;
        vec2 a = p + vec2(h2DiskStep(p,d),0);
        vec2 b = q + vec2(0,planeStep(q,true,d));
        float h = 0.7;
        float stepDown = hypStep(vec3(0,0,h),1,d);
        // The band round trip through atan, sin and cos loses about
        // 0.00008 units on SwiftShader. Check it to 0.0001.
        float band = h2PointDistance(h2Band(q),h2Band(b));
        fragColor = vec4(h2PointDistance(h2Disk(p),h2Disk(a)), float(abs(band-d) < 0.0001),
                         log(h/(h-stepDown)), hypToEuclidean(vec3(p,0),-d) + h2DiskStep(p,d));
    `, [0.32,1,0.32,0]);
}

function checkPackings(check, example){
    // After wrapping, (1/2,1/2,1/2) and (3/4,3/4,3/4) alternate.
    // Each pair of inversions restores the original magnification.
    // Use a pixel coordinate (0.5) as in a render. A literal starting
    // point gives a wrong constant magnification on Metal.
    check('Apollonian orbit of period two', example, `
        vec3 p = vec3(2,-2,0) + gl_FragCoord.x;
        float scale = 1.0;
        vec4 trap = apollonianOrbit(p,scale,1.125,0.0);
        fragColor = vec4(length(p - 0.5), scale, length(trap.xyz - 0.5), trap.w);
    `, [0,1,0,0.75]);

    // Unit inversion maps the unit ball about (2,0,0) to the ball
    // about (2/3,0,0) of radius 1/3. The central ball turns inside out.
    check('cubic inversion at the pole, interior, contact and exterior', example, `
        vec3 x = vec3(1,0,0);
        fragColor = vec4(cubicCavityDepth(vec3(0),2.,1.,8,0.),
                         cubicCavityDepth(0.6*x,2.,1.,8,0.),
                         cubicCavityDepth(x,2.,1.,8,0.),
                         cubicCavityDepth(1.5*x,2.,1.,8,0.));
    `, [0,0.6-1/3,0,0.5]);

    // The gap opposite the bottom disk gets a disk centered at (0,2/3)
    // on the first reflection.
    const readCircle = material({surface: {diffuse: glsl`vec3(packingData.curvature,
        packingData.center.y, float(packingData.generation))`}});
    const pearls = apollonianPacking([-1,2,2,3], {steps: 1, pearls: true});
    check('Descartes disk and lifted sphere agree', scene({objects:[
        solid('pearls', {shape: pearls, material: readCircle}),
    ]}), `
        vec3 p = vec3(0,2./3.,1./3.), n = vec3(0,0,1);
        fragColor = vec4(materialOf(ID_PEARLS,p,n,true).surface.diffuse, sdf_pearls(p));
    `, [3,2/3,1,0]);

    // The two chains tangent to the unit enclosure and the right
    // disk of radius 1/2 have bend n²+2 and bend × center (n²-1, ±2n).
    // The lower chain starts one generation earlier than the upper.
    check('Pappus chains through 24 replacements', scene({objects:[
        solid('chain', {shape: apollonianPacking([-1,2,2,3], {steps: 24}), material: readCircle}),
    ]}), `
        vec3 worst = vec3(0);
        for(int i = -24; i <= 24; ++i){
            float n = float(i);
            float bend = n*n + 2.0;
            vec3 p = vec3(n*n - 1.0, 2.0*n, 0)/bend;
            float generation = n < 0.0 ? -n - 1.0 : n;
            vec3 normal = vec3(0,0,1);
            vec3 data = materialOf(ID_CHAIN,p,normal,true).surface.diffuse;
            vec3 error = vec3(data.x/bend - 1.0, data.y - p.y, data.z - generation);
            worst = max(worst,abs(error));
        }
        fragColor = vec4(worst,0);
    `, [0,0,0,0]);

    check('parallel boundaries and the first strip disk', scene({objects:[
        solid('strip', {shape: apollonianPacking([0,0,1,1], {steps: 1}), material: readCircle}),
    ]}), `
        vec3 p = vec3(2,0.75,0), n = vec3(0,0,1);
        fragColor = vec4(materialOf(ID_STRIP,p,n,true).surface.diffuse, sdf_strip(p));
    `, [4,0.75,1,-0.018]);

    check('strip centers unfold on both sides at depth zero', example, `
        mat4 strip = mat4(vec4(0,1,0,0), vec4(0,-1,0,0), vec4(-1,0,0,1), vec4(1,0,0,1));
        vec3 p = vec3(2.75,0.3,0.4);
        PackingCircle a = descartesNearest(p,strip,0,4.0);
        PackingCircle b = descartesNearest(-p,strip,0,4.0);
        fragColor = vec4(a.center.x, b.center.x, a.curvature, b.gap);
    `, [3,-3,4,Math.sqrt(0.3125)-1]);

    // The origin is inside seed 0. The first replacement in slot 3
    // covers (-0.3,-0.44) with a disk of radius 0.177688.
    const tileHeight = 0.32*0.17768796096514355;
    check('projected disks keep slot zero and raise the first teal tile', mosaic, `
        vec3 p = vec3(0,0,0.074), q = vec3(-0.3,-0.44,0);
        vec3 n = vec3(0,0,1);
        q.z = -sdf_packing(q)/0.44;
        fragColor = vec4(sdf_packing(p), materialOf(ID_PACKING,p,n,true).surface.diffuse.r,
                         q.z, materialOf(ID_PACKING,q,n,true).surface.diffuse.g);
    `, [0,0.012,tileHeight,0.156], [
        [{ptKnob_steps: 0}, [0,0.012,0,0.018]],
        [{ptKnob_steps: 1}, [0,0.012,tileHeight,0.156]],
    ]);

    // At a cap's pole, the chord to its rim has length sqrt(2-2h/|v|).
    // The two packings count their first layer differently. The tetrahedron
    // starts with all four caps, the icosahedron with three per face.
    const chord = (h,k) => Math.sqrt(2 - 2*h/Math.hypot(h,k));
    const phi = (1+Math.sqrt(5))/2;
    const h = 3*phi + 2*Math.sqrt(3*phi*phi-1);
    check('tetrahedral and icosahedral openings', shell, `
        vec3 pole = vec3(0,0,1);
        vec3 face = normalize(vec3(1));
        fragColor = vec4(sdf_shell(-pole), sdf_shell(pole),
                         icosahedralDistance(face,0,0.001), icosahedralDistance(face,1,0.001));
    `, [chord(1,Math.SQRT2)-0.0005, chord(5,Math.SQRT2)-0.0005, -0.001, chord(h,1)-0.001], [
        [{ptKnob_steps: 0}, [chord(1,Math.SQRT2)-0.0005, -0.0005, -0.001, chord(h,1)-0.001]],
    ]);

    // Replacing the unit enclosure leaves a small ball at the origin.
    // Its radius is the seed center distance minus the seed radius.
    const central = (Math.sqrt(1.5)-1)/(Math.sqrt(1.5)+1);
    check('Soddy packing and complement share the central wall', example, `
        vec3 p = vec3(0);
        fragColor = vec4(soddyDistance(p,0,1.,0.)/0.42, soddyDistance(p,1,1.,0.)/0.42,
                         soddyLimitDistance(p,1,1.), soddyBallData(p,1,1.,0.).radius);
    `, [central,-central,central,central]);

    // At cut = -0.6 all four seeds are gone. The two surviving balls
    // at depth two have bend 1 + 3√(3/2) and centers (±1,±1,-5) r/√2.
    const foam = lib.soddy({steps: 2, cut: -0.6, tilt: 0});
    check('Soddy ray with all seeds hidden', scene({
        objects: [solid('foam', {shape: foam, material: material({})})],
        march: {epsilon: 0.000032},
    }), `
        float r = 1.0/(1.0 + 3.0*sqrt(1.5));
        float x = r/sqrt(2.0);
        Ray ray = Ray(vec3(x,x,0), vec3(0,0,-1));
        float t = raymarch(ray,1.0).distance;
        float front = 5.0*x - r;
        fragColor = vec4(float(abs(t - front) < 0.0001), sdf_foam(vec3(x,x,-front)), 0, 0);
    `, [1,0,0,0]);

    // Four equal spheres centered exactly on the cut must all survive.
    check('Soddy equatorial centers', example, `
        float r = 1.0/(5.0 + 8.0*sqrt(1.5));
        vec3 x = vec3(6.0*sqrt(2.0)*r,0,0);
        fragColor = vec4(soddyDistance(x,5,0.,0.), soddyDistance(-x,5,0.,0.),
                         soddyDistance(x.yxz,5,0.,0.), soddyDistance(-x.yxz,5,0.,0.));
    `, Array(4).fill(-0.42/(5 + 8*Math.sqrt(1.5))));
}

function checkSurfaces(check, example){
    check('stereographic projection and signed chord step', example, `
        vec3 p = vec3(0.3,0.2,-0.5), q = vec3(-0.6,0,0.4);
        vec4 a = invStereo(p), b = invStereo(q);
        float chord = 2.0*length(p-q)/sqrt((1.0+dot(p,p))*(1.0+dot(q,q)));
        float stepSize = stereoStep(p,chord);
        fragColor = vec4(dot(a,a), length(a-b) - chord, stepSize + stereoStep(p,-chord),
                         float(stepSize > 0.0 && stepSize <= length(p-q)));
    `, [1,0,0,1]);

    // A displacement along the normal has no component in either
    // parameter direction. Both charts use the same tangent projection.
    check('Enneper star chart and tangent projection', star, `
        vec2 w = vec2(0.3,-0.4);
        vec3 du, dv;
        vec3 p = starPoint(w,du,dv);
        vec3 delta = 0.2*du - 0.3*dv + cross(du,dv);
        vec3 chart = starPatch(p,1.0);
        fragColor = vec4(conformalStep(delta,du,dv), length(chart.xy-w), chart.z);
    `, [0.2,-0.3,0,0]);

    // Use the parametrization as a reference, including both diagonals
    // where the degree-nine equation has a spurious zero gradient.
    check('Enneper parameter grid and regular central patch', example, `
        float residual = 0.0, parameterError = 0.0, minGradient = 1e6;
        for(int i = -4; i <= 4; ++i)
        for(int j = -4; j <= 4; ++j){
            float u = float(i)/5.0, v = float(j)/5.0;
            vec3 p = vec3(u - u*u*u/3.0 + u*v*v, v - v*v*v/3.0 + u*u*v, u*u - v*v);
            vec4 f = enneperField(p);
            residual = max(residual,abs(f.w));
            parameterError = max(parameterError,abs(enneperParameterRadius2(p) - u*u - v*v));
            minGradient = min(minGradient,length(f.xyz));
        }
        fragColor = vec4(residual, parameterError, float(minGradient > 0.1), enneperField(vec3(0)).z);
    `, [0,0,1,1]);

    // Cross the two parameter tangents. The oriented normal must follow
    // the same sheet on either side of each double curve.
    check('Enneper orientation through the double curves', example, `
        float worst = 0.0;
        for(int i = 0; i < 4; ++i){
            float r = i < 2 ? 1.6 : 1.9;
            vec2 uv = (i%2 == 0) ? vec2(r,0) : vec2(0,r);
            float t = r*r;
            vec3 p = vec3(uv*(1.0-t/3.0), uv.x*uv.x-uv.y*uv.y);
            vec3 expected = vec3(-2.0*uv.x, 2.0*uv.y, 1.0-t)/(1.0+t);
            vec3 normal = normalize(enneperField(p).xyz);
            if(enneperReverseData(p,1.0)) normal = -normal;
            worst = max(worst,length(normal - expected));
        }
        fragColor = vec4(worst,0,0,0);
    `, [0,0,0,0]);

    check('the Enneper veil has a resolvable normal gap', marble, `
        vec3 dz = vec3(0,0,0.005);
        fragColor = vec4(sdf_veil(VEIL_P), float(sdf_veil(VEIL_P + dz) > EPSILON),
                         float(sdf_veil(VEIL_P - dz) < -EPSILON), sdf_veil(VEIL_P + vec3(0.2,0.2,0)));
    `, [0,1,1,0]);

    // Reference from costaPoint(0.25,0.25) in scripts/costa-seeds.mjs.
    // This diagonal is fixed by the symmetry (x,y,h) -> (y,x,-h).
    check('Costa handle on the symmetry plane', example, `
        vec3 du, dv;
        vec3 p = costa_eval(vec2(0.25),du,dv);
        fragColor = vec4(p, length(du)/length(dv));
    `, [0.9550494473,0.9550494473,0,1]);

    // The Costa projection divides both tangent components by |du|².
    // Check conformality and measure both errors in parameter units.
    check('Costa tangent frame and chart recovery', example, `
        vec2 uv = vec2(0.18,0.32);
        vec3 du, dv;
        vec3 p = costa_eval(uv,du,dv);
        vec4 chart = costaChartData(p.xzy);
        fragColor = vec4(dot(normalize(du),normalize(dv)), length(dv)/length(du),
                         length(uv - chart.xy), chart.z/length(du));
    `, [0,1,0,0]);

    // On the helicoid the axis is regular. On the Scherk surfaces
    // the crossing lines in a horizontal slice also lie on smooth sheets.
    const paint = material({surface: {diffuse: glsl`vec3(geometryData.H, geometryData.K,
        float(geometryData.regular))`}});
    for(const [name, point, K] of [
        ['catenoid', '1,0,0', -1],
        ['helicoid', '0,0,0.7', -1],
        ['scherkFirst', 'PI/2.,PI/2.,0', -0.25],
        ['scherkSecond', '0,0,0', -1],
    ]){
        check('minimal surface ' + name, scene({objects:[
            surface('sheet', {shape: varieties[name](), front: paint, back: paint}),
        ]}), `
            vec3 p = vec3(${point}), n = vec3(0,0,1);
            fragColor = vec4(materialOf(ID_SHEET,p,n,true).surface.diffuse, sdf_sheet(p));
        `, [0,K,1,0]);
    }
}
