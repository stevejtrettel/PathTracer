// The two outer corners of {5,4,5} have polar planes in H³.
// Build a city on each, with positive height towards its ideal disk.
const vec3 twinSymbol = vec3(5,4,5);

float cityHeight(vec4 x, vec3 pole){
    return asinh((dot(x.xyz,pole) - x.w)/sqrt(dot(pole,pole)-1.0));
}

// Distance to the intersection of two mirrors at angle alpha.
// Resolve their normal coordinates along perpendicular axes.
float cityAxis(float a, float b, float alpha){
    return asinh(length(vec2(a,(b + a*cos(alpha))/sin(alpha))));
}

// An arcade along every polygon edge, with an opening at its midpoint.
float rampart(float edge, float midpoint, float height, float rise, bool towers){
    float wall = max(edge - 0.045, abs(height) - rise);
    // Keep a continuous strip of stone along both rims of the opening.
    if(!towers){
        float window = length(vec2(midpoint,height)) - min(0.22,0.72*rise);
        return max(wall,-0.7*window);
    }
    float arch = length(vec2(midpoint,max(0.0,height))) - 0.26;
    return max(wall,-0.7*arch);
}

vec4 cityParts(vec3 p, float squares, float pentagons, float wire, bool towers, float bend){
    vec3 u = coxeterBend(p,vec2(0,bend));
    vec4 x = coxeterChamber(u,twinSymbol,1,vec3(0));
    HoneyMirrors m = honeyMirrors(twinSymbol);
    float v = cityHeight(x,coxeterSeed(m,vec3(1,0,0)));
    float c = cityHeight(x,coxeterSeed(m,vec3(0,1,1)));

    // Mirror products in diagram order. The pentagons use B,C,D.
    // The squares use A,B,C. Both follow the dual tiling.
    float A = -x.x;
    float B = m.slant.w*x.w - dot(m.slant.xyz,x.xyz);
    float C = -dot(x.yz,m.side);
    float D = -x.y;
    float axis = cityAxis(B,C,PI/4.0);
    float corner = cityAxis(A,B,PI/5.0);

    float slate = rampart(asinh(B),asinh(length(vec2(B,D))),v,pentagons,towers);
    float ivory = rampart(asinh(A),asinh(length(vec2(A,C))),c,squares,towers);
    float gold = max(asinh(B)-0.066, abs(v+pentagons)-0.036);
    float copper = max(asinh(A)-0.066, abs(c+squares)-0.036);

    // The B,C axis joins a pentagon corner to the centre of a square.
    if(towers){
        slate = min(slate,max(axis-0.104,abs(v)-pentagons-0.18));
        ivory = min(ivory,max(corner-0.104,abs(c)-squares-0.18));
        copper = min(copper,max(axis-0.13,abs(c)-0.11));
        if(wire > 0.0) gold = min(gold,max(axis-wire,max(v,c)));
    }
    else if(wire > 0.0){
        // Stop at the two rims. On the square, B runs diagonally
        // from the centre to a corner. Reflection supplies the other three.
        float landing = c + squares;
        float spoke = 0.7*length(vec2(asinh(B),landing)) - wire;
        float boss = 0.7*length(vec2(axis,landing)) - 1.8*wire;
        copper = min(copper,min(spoke,boss));
        gold = min(gold,max(axis-wire,max(v+pentagons,landing)));
    }
    return vec4(slate,ivory,gold,copper);
}

float citiesDistance(vec3 p, float squares, float pentagons, float wire, bool towers, float bend, float cut){
    if(p.z < 0.5*cut) return cut-p.z;
    vec4 d = cityParts(p,squares,pentagons,wire,towers,bend);
    return max(cut-p.z,honeyStep(p,1,min(min(d.x,d.y),min(d.z,d.w))));
}

int citiesPartData(vec3 q, float squares, float pentagons, float wire, bool towers, float bend){
    vec4 d = cityParts(q,squares,pentagons,wire,towers,bend);
    float nearest = min(min(d.x,d.y),min(d.z,d.w));
    if(nearest == d.z) return 2;
    if(nearest == d.w) return 3;
    return nearest == d.x ? 0 : 1;
}

vec3 cityFloor(vec2 p, float bend){
    bool pentagons;
    vec2 u = coxeterBend(vec3(p,0),vec2(0,bend)).xy;
    vec4 tile = coxeterDisk(u,twinSymbol,pentagons);
    if(tile.x < 0.0) return vec3(0.04);
    vec3 base = pentagons ? vec3(0.018,0.075,0.13) : vec3(0.69,0.54,0.34);
    vec3 trim = pentagons ? vec3(0.94,0.58,0.12) : vec3(0.58,0.13,0.048);
    return mix(trim,base,smoothstep(0.012,0.022,tile.y));
}
