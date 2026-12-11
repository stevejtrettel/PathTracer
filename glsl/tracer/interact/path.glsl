//------------------------------------------------
//The LOCAL DATA Struct
// what the path just hit.
//
// a surface is the boundary between two media, so a hit is three things:
// the Surface there, and the Medium on each side. the two media can belong
// to different objects (glass against liquid).
//
// filled in by setData_Scene (trace/hit.glsl).
//-------------------------------------------------

//no object: open air
const int ID_NONE = -1;


struct LocalData{

    int     hit;      //the object whose surface we are on

    //the two sides, each with the object it is the inside of (ID_NONE = air)
    int     frontID;
    Medium  front;    //the side the ray is on: reflections stay in it
    int     backID;
    Medium  back;     //the far side: transmissions enter it

    Surface surf;     //the surface, from the object we are on

    vec3    normal;   //unit normal facing the incoming ray

    bool    isSky;    //the ray left the scene
    bool    render;   //false: no object claimed this point, pass straight through
};


void initializeData(inout LocalData dat){
    dat.hit     = ID_NONE;
    dat.frontID = ID_NONE;
    dat.backID  = ID_NONE;
    dat.surf    = defaultSurface();
    dat.front   = defaultMedium();
    dat.back    = defaultMedium();
    dat.isSky   = false;
    dat.render  = true;
}


//the ratio of the two indices of refraction, front over back
//(shifted by the wavelength when dispersion is on)
float iorRatio(LocalData dat){
    return iorAt(dat.front.ior)/iorAt(dat.back.ior);
}


//-------------------------------------------------
//The Path Struct
// the full state of one light path as it bounces through the scene:
// pixel accumulates the color collected so far (from emitters and the sky);
// light is how much any light found from here on contributes,
// attenuated at each surface and through each medium.
//
// Path is what carries over between hits; LocalData is the latest hit only.
//-------------------------------------------------


struct Path{

    Ray ray;
    vec3 pixel;//color collected so far along the path
    vec3 light;//attenuation applied to any light found from here on

    int type;//type of ray chosen at the last scatter: 1=Diffuse, 2=Specular, 3=Transmit

    Medium medium;//the medium the ray is traveling through
    int region;   //the object that medium is the inside of (ID_NONE = open air)

    float distance; //distance traveled on a bounce
    LocalData dat;

    bool keepGoing;
    bool subSurface;//the ray just entered an interior that scatters: run the walk

};


//starts in open air; newFrame() then sets the medium the camera is really in
Path initializePath(Ray ray){
    Path path;

    path.ray=ray;//set the initial direction
    path.pixel=vec3(0.);//set the pixel black
    path.light=vec3(1.);
    path.distance=0.;
    path.keepGoing=true;
    path.subSurface=false;

    path.type=1;

    initializeData(path.dat);

    path.medium=defaultMedium();
    path.region=ID_NONE;
    return path;

}
