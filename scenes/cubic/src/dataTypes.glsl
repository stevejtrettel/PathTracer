// what the data in scene3d.glsl and scene2d.glsl is made of (those files declare these as their assumptions)
struct Line     { vec3 point; vec3 dir; };
struct Line2D   { vec2 point; vec2 dir; };
struct Conic2D  { float c0, c1, c2, c3, c4, c5; };
