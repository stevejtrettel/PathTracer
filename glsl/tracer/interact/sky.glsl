//-------------------------------------------------
// THE SKY — equirectangular image, solid color, or vertical gradient
//-------------------------------------------------
// both .hdr float textures and 8-bit images (uploaded as SRGB8_ALPHA8 in
// js/sky.js) return linear RGB directly from textureLod; skyColor1/2 are
// converted to linear once when the shader is built.


vec3 skyTex(vec3 v){

    //the Sky Rotation knob: turn the image about the vertical
    float a = radians(skyRotation), c = cos(a), s = sin(a);
    v = vec3(c*v.x + s*v.z, v.y, -s*v.x + c*v.z);

    float x = (atan(-v.z, v.x) + PI) / (2.*PI);
    float y = 1. - acos(clamp(v.y, -1., 1.)) / PI;

    return textureLod(sky, vec2(x, y), 0.).rgb;
}


vec3 getSky(vec3 dir){
    //the Sky Intensity knob scales every kind of sky
    if(skyMode == 1){
        return skyIntensity * skyColor1;
    }
    if(skyMode == 2){
        float t = 0.5*(dir.y + 1.0);            //-1 (down) .. +1 (up)
        return skyIntensity * mix(skyColor2, skyColor1, t);
    }
    return skyIntensity * skyTex(dir);           //image
}
