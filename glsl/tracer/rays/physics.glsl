


//-------------------------------------------------
// REFLECTION, REFRACTION, FRESNEL
//-------------------------------------------------


//refract unit direction `incident` across unit `normal` with ratio
//eta = n_front / n_back. on total internal reflection, reflects instead.
vec3 refractDir(vec3 incident, vec3 normal, float eta){
    float cosX = -dot(normal, incident);
    float sinT2 = eta*eta*(1.0 - cosX*cosX);

    //total internal reflection: there is no refracted ray, so reflect
    if(sinT2 > 1.0){
        return reflect(incident, normal);
    }

    float cosT = sqrt(1.0 - sinT2);
    return eta*incident + (eta*cosX - cosT)*normal;
}


float FresnelReflectAmount(float n, vec3 incident, vec3 normal, float f0, float f90){
    //n = ratio of indices of refraction, current/entering

    // Schlick approximation
    float r0 = (n - 1.)/(n + 1.);
    r0 *= r0;
    float cosX = -dot(normal, incident);
    if(n > 1.){
        float sinT2 = n*n*(1.0 - cosX*cosX);
        // Total internal reflection
        if(sinT2 > 1.0){
            return f90;
        }
        cosX = sqrt(1.0 - sinT2);
    }
    float x = 1.0 - cosX;
    float ret = clamp(r0 + (1.0 - r0)*x*x*x*x*x, 0., 1.);

    // adjust reflect multiplier for object reflectivity
    return f0 + (f90 - f0)*ret;
}

