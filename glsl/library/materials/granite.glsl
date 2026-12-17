// Mica is darker and polishes away faster than the surrounding rock.
void graniteMinerals(vec3 p, float mica, out float rock, out float dark){
    rock = fbm(1.5*p);
    dark = 1. - smoothstep(mica, mica + 0.09, fbm(3.*p));
}

float graniteHeight(vec3 q, float grains, float mica){
    float rock, dark;
    graniteMinerals(grains*q, mica, rock, dark);
    return 0.30*dark + 0.36*(0.5 - rock);
}

vec3 graniteColor(vec3 q, float grains, float mica){
    vec3 p = grains*q;
    float rock, dark;
    graniteMinerals(p, mica, rock, dark);

    float crystal = worley(p + 0.26*rock, 1.);
    vec3 salt = mix(vec3(0.21, 0.16, 0.14), vec3(0.85, 0.77, 0.68), smoothstep(0.28, 0.69, rock));
    vec3 pink = mix(vec3(0.41, 0.21, 0.15), vec3(0.95, 0.6, 0.45), rock);
    vec3 base = mix(pink, salt, smoothstep(0.31, 0.43, crystal));
    return mix(base, vec3(0.024, 0.023, 0.035), dark);
}
