//-------------------------------------------------
//Image Processing for Textures
//-------------------------------------------------



vec3 LessThan(vec3 f, float value)
{
    return vec3(
    (f.x < value) ? 1.0f : 0.0f,
    (f.y < value) ? 1.0f : 0.0f,
    (f.z < value) ? 1.0f : 0.0f);
}


vec3 SRGBToLinear(vec3 rgb)
{
    rgb = clamp(rgb, 0.0f, 1.0f);

    return mix(
    pow(((rgb + 0.055f) / 1.055f), vec3(2.4f)),
    rgb / 12.92f,
    LessThan(rgb, 0.04045f)
    );
}





//-------------------------------------------------
//Getting an equirectangular image as the sky
//-------------------------------------------------


//plain spherical coordinates
vec2 toSphCoords(vec3 v){
    float theta=atan(-v.z,v.x);
    float phi=acos(v.y);
    return vec2(theta,phi);
}



vec3 toSphCoordsNoSeam(vec3 v){
    float theta=atan(-v.z,v.x);
    float theta2=atan(v.y,abs(v.x));
    float phi=acos(v.y);
    return vec3(theta,phi,theta2);
}



vec3 skyTex(vec3 v){

    //the Sky Rotation knob: turn the image about the vertical
    float a = radians(skyRotation), c = cos(a), s = sin(a);
    v = vec3(c*v.x + s*v.z, v.y, -s*v.x + c*v.z);

    float x=(atan(-v.z,v.x)+PI)/(2.*PI);
    float y=1.-acos(clamp(v.y,-1.,1.))/PI;

    //look the image up at full resolution
    vec3 texel = textureLod(sky,vec2(x,y),0.).rgb;
    //an .hdr is stored linear; a .jpg is sRGB
    return skyLinear ? texel : SRGBToLinear(texel);

}



//-------------------------------------------------
//The sky a ray sees: image, solid color, or vertical gradient
//-------------------------------------------------

vec3 getSky(vec3 dir){
    //the Sky Intensity knob scales every kind of sky
    if(skyMode == 1){
        return skyIntensity * SRGBToLinear(skyColor1);
    }
    if(skyMode == 2){
        float t = 0.5*(dir.y + 1.0);            //-1 (down) .. +1 (up)
        return skyIntensity * SRGBToLinear(mix(skyColor2, skyColor1, t));
    }
    return skyIntensity * skyTex(dir);           //image
}



