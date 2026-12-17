// The enclosing circle and the sapphire have bends -3 and 4.
// In the normalized disk, chain member n has bend b = 12 + n²,
// center (1 - 21/b, 6n/b) and radius 3/b.
void pappusDistance(vec3 p, mat4 seed, int steps, float bendScale, bool infill, bool macro,
                    out float sapphire, out float gold, out float ivory, out float jade){
    DescartesWalk walk = descartesStart(p, seed, steps, bendScale);
    PackingCircle circle;
    descartesNext(walk, circle); // The sapphire is the first inner circle.
    sapphire = circle.gap;
    float wire = macro ? 0.004 : 0.013;
    gold = length(vec2(length(p.xy) - 1.0 - wire, p.z)) - wire;
    jade = 10.0;
    ivory = 10.0;
    while(descartesNext(walk, circle)){
        // b(1 - x) is 21 on the chain and integral throughout this packing.
        // The first two families of infill have values 75 and 93.
        float band = circle.curvature*(1.0 - circle.center.x);
        if(abs(band - 21.0) < 0.25) gold = min(gold, circle.gap);
        else if(infill){
            if(!macro || band < 100.0) ivory = min(ivory, circle.gap);
            else if(band < 390.0 || band > 1550.0) jade = min(jade, circle.gap);
            else gold = min(gold, circle.gap);
        }
    }
    gold *= 0.52;
    jade *= 0.52;
    ivory *= 0.52;
}
