//----------------------------------------------------------------------------
// gem: a cut stone, with girdle radius `size`.
//
// Eight crown facets rise to an octagonal table. Eight pavilion facets fall
// to the point, turned half a sector so the two rings alternate. An octagonal
// band runs round the girdle. It is an intersection of planes: folding the
// angle into one wedge makes r*cos(folded angle) cover every rotated copy of
// a facet, so the max over the planes is an exact convex distance.
//
// At unit size: girdle radius 1, table at y = 0.38, point at (0, -0.85).
//----------------------------------------------------------------------------


//fold the angle into the wedge of width `sector` about `phase`, and return r*cos of it
float gem_support(float r, float ang, float sector, float phase){
    float a = mod(ang + phase + 0.5*sector, sector) - 0.5*sector;
    return r*cos(a);
}


// p is in the gem's own coordinates, with the origin at the centre of the girdle
float gemDistance(vec3 p, float size){
    p /= size;
    float r   = length(p.xz);
    float ang = atan(p.z, p.x);
    const float sector = 2.*PI/8.;

    float rc = gem_support(r, ang, sector, 0.);            //the wedge for the crown and girdle
    float rp = gem_support(r, ang, sector, 0.5*sector);    //the wedge for the pavilion, half a sector round

    float table    = p.y - 0.38;
    float girdle   = rc - 1.;
    float crown    = dot(vec2(rc, p.y), vec2(0.5547, 0.8321)) - 0.6213;
    float pavilion = dot(vec2(rp, p.y), vec2(0.6247, -0.7809)) - 0.6637;

    return size * max( max(table, girdle), max(crown, pavilion) );
}


// bounding sphere: the corners of the girdle reach r = 1.082, and the rest is inside
float gemBound(vec3 p, float size){
    return length(p) - 1.15*size;
}
