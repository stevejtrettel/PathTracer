import {portraitStudio, concrete, gloss, metal, metals} from '../../../js/presets/index.js';

export const studio = () => portraitStudio({
    size: 3,
    color: [0.008, 0.014, 0.027],
    key: 6,
    rim: 18,
    fill: 1.4,
});

export const ivory = gloss({diffuse: [0.82, 0.68, 0.48], gloss: 0.10, roughness: 0.26});
export const gold = metal({specular: metals.gold, roughness: 0.23, gloss: 0.84});
export const stone = concrete({
    scale: 0.65,
    pigment: [0.69, 0.78, 0.86],
    pores: 0.12,
    aggregate: 0.18,
    roughness: 0.55,
});

// The radius of the central mirror in the seven-mirror scenes.
export const radius = Math.cos(Math.PI/5);

// Align a body diagonal with the optical axis without turning the studio.
export const diagonal = object => object.rotateY(-45).rotateX(35.26438968);
