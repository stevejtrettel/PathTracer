//-------------------------------------------------
// ROULETTE
// Dim paths are less likely to continue. A path that survives with
// probability p carries 1/p times the light, so the average stays the same.
//-------------------------------------------------

void roulette(inout Path path, float scale, float draw){
    //past maxBounces, scale lowers the chance of survival even for bright paths
    float p = scale * min(LInf_Norm(path.light), 1.);

    //draw is in [0, 1). At p = 0 even a draw of zero ends the path.
    if(draw >= p){
        path.keepGoing = false;
        return;
    }
    path.light /= p;
}

void roulette(inout Path path, float scale){ roulette(path, scale, randomFloat()); }
void roulette(inout Path path){ roulette(path, 1.); }
