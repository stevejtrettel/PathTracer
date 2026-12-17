import {glsl} from '../../../js/scenegen/index.js';

// Red enamel printed on the outer wall. Unroll the cylinder and draw
// a major tick for each hundred, with four smaller divisions between.
export const graduations = glsl`
    bool jugDigit(vec2 p, int digit){
        if(abs(p.x) > 0.038 || abs(p.y) > 0.065) return false;
        if(digit == 0) return abs(length(vec2(p.x, max(0., abs(p.y) - 0.029))) - 0.027) < 0.009;
        if(digit == 1) return abs(p.x) < 0.009 || (p.y > 0.03 && abs(p.y - p.x - 0.056) < 0.01);
        bool right = abs(p.x - 0.026) < 0.009;
        bool left = abs(p.x + 0.026) < 0.009;
        if(abs(p.y) < 0.009) return true;
        if(digit == 4) return right || (left && p.y > 0.);
        if(abs(abs(p.y) - 0.055) < 0.009) return true;
        if(digit == 3) return right;
        return (p.y > 0.) == (digit == 2) ? right : left;
    }

    bool graduated(vec3 q){
        if(length(q.xz) < 0.729 || q.y < 0.14 || q.y > 1.43 || q.z < 0.51) return false;
        float x = 0.74*atan(q.x, q.z);
        float units = (q.y - 0.09)/0.25;
        float tick = round(units*5.);
        bool major = mod(tick, 5.) == 0.;
        if(abs(units*5. - tick) < (major ? 0.2 : 0.105)
            && x > -0.34 && x < (major ? -0.015 : -0.175)) return true;
        int number = int(round(units));
        if(number < 1 || number > 5) return false;
        float y = 0.25*(units - float(number));
        return jugDigit(vec2(x - 0.07, y), number)
            || jugDigit(vec2(x - 0.163, y), 0)
            || jugDigit(vec2(x - 0.256, y), 0);
    }
`;
