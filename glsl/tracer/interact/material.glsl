// MATERIALS  (docs/material-system.md)
//
// a Material is a SURFACE plus the MEDIUM inside it:
//   Surface — what happens where a ray hits: colors, roughness, how much
//             reflects or passes through. scatter() reads only this.
//   Medium  — what happens along a ray inside: the index of refraction,
//             absorption, glow, and scattering.

struct Surface{
    vec3  diffuse;        // tint of diffuse bounces, and of transmitted rays on sheets
                          // (leave white for solids, whose absorb gives the color)
    vec3  specular;       // tint of reflections: a metal's color, white otherwise
    vec3  emit;           // surface emission
    float roughness;      // blur of the reflected / refracted direction: 0 mirror, 1 matte
    float gloss;          // a floor on how much reflects (0 = fresnel alone)
    float transmit;       // fraction of the light not reflected that passes through
};

// A view-independent estimate of the surface tint. A mirror uses
// its reflection color, a matte surface its diffuse color.
vec3 surfaceAlbedo(Surface s){
    return clamp(mix(s.diffuse, s.specular, s.gloss), 0., 1.);
}

struct Medium{
    float ior;            // index of refraction
    vec3  absorb;         // absorption per unit length (beer's law)
    vec3  emit;           // glow per unit length
    float meanFreePath;   // average flight length. Zero disables scattering.
    float scatter;        // how much each scatter turns the ray: 0 none, 1 any direction
};

struct Material{
    Surface surface;
    Medium  medium;
};

// the defaults, in the order of the fields above.
// (built with constructors: writing to the fields of a struct inside an
// uninitialized struct goes wrong on some graphics drivers)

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

// what every scene material starts from, before setting its own fields
Material defaultMaterial(){
    return Material(defaultSurface(), defaultMedium());
}

// HELPERS

// the absorption that shows `tint` after traveling `depth` through the medium:
// absorbFor(vec3(0.2,0.7,0.8), 0.5) = "this color at half a unit"
vec3 absorbFor(vec3 tint, float depth){
    return -log(max(tint, vec3(0.0001)))/depth;
}
