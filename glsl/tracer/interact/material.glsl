// A material pairs a surface finish with the medium inside a solid.
// At a boundary, scatter uses the finish and the refractive indices
// on both sides. See docs/material-system.md.

struct Surface{
    vec3  diffuse;        // tint of diffuse and transmitted rays
                          // For glass colored by absorption, leave this white.
    vec3  specular;       // tint of reflections, usually white except for metals
    vec3  emit;           // surface emission
    float roughness;      // blur of reflected and refracted directions
    float gloss;          // minimum reflectance (0 = Fresnel alone)
    float transmit;       // fraction of the light not reflected that passes through
};

// A view-independent estimate of the surface tint. A mirror uses
// its reflection color, a matte surface its diffuse color.
vec3 surfaceAlbedo(Surface s){
    return clamp(mix(s.diffuse, s.specular, s.gloss), 0., 1.);
}

struct Medium{
    float ior;            // index of refraction
    vec3  absorb;         // absorption per unit length (Beer's law)
    vec3  emit;           // glow per unit length
    float meanFreePath;   // average flight length. Zero disables scattering.
    float scatter;        // how much each scatter turns the ray: 0 none, 1 any direction
};

struct Material{
    Surface surface;
    Medium  medium;
};

// Some drivers mishandle field assignments inside uninitialized nested
// structs. Use constructors to initialize the whole material.
Surface defaultSurface(){
    return Surface(
        vec3(1.),   // diffuse
        vec3(1.),   // specular
        vec3(0.),   // emit
        0.,         // roughness
        0.,         // gloss
        0.          // transmit
    );
}

Medium defaultMedium(){
    return Medium(
        1.,         // ior
        vec3(0.),   // absorb
        vec3(0.),   // emit
        0.,         // meanFreePath
        1.          // scatter
    );
}

Material defaultMaterial(){
    return Material(defaultSurface(), defaultMedium());
}

// Choose absorption so white light has this tint after traveling depth units.
vec3 absorbFor(vec3 tint, float depth){
    return -log(max(tint, vec3(0.0001)))/depth;
}
