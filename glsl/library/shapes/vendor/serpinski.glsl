//----------------------------------------------------------------------------
// serpinski: Sierpiński tetrahedron with spherical leaves, from NVIDIA's
// sdf-explorer. Keep the original spelling for scene authors.
//----------------------------------------------------------------------------

/*
Copyright al13n 2014 @al13n
License Creative Commons Attribution-NonCommercial-ShareAlike 3.0 Unported License.
Link: https://www.shadertoy.com/view/Xd2XDW
*/

/******************************************************************************
 This work is a derivative of work by al13n used under CC BY-NC-SA 3.0.
 This work is licensed also under CC BY-NC-SA 3.0 by NVIDIA CORPORATION.
 ******************************************************************************/

float serpinskiDistance(vec3 p, float size){
    const vec3 corners[4] = vec3[4](
        vec3(-1, -1, -1), vec3(1, 1, -1), vec3(1, -1, 1), vec3(-1, 1, 1)
    );
    const int levels = 25;
    p = (p/size)*2.5;

    // Zoom in on the nearest of the four half-size copies at each level.
    for(int i = 0; i < levels; ++i){
        vec3 corner = corners[0];
        float nearest = distance(p, corner);
        for(int j = 1; j < 4; ++j){
            float d = distance(p, corners[j]);
            if(d < nearest){
                nearest = d;
                corner = corners[j];
            }
        }
        p = 2.0*(p - corner);
    }
    return (length(p) - 4.0)*exp2(-float(levels))*(size/2.5);
}

// The shifts sum to at most 2*sqrt(3)/2.5, plus the tiny leaf radius.
float serpinskiBound(vec3 p, float size){
    return length(p) - 1.4*size;
}
