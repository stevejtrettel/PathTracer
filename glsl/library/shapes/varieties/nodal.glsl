// Highly nodal projective surfaces. See algVariety-reference.md for sources.

//-------------------------------------------------
// The record quintics, with 31 nodes: Togliatti's surface in closed form,
// and the Dervish form, which shows the five pentagonal planes as a product.
// From the published forms (algVariety-reference.md).
//-------------------------------------------------

float togliatti(float x, float y, float z, float w){
    float x2 = x*x;
    float y2 = y*y;
    float z2 = z*z;
    float w2 = w*w;
    float q5 = sqrt(5.0 - sqrt(5.0));
    float P = x2*(x2 - 4.0*x*w - 10.0*y2 - 4.0*w2) + x*w*(16.0*w2 - 20.0*y2)
            + 5.0*y2*y2 + w2*(16.0*w2 - 20.0*y2);
    float Q = 4.0*(x2 + y2 - z2) + (1.0 + 3.0*sqrt(5.0))*w2;
    Q = (2.0*z - q5*w)*Q*Q;
    return 64.0*(x - w)*P - 5.0*q5*Q;
}

//the five planes at the fifth roots of unity, product form
float dervish(float x, float y, float z, float w){
    float ro = 0.25*(1.0 + 3.0*sqrt(5.0));
    float a  = -8.0/5.0*(1.0 + 1.0/sqrt(5.0))*sqrt(5.0 - sqrt(5.0));
    float c  = 0.5*sqrt(5.0 - sqrt(5.0));
    float h1 = x + z;
    float h2 = cos(1.2566371)*x - sin(1.2566371)*y + z;
    float h3 = cos(2.5132741)*x - sin(2.5132741)*y + z;
    float h4 = cos(3.7699112)*x - sin(3.7699112)*y + z;
    float h5 = cos(5.0265482)*x - sin(5.0265482)*y + z;
    float P = h1*h2*h3*h4*h5;
    float Q = x*x + y*y + ro*z*z - w*w;
    Q = (w + c*z)*Q*Q;
    return a*P + Q;
}

//-------------------------------------------------
// Barth's sextic: 65 nodes, with icosahedral symmetry. tau is 1 + 2φ =
// 2 + √5 by default. From the published form (algVariety-reference.md).
//-------------------------------------------------

//@default barthSextic.tau 4.236068
float barthSextic(float x, float y, float z, float w, float tau){
    float phi  = 0.5*(1.0 + sqrt(5.0));
    float phi2 = phi*phi;
    float x2 = x*x;
    float y2 = y*y;
    float z2 = z*z;
    float w2 = w*w;
    float p1 = 4.0*(phi2*x2 - y2)*(phi2*y2 - z2)*(phi2*z2 - x2);
    float r2 = x2 + y2 + z2 - w2;
    return tau*r2*r2*w2 - p1;
}

//the sextic under p -> 2p/(1 - p^2). This is the same as the stereographic
//double cover, but keeps the icosahedral symmetry: the plane at infinity goes
//to the unit sphere, with one copy inside and one outside.
//@default barth6T.tau 4.236068
float barth6T(float x, float y, float z, float tau){
    float phi  = 0.5*(1.0 + sqrt(5.0));
    float phi2 = phi*phi;
    float x2 = x*x;
    float y2 = y*y;
    float z2 = z*z;
    float r2 = x2 + y2 + z2;
    float m2 = 1.0 - r2;
    m2 = m2*m2;
    float n2 = r2 - 0.25*m2;
    n2 = n2*n2;
    return -(16.0*(phi2*x2 - y2)*(phi2*y2 - z2)*(phi2*z2 - x2) - tau*m2*n2);
}

//-------------------------------------------------
// Barth's decic: 345 nodes. From the published form
// (algVariety-reference.md).
//-------------------------------------------------

float barthDecic(float x, float y, float z, float w){
    float phi  = 0.5*(1.0 + sqrt(5.0));
    float phi4 = phi*phi*phi*phi;
    float x2 = x*x;
    float y2 = y*y;
    float z2 = z*z;
    float w2 = w*w;
    float r2 = x2 + y2 + z2;
    float r4 = x2*x2 + y2*y2 + z2*z2;
    float cross = x2*y2 + x2*z2 + y2*z2;
    float p1 = 8.0*(x2 - phi4*y2)*(y2 - phi4*z2)*(z2 - phi4*x2)*(r4 - 2.0*cross);
    float t6 = r2 - w2;
    float t7 = r2 - (2.0 - phi)*w2;
    return p1 + (3.0 + 5.0*phi)*t6*t6*t7*t7*w2;
}

//-------------------------------------------------
// Labs' septic: 99 nodes, the record for degree 7. Its constants come from
// a, the real root of 7a³ + 7a + 1 = 0. From the published form
// (algVariety-reference.md).
//-------------------------------------------------

float Labs7(float x, float y, float z, float w){
    //a = -0.140106854987125, the real root of 7a^3 + 7a + 1 = 0
    float a1 = -0.0785282014969835;      //(-12/7 a - 384/49) a - 8/7
    float a2 = -4.1583605922880200;      //(-32/7 a + 24/49) a - 4
    float a3 = -4.1471434889655100;      //(-4 a + 24/49) a - 4
    float a4 = -1.1881659380714800;      //(-8/7 a + 8/49) a - 8/7
    float a5 = 51.9426145948147000;      //(49 a - 7) a + 50
    float x2 = x*x;
    float y2 = y*y;
    float z2 = z*z;
    float w2 = w*w;
    float r2 = x2 + y2;
    float U = (z + w)*r2 + (a1*z + a2*w)*z2 + (a3*z + a4*w)*w2;
    U = (z + a5*w)*U*U;
    float P = x*((x2 - 21.0*y2)*x2*x2 + (35.0*x2 - 7.0*y2)*y2*y2);
    P = P + z*(7.0*((r2 - 8.0*z2)*r2 + 16.0*z2*z2)*r2 - 64.0*z2*z2*z2);
    return U - P;
}

//-------------------------------------------------
// Endrass' octics: 168 nodes. The two conjugate surfaces, for the roots
// +√2 and -√2. From the published forms (algVariety-reference.md).
//-------------------------------------------------

float endrassOctic(float x, float y, float z, float w){
    float s2 = sqrt(2.0);
    float x2 = x*x;
    float y2 = y*y;
    float z2 = z*z;
    float w2 = w*w;
    float r2 = x2 + y2;
    float U = 64.0*(x2 - w2)*(y2 - w2)*((x + y)*(x + y) - 2.0*w2)*((x - y)*(x - y) - 2.0*w2);
    float V = -4.0*(1.0 + s2)*r2*r2 + (8.0*(2.0 + s2)*z2 + 2.0*(2.0 + 7.0*s2)*w2)*r2
            + z2*(-16.0*z2 + 8.0*(1.0 - 2.0*s2)*w2) - (1.0 + 12.0*s2)*w2*w2;
    return V*V - U;
}

float endrassOcticMinus(float x, float y, float z, float w){
    float s2 = sqrt(2.0);
    float x2 = x*x;
    float y2 = y*y;
    float z2 = z*z;
    float w2 = w*w;
    float r2 = x2 + y2;
    float U = 64.0*(x2 - w2)*(y2 - w2)*((x + y)*(x + y) - 2.0*w2)*((x - y)*(x - y) - 2.0*w2);
    float V = -4.0*(1.0 - s2)*r2*r2 + (8.0*(2.0 - s2)*z2 + 2.0*(2.0 - 7.0*s2)*w2)*r2
            + z2*(-16.0*z2 + 8.0*(1.0 + 2.0*s2)*w2) - (1.0 - 12.0*s2)*w2*w2;
    return V*V - U;
}

//-------------------------------------------------
// Escudero's nonic. From the published form (algVariety-reference.md).
//-------------------------------------------------

float escudero9(float x, float y, float z, float w){
    float alpha = sqrt(3.0);
    float x2 = x*x;
    float x3 = x2*x;
    float x4 = x2*x2;
    float x5 = x3*x2;
    float y2 = y*y;
    float y3 = y2*y;
    float y4 = y2*y2;
    float y5 = y3*y2;
    float z2 = z*z;
    float z3 = z2*z;
    float z5 = z3*z2;
    float w2 = w*w;
    float w3 = w2*w;
    float w4 = w2*w2;
    float w5 = w3*w2;

    float P = w5*((27.0*x2 - w2)*w2 - 9.0*(w + 6.0*x)*x3)
            + x5*((36.0*w + 21.0*x)*w3 - (9.0*(3.0*w2 - w*x) + x2)*x2)
            + alpha*(81.0*(2.0*x2 - w2)*w4 - (54.0*(w + 1.5*x)*w2 + 9.0*(x - 6.0*w)*x2)*x3)*x2*y
            + ((27.0*w2*(w + x) - 72.0*(1.5*w + x)*x2)*w4 + (w2*(225.0*w + 27.0*x) + 36.0*x2*(x - 3.5*w))*x4)*y2
            + alpha*((27.0*w3 + (108.0*w + 180.0*x)*x2)*w3 - (135.0*w2 + (126.0*w - 84.0*x)*x)*x4)*y3
            + ((-54.0*w2 - 108.0*w*x - 45.0*x2)*w3 + (135.0*w2 - 126.0*x2)*x3)*y4
            + (alpha*(-54.0*(w + x)*w3 - 27.0*w2*x2 - 126.0*(w + x)*x3)
               + (w2*(39.0*w + 81.0*x) + (126.0*w + 84.0*x)*x2)*y
               + alpha*9.0*(3.0*w2 + 6.0*w*x + 4.0*x2)*y2
               - 9.0*(w + x)*y3 - alpha*y4)*y5;

    float Q = (((27.0*z2 - 4.0*w2)*w2 - 9.0*(w + 6.0*z)*z3)*w5
             + ((36.0*w2 + (21.0*w - 27.0*z)*z)*w2 + (9.0*w - z)*z3)*z5)/4.0;

    return P - Q;
}

//-------------------------------------------------
// Sarti's octic (144 nodes) and dodecic (600 nodes), the family with
// bipolyhedral symmetry. From the published forms (algVariety-reference.md).
//-------------------------------------------------

//x^8+y^8+z^8+w^8 + 14(x^4(y^4+z^4+w^4) + y^4(z^4+w^4) + (zw)^4)
//  + 168(xyzw)^2 - 9/16 (x^2+y^2+z^2+w^2)^4
float sarti8(float x, float y, float z, float w){
    float x2 = x*x;
    float y2 = y*y;
    float z2 = z*z;
    float w2 = w*w;
    float x4 = x2*x2;
    float y4 = y2*y2;
    float z4 = z2*z2;
    float w4 = w2*w2;
    float r2 = x2 + y2 + z2 + w2;
    return x4*x4 + y4*y4 + z4*z4 + w4*w4
         + 14.0*(x4*(y4 + z4 + w4) + y4*(z4 + w4) + z4*w4)
         + 168.0*x2*y2*z2*w2
         - 9.0/16.0*r2*r2*r2*r2;
}

float sarti12(float x, float y, float z, float w){
    float x2 = x*x;
    float y2 = y*y;
    float z2 = z*z;
    float w2 = w*w;
    float l1 = x2*x2 + y2*y2 + z2*z2 + w2*w2;
    float l2 = x2*y2 + z2*w2;
    float l3 = x2*z2 + y2*w2;
    float l4 = y2*z2 + x2*w2;
    float l5 = x*y*z*w;
    float s10  = l1*(l2*l3 + l2*l4 + l3*l4);
    float s11  = l1*l1*(l2 + l3 + l4);
    float s12  = l1*(l2*l2 + l3*l3 + l4*l4);
    float s51  = l5*l5*(l2 + l3 + l4);
    float s234 = l2*l2*l2 + l3*l3*l3 + l4*l4*l4;
    float s23p = l2*(l2 + l3)*l3;
    float s23m = l2*(l2 - l3)*l3;
    float s34p = l3*(l3 + l4)*l4;
    float s34m = l3*(l3 - l4)*l4;
    float s42p = l4*(l4 + l2)*l2;
    float s42m = l4*(l4 - l2)*l2;
    float q  = x2 + y2 + z2 + w2;
    float q3 = q*q*q;
    float Q12 = q3*q3;
    float S12 = 33.0*sqrt(5.0)*(s23m + s34m + s42m) + 19.0*(s23p + s34p + s42p) + 10.0*s234
              - 14.0*s10 + 2.0*s11 - 6.0*s12 - 352.0*s51 + 336.0*l5*l5*l1 + 48.0*l2*l3*l4;
    return 22.0*Q12 - 243.0*S12;
}
