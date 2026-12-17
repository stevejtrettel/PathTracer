// Descartes configurations. Store a ball as (bend * centre, bend),
// where bend is the signed reciprocal radius. The unit enclosure has
// bend -1. Circles use the same coordinates with centre.z = 0.

// Normalized power is negative inside a ball. Like bend and bend*centre,
// it obeys the linear Descartes replacement rule at a fixed query point.
float descartesPower(vec3 p, vec4 ball){
    // Zero bend represents a line bounding the strip.
    if(ball.w == 0.0) return 1.0-dot(ball.xy,p.xy);
    vec3 d = ball.w*p - ball.xyz;
    return (dot(d,d)-1.0)/(2.0*ball.w);
}

// Replace the ball of largest power. Return its slot, or -1 when
// the query already lies in the fundamental region.
int descartesStep(vec4 balls[5], int count, vec3 query, out vec4 next){
    int farthest = 0;
    float largest = -1e10;
    vec4 sum = vec4(0);
    for(int i=0; i<count; i++){
        sum += balls[i];
        float power = descartesPower(query,balls[i]);
        if(power > largest){
            largest = power;
            farthest = i;
        }
    }
    vec4 old = balls[farthest];
    // Descartes uses twice the sum of the other three circles.
    // In space use the sum of the other four spheres.
    vec4 others = sum - old;
    next = (count == 4 ? 2.0*others : others) - old;
    if(next.w <= 0.0 || descartesPower(query,next) >= largest) return -1;
    return farthest;
}

// Planar packings. The displayed radius fits the unit disk, while
// curvature stays in the original units of the Descartes quadruple.
struct PackingCircle {
    vec2 centre;
    float radius;
    float curvature;
    float gap;
    int slot;
    int generation;
};

// Walk through the seed circles, then one new circle per replacement.
struct DescartesWalk {
    mat4 circles;
    vec3 point;
    float bendScale;
    int index;
    int end;
    float direction;
    float offset;
};

DescartesWalk descartesStart(vec3 p, mat4 seed, int steps, float bendScale){
    DescartesWalk walk;
    walk.circles = seed;
    walk.bendScale = bendScale;
    // A negative first bend encloses the disk. With four positive
    // bends (a projection of a spherical packing), draw all four.
    walk.index = seed[0].w < 0.0 ? 1 : 0;
    walk.end = 4 + steps;
    walk.point = p;
    walk.direction = 1.0;
    walk.offset = 0.0;

    // A strip starts with two lines. Fold x into [-1,1] once and
    // remember the inverse map so materials see the original centre.
    if(seed[0].w == 0.0){
        walk.index = 2;
        float x = mod(p.x + 1.0, 4.0) - 2.0;
        walk.point.x = 1.0 - abs(x);
        walk.direction = x < 0.0 ? 1.0 : -1.0;
        walk.offset = p.x - walk.direction*walk.point.x;
    }
    return walk;
}

bool descartesNext(inout DescartesWalk walk, out PackingCircle circle){
    if(walk.index >= walk.end) return false;
    int i = walk.index++;
    int slot = i;
    if(i >= 4){
        // Only the spatial packing needs the fifth slot.
        mat4 c = walk.circles;
        vec4 balls[5] = vec4[5](c[0], c[1], c[2], c[3], vec4(0));
        vec4 next;
        slot = descartesStep(balls, 4, vec3(walk.point.xy,0), next);
        if(slot < 0) return false;
        walk.circles[slot] = next;
    }

    vec4 b = walk.circles[slot];
    float radius = 1.0/b.w;
    vec2 centre = b.xy*radius;
    float gap = length(walk.point - vec3(centre,0)) - radius;
    centre.x = walk.offset + walk.direction*centre.x;
    circle = PackingCircle(centre, radius, walk.bendScale*b.w, gap, slot, max(0,i-3));
    return true;
}

// At z = 0 measure the signed gap to the disk. With a nonzero z,
// measure to the sphere sitting on that same circle.
PackingCircle descartesNearest(vec3 p, mat4 seed, int steps, float bendScale){
    DescartesWalk walk = descartesStart(p, seed, steps, bendScale);
    PackingCircle best, circle;
    descartesNext(walk, best); // Every seed has at least two inner circles.
    while(best.gap >= 0.0 && descartesNext(walk, circle)){
        if(circle.gap < best.gap) best = circle;
    }
    return best;
}
