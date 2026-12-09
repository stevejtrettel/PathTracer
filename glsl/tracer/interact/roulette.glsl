//-------------------------------------------------
// ROULETTE
// ending dim paths early, at random
//-------------------------------------------------


void roulette(inout Path path, float scale){

    // As the light left gets smaller, the ray is more likely to get terminated early.
    // Survivors have their value boosted to make up for fewer samples being in the average.

    // scale (0,1] lowers the chance of survival further (pathTrace uses it
    // past maxBounces). the chance is never more than 1.
    // rrWeight is the weight from aiming at a light, which is left out.
    float p = scale * min(LInf_Norm(path.light) / path.rrWeight, 1.);
    if (randomFloat() > p){
        path.keepGoing = false;
    }
    // Add the energy we 'lose' by randomly terminating paths
    if(p>0.001){
        path.light *= 1. / p;
    }
}

void roulette(inout Path path){ roulette(path, 1.); }
