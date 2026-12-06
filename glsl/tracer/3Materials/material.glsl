//-------------------------------------------------
// MATERIALS  (docs/material-system.md)
//
// A Material is a SURFACE response plus an interior MEDIUM:
//   Surface — everything angular, consumed at an interface (tints, roughness,
//             the lobe knobs). The scatter event tree reads only this.
//   Medium  — everything with units of 1/length plus the refractive index,
//             consumed along segments between interfaces (Beer absorption,
//             volume emission, the scattering walk).
// Fresnel at any interface comes from the RATIO of the two adjacent media —
// see iorRatio (path.glsl). Diffuse reflection is the shortcut for "interior too
// dense to walk"; glass is the ballistic (mfp = maxDist) limit of the walk.
//-------------------------------------------------


struct Surface{
    vec3  diffuse;        //tint of the diffuse lobe
    vec3  specular;       //specular tint: F0 for conductors, white for dielectrics
    vec3  emit;           //surface emission
    vec3  transmitTint;   //tint on crossing — white for volumes (Beer owns color);
                          //set it on THIN surfaces (lampshades, leaves)
    float roughness;      //blur of the reflected / transmitted direction toward diffuse
    float gloss;          //artistic Fresnel floor (0 = fully physical)
    float transmit;       //fraction of non-reflected light that crosses
};

struct Medium{
    float ior;            //refractive index (dispersed via iorAt)
    vec3  absorb;         //Beer extinction, 1/length
    vec3  emit;           //volume emission, 1/length
    float mfp;            //scatter mean free path (maxDist = ballistic: no walk)
    float blur;           //phase width: 0 = forward, 1 = isotropic
    float scatterAtSurface;  //one extra scatter as light enters: a thin scattering
                          //SKIN over the interior, 0..1 (0 = none). See mediumWalk.glsl
};

struct Material{
    Surface surf;
    Medium  interior;
};


//defaults built as CONSTRUCTOR LITERALS, never by writing fields through an
//inout nested-struct member — that pattern (initSurface(mat.surf) on an
//uninitialized local) miscompiles on some drivers, leaving garbage fields.
//Field order matches the struct declarations above exactly.

Surface defaultSurface(){
    return Surface(
        vec3(1.),   //diffuse
        vec3(1.),   //specular
        vec3(0.),   //emit
        vec3(1.),   //transmitTint
        0.,         //roughness
        0.,         //gloss
        0.          //transmit
    );
}

Medium defaultMedium(){
    return Medium(
        1.,         //ior
        vec3(0.),   //absorb
        vec3(0.),   //emit
        maxDist,    //mfp
        1.,         //blur
        0.          //scatterAtSurface
    );
}


//the neutral material every generated material function starts from: scene
//materials are emitted as defaultMaterial() + field assignments (the JS
//value-bundle system, docs/generator.md §5)
Material defaultMaterial(){
    return Material(defaultSurface(), defaultMedium());
}


//-------------------------------------------------
// HELPERS
//-------------------------------------------------

//the extinction coefficient that shows `tint` after traveling `depth` through
//the medium: absorbFor(vec3(0.2,0.7,0.8), 0.5) = "this color at half a unit".
//Replaces hand-scaled magic constants like 30.*tealScatter.
vec3 absorbFor(vec3 tint, float depth){
    return -log(max(tint, vec3(0.0001)))/depth;
}
