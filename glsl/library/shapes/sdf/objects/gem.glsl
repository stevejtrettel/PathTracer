// Octagonal gem. The crown and girdle share eight directions.
// The pavilion facets below them turn by half a sector.
float gemDistance(vec3 p, float size){
    // Fold the horizontal plane into the sector from 0 to 45 degrees.
    vec2 q = abs(p.xz);
    float x = max(q.x, q.y);
    float z = min(q.x, q.y);

    // The nearest facet normal points along 0 or 45 degrees above
    // the girdle, and along 22.5 degrees below it.
    float upper = max(x, (x + z)/sqrt(2.0));
    float lower = x*cos(PI/8.0) + z*sin(PI/8.0);

    float table = p.y - 0.38*size;
    float girdle = upper - size;
    float crown = 0.5547*upper + 0.8321*p.y - 0.6213*size;
    float pavilion = 0.6247*lower - 0.7809*p.y - 0.6637*size;
    return max(max(table, girdle), max(crown, pavilion));
}

// The girdle has inradius size and circumradius size/cos(PI/8).
float gemBound(vec3 p, float size){
    return length(p) - 1.15*size;
}
