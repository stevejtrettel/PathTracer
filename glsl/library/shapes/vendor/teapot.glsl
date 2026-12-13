//----------------------------------------------------------------------------
// teapot: body, handle, bent spout and lid from NVIDIA's
// sdf-explorer. The body stands on the y axis, with the spout along +z.
//----------------------------------------------------------------------------

/*
Copyright 2020 @klk
License Creative Commons Attribution-NonCommercial-ShareAlike 3.0 Unported License.
Link: https://www.shadertoy.com/view/3lG3Dc
*/

/******************************************************************************
 This work is a derivative of work by klk used under CC BY-NC-SA 3.0.
 This work is licensed also under CC BY-NC-SA 3.0 by NVIDIA CORPORATION.
 ******************************************************************************/

float teapot_lid(float x, float y, float z){
    float dome = length(vec3(x, y - 0.55, z));
    float d = dome - 1.4;
    d = smin(d, torusDistance(vec3(y - 2.0, z, x), 0.2, 0.08));
    d = smax(d, 1.3 - dome);
    d = smax(d, length(vec3(x, y - 2.5, z)) - 1.3);
    d = smax(d, 0.05 - length(vec2(x - 0.25, z - 0.35)), 0.05);
    return smin(d, torusDistance(vec3(x, z, (y - 1.45)*0.75), 0.72, 0.065), 0.2);
}

float teapot_spout(float x, float y, float z){
    z -= 0.15*sin((y + 0.8)*3.6);
    float d = abs(length(vec2(x, z)) - 0.3 + 0.18*sin(y*1.6 + 0.5)) - 0.05;
    d = smax(d, -y - 1.0);
    return smax(d, y - 0.85, 0.075);
}

float teapotDistance(vec3 p, float size){
    const float scale = 0.3;
    p = (p/size)*(1.0/scale);
    float x = p.x;
    float y = p.y;
    float z = p.z;
    float r = length(p.xz);

    float d = r - 1.2 - 0.4*sin(y*1.5 + 2.0);
    d = smax(d, abs(y) - 1.0, 0.3);

    // Shear the handle and tilt the spout up by 45 degrees.
    vec3 handle = vec3(y*1.2 + 0.2 + z*0.3, z + 1.25 + y*0.2, x*0.75);
    d = smin(d, torusDistance(handle, 0.8, 0.1), 0.25);
    d = smin(d, length(vec3(x, y - 1.1, z + 1.8)) - 0.05, 0.32);
    d = smin(d, teapot_spout(x, (y + z)*sqrt(0.5) - 1.6, (z - y)*sqrt(0.5) - 1.1), 0.2);

    // Hollow the body, open the spout, then add the rim, foot and lid.
    d = smax(d, smin(sin(y*1.4 + 2.0)*0.5 + 0.95 - r, y + 0.8, 0.2));
    d = smax(d, 0.12 - length(vec3(x, y + 0.15, z - 1.5)));
    d = smin(d, torusDistance(vec3(x, z, y - 0.95), 0.9, 0.075));
    d = smin(d, torusDistance(vec3(x, z, y + 1.05), 1.15, 0.05), 0.15);
    return min(d, teapot_lid(x, y + 0.5, z))*scale*0.8*size;
}

float teapotBound(vec3 p, float size){
    return length(p) - 2.2*size;
}
