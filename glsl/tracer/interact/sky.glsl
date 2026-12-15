// A solid sky has the same linear RGB at both ends.
vec3 getSky(vec3 dir){
    return skyIntensity * mix(skyBottom, skyTop, 0.5*(dir.y + 1.0));
}
