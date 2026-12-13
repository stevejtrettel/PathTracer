// Descartes configurations. Store a ball as (bend * centre, bend),
// where bend is the signed reciprocal radius. The unit enclosure has
// bend -1. Circles use the same coordinates with centre.z = 0.
vec4 packingSeed(vec3 direction, float ratio){
    return vec4(direction*ratio,1.0+ratio);
}

// Normalized power is negative inside a ball. Like bend and bend*centre,
// it obeys the linear Descartes replacement rule at a fixed query point.
float packingPower(vec3 p, vec4 ball){
    // Zero bend represents a line bounding the strip.
    if(ball.w == 0.0) return 1.0-dot(ball.xy,p.xy);
    vec3 d = ball.w*p - ball.xyz;
    return (dot(d,d)-1.0)/(2.0*ball.w);
}

// Replace the ball of largest power. Return its slot, or -1 when
// the query already lies in the fundamental region.
int packingStep(inout vec4 balls[5], int count, vec3 query, out vec4 old){
    int farthest = 0;
    float largest = -1e10;
    vec4 sum = vec4(0);
    for(int i=0; i<count; i++){
        sum += balls[i];
        float power = packingPower(query,balls[i]);
        if(power > largest){
            largest = power;
            farthest = i;
        }
    }
    old = balls[farthest];
    vec4 next = (count == 5 ? 1.0 : 2.0)*(sum-old) - old;
    if(next.w <= 0.0 || packingPower(query,next) >= largest) return -1;
    balls[farthest] = next;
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

// Visit the seed circles, then one new circle per replacement.
// A strip starts with two lines instead of one enclosing circle.
int descartesStart(mat4 seed, out vec4 balls[5]){
    for(int i=0; i<4; i++) balls[i] = seed[i];
    return seed[0].w == 0.0 ? 2 : 1;
}

bool descartesNext(inout vec4 balls[5], int i, vec3 p, mat4 seed, float bendScale,
                   out PackingCircle circle){
    // Fold a strip into [-1,1], remembering how to unfold the centre.
    vec3 q = vec3(p.xy,0);
    float direction = 1.0;
    if(seed[0].w == 0.0){
        float x = mod(p.x+1.0,4.0)-2.0;
        q.x = 1.0-abs(x);
        direction = x < 0.0 ? 1.0 : -1.0;
    }

    int slot = i;
    vec4 old;
    if(i >= 4) slot = packingStep(balls,4,q,old);
    if(slot < 0) return false;

    vec4 b = balls[slot];
    float r = 1.0/b.w;
    vec2 centre = b.xy*r;
    if(seed[0].w == 0.0) centre.x = p.x + direction*(centre.x-q.x);
    float gap = length(p-vec3(centre,0))-r;
    circle = PackingCircle(centre,r,bendScale/r,gap,slot,max(0,i-3));
    return true;
}

// At z = 0 this is the signed gap to the disk. With a nonzero z,
// measure to the sphere sitting on that same circle.
PackingCircle descartesNearest(vec3 q, mat4 seed, int steps, float bendScale){
    vec4 balls[5];
    int first = descartesStart(seed,balls);
    PackingCircle best = PackingCircle(vec2(0),1.0,0.0,1e10,0,0);
    for(int i=first; i<4+steps; i++){
        PackingCircle circle;
        if(!descartesNext(balls,i,q,seed,bendScale,circle)) break;
        if(circle.gap < best.gap) best = circle;
        if(best.gap < 0.0) break;
    }
    return best;
}

PackingCircle descartesPackingData(vec3 q, mat4 seed, int steps, float bendScale){
    return descartesNearest(vec3(q.xy,0),seed,steps,bendScale);
}

// A thin plate painted with the packing, or the spheres themselves.
// For a strip, extent is the half-length of the visible window.
float descartesBound(vec3 p, mat4 seed, float depth, float extent, int pearls){
    float edge = seed[0].w == 0.0 ? max(abs(p.x)-extent,abs(p.y)-1.0) : length(p.xy)-1.0;
    if(pearls == 0) return max(edge,abs(p.z)-depth);
    if(seed[0].w == 0.0) return max(abs(p.x)-extent,length(p.yz)-1.0);
    return length(p)-1.0;
}

float descartesDistance(vec3 p, mat4 seed, int steps, float bendScale, int pearls, float depth, float extent){
    if(pearls == 0) return descartesBound(p,seed,depth,extent,pearls);
    float gap = 0.52*descartesNearest(p,seed,steps,bendScale).gap;
    return seed[0].w == 0.0 ? max(abs(p.x)-extent,gap) : gap;
}

// In space the four tetrahedral seeds sit inside the unit sphere.
// Only balls whose centres lie below the plane enter the distance.
void soddyCandidate(vec3 p, vec4 plane, vec4 b, int slot, inout vec3 best){
    if(b.w <= 0. || dot(plane.xyz,b.xyz) > plane.w*b.w) return;
    float gap = (length(b.w*p-b.xyz)-1.0)/b.w;
    if(gap < best.x) best = vec3(gap,1.0/b.w,float(slot));
}

vec3 soddySearch(vec3 p, int steps, vec4 plane){
    float k = sqrt(1.5);
    vec4 balls[5];
    balls[0] = vec4(0,0,0,-1);
    balls[1] = packingSeed(normalize(vec3( 1, 1, 1)),k);
    balls[2] = packingSeed(normalize(vec3(-1,-1, 1)),k);
    balls[3] = packingSeed(normalize(vec3(-1, 1,-1)),k);
    balls[4] = packingSeed(normalize(vec3( 1,-1,-1)),k);
    vec3 best = vec3(10,1,0);
    for(int i=1; i<5; i++) soddyCandidate(p,plane,balls[i],i,best);
    int previous = -1;
    vec4 old = vec4(0);
    for(int i=0; i<steps && best.x >= 0.; i++){
        vec4 replaced;
        int slot = packingStep(balls,5,p,replaced);
        if(slot < 0) break;
        vec4 b = balls[slot];
        soddyCandidate(p,plane,b,slot,best);
        // The two largest powers can trade places just outside a sphere.
        // For a pair i,j the last ball is 2*sum - 3*old_i - 2*old_j.
        // Test j,i as well, without spending another generation.
        if(previous >= 0 && previous != slot)
            soddyCandidate(p,plane,b + old - replaced,previous,best);
        previous = slot;
        old = replaced;
    }
    return best;
}

// Tilt the cutting plane about y. The unit normal keeps cut in scene units.
vec4 soddyPlane(float cut, float tilt){
    float a = radians(tilt);
    return vec4(sin(a),0,cos(a),cut);
}

float soddyDistance(vec3 p, int steps, float cut, float tilt){
    return 0.42*soddySearch(p,steps,soddyPlane(cut,tilt)).x;
}

float soddyBound(vec3 p){
    return length(p)-1.0;
}

vec3 soddyBallData(vec3 q, int steps, float cut, float tilt){
    return soddySearch(q,steps,soddyPlane(cut,tilt));
}

// Keep the material between the open balls. A plane cuts it open,
// revealing the inside of each cavity. At finite depth this is a
// solid approximation of the residual set, including sphere boundaries.
float soddyLimitDistance(vec3 p, int steps, float cut){
    float slice = max(length(p)-1.0,p.z-cut);
    if(slice > 0.001) return slice;
    float gap = soddySearch(p,steps,vec4(0,0,0,1)).x;
    return max(slice,-gap);
}

float soddyLimitBound(vec3 p, float cut){
    return max(length(p)-1.0,p.z-cut);
}

vec3 soddyLimitCavityData(vec3 q, int steps){
    return soddySearch(q,steps,vec4(0,0,0,1));
}
