//-------------------------------------------------
// Cubics.
//
// A formula of (x, y, z) is affine. A homogeneous formula of (x, y, z, w) is
// projective, and can be drawn as the stereographic double cover or as the
// w = 1 patch. Parameters after those are for a scene's knobs; //@default
// gives the value used when a scene leaves one out. (See README.md here.)
//-------------------------------------------------

//the Clebsch diagonal cubic: all 27 lines are real
float clebschCubic(float x, float y, float z){
    float x2 = x*x;
    float y2 = y*y;
    float z2 = z*z;
    return 81.0*(x2*x + y2*y + z2*z)
         - 189.0*(x2*y + x2*z + y2*x + y2*z + z2*x + z2*y)
         + 54.0*x*y*z + 126.0*(x*y + x*z + y*z)
         - 9.0*(x + y + z) + 1.0;
}

//Cayley's nodal cubic: (x² + y² + z²)·w + 2xyz − w³
//https://en.wikipedia.org/wiki/Cayley%27s_nodal_cubic_surface
float cayleyNodalCubic(float x, float y, float z, float w){
    return (x*x + y*y + z*z)*w + 2.0*x*y*z - w*w*w;
}
