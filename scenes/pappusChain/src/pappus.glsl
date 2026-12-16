// The enclosing circle and the sapphire have bends -3 and 4.
// In the normalized disk, chain member n has bend b = 12 + n²,
// centre (1 - 21/b, 6n/b) and radius 3/b.
bool inPappusChain(PackingCircle c){
    // b(1-x) = 21 precisely on the chain. In this integral packing
    // the other bend-centre products are separated by at least one.
    return abs(c.curvature*(1.0-c.centre.x)-21.0)<0.25;
}

void pappusDistance(vec3 p, mat4 seed, int steps, float bendScale, bool infill, bool macro,
                    out float sapphire, out float gold, out float ivory, out float jade){
    vec4 balls[5];
    int first = descartesStart(seed,balls);
    sapphire = length(p-vec3(0.25,0,0))-0.75;
    float wire = macro ? 0.004 : 0.013;
    gold = length(vec2(length(p.xy)-1.0-wire,p.z))-wire;
    jade = 10.0;
    ivory = 10.0;
    for(int i=first+1; i<4+steps; i++){
        PackingCircle c;
        if(!descartesNext(balls,i,p,seed,bendScale,c)) break;
        if(inPappusChain(c)) gold = min(gold,c.gap);
        else if(infill){
            // b(1-x) stays constant along each repeated family. The
            // first spheres inside the two types of gap give 75 and 93.
            float band = c.curvature*(1.0-c.centre.x);
            if(!macro || band < 100.0) ivory = min(ivory,c.gap);
            else if(band < 390.0 || band > 1550.0) jade = min(jade,c.gap);
            else gold = min(gold,c.gap);
        }
    }
    gold *= 0.52;
    jade *= 0.52;
    ivory *= 0.52;
}
