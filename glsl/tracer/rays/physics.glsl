//-------------------------------------------------
// REFLECTION AND REFRACTION
//-------------------------------------------------

//Schlick's approximation uses the angle on the lower-index side.
//Gloss raises the minimum reflectivity and keeps the bright grazing rim.
float reflectChance(float ratio, float cosine, float gloss){
    if(ratio == 1. && gloss == 0.) return 0.;

    float r0 = sq((ratio - 1.) / (ratio + 1.));
    float fresnel = r0 + (1. - r0)*pow(1. - cosine, 5.);
    return gloss + (1. - gloss)*fresnel;
}


//Blend directions with a linear weight, then return to the unit sphere.
vec3 blurDirection(vec3 dir, vec3 randomDir, float amount){
    vec3 blended = mix(dir, randomDir, amount);
    if(blended == vec3(0.)) return dir;  //opposite directions at half strength
    return normalize(blended);
}
