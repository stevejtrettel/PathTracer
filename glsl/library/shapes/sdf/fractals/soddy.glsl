// Four equal spheres at the vertices of a regular tetrahedron.
// Their centers are sqrt(3/2) radii from the origin, so each signed
// coordinate is 1/sqrt(2) in units of the radius.
vec4 soddySeed(vec3 vertex){
    return vec4(vertex*sqrt(0.5), 1.0 + sqrt(1.5));
}

struct SoddyBall {
    float gap;
    float radius;
    int slot;
};

// Only balls whose centers lie below the plane enter the distance.
void soddyCandidate(vec3 p, vec4 plane, vec4 b, int slot, inout SoddyBall best){
    // Keep centers on the cutting plane despite rounding in the replacements.
    if(b.w <= 0.0 || dot(plane.xyz,b.xyz) > (plane.w + 1e-6)*b.w) return;
    float gap = (length(b.w*p-b.xyz)-1.0)/b.w;
    if(gap < best.gap) best = SoddyBall(gap, 1.0/b.w, slot);
}

SoddyBall soddy_search(vec3 p, int steps, vec4 plane){
    vec4 balls[5];
    balls[0] = vec4(0,0,0,-1);
    balls[1] = soddySeed(vec3( 1, 1, 1));
    balls[2] = soddySeed(vec3(-1,-1, 1));
    balls[3] = soddySeed(vec3(-1, 1,-1));
    balls[4] = soddySeed(vec3( 1,-1,-1));
    SoddyBall best = SoddyBall(10.0, 1.0, 0);
    for(int i=1; i<5; i++) soddyCandidate(p,plane,balls[i],i,best);
    int previousSlot = -1;
    vec4 previousBall = vec4(0);
    for(int i=0; i<steps && best.gap >= 0.; i++){
        vec4 next;
        int slot = descartesStep(balls, 5, p, next);
        if(slot < 0) break;
        vec4 replaced = balls[slot];
        balls[slot] = next;
        soddyCandidate(p, plane, next, slot, best);
        // Near a tangency the two largest powers can trade places.
        // Swapping the last two replacements changes the final ball
        // by exactly the difference of the two original balls.
        if(previousSlot >= 0 && previousSlot != slot){
            vec4 alternate = next + previousBall - replaced;
            soddyCandidate(p, plane, alternate, previousSlot, best);
        }
        previousSlot = slot;
        previousBall = replaced;
    }
    return best;
}

// Tilt the cutting plane about y. The unit normal keeps cut in scene units.
vec4 soddyPlane(float cut, float tilt){
    float a = radians(tilt);
    return vec4(sin(a),0,cos(a),cut);
}

float soddyDistance(vec3 p, int steps, float cut, float tilt){
    // A low cut can hide every ball along this search path. Limit the
    // step so the next query can find balls in neighboring gaps.
    float gap = soddy_search(p,steps,soddyPlane(cut,tilt)).gap;
    return min(0.05, 0.42*gap);
}

float soddyBound(vec3 p){
    return length(p)-1.0;
}

SoddyBall soddyBallData(vec3 q, int steps, float cut, float tilt){
    return soddy_search(q,steps,soddyPlane(cut,tilt));
}

// The complement keeps the solid between the open balls. Cut the
// enclosure itself, so cavities can open onto the flat section.
float soddyLimitBound(vec3 p, float cut){
    return max(soddyBound(p), p.z-cut);
}

SoddyBall soddyLimitCavityData(vec3 q, int steps){
    return soddy_search(q, steps, vec4(0,0,0,1));
}

float soddyLimitDistance(vec3 p, int steps, float cut){
    float slice = soddyLimitBound(p, cut);
    if(slice > 0.001) return slice;
    return max(slice, -soddyLimitCavityData(p, steps).gap);
}
