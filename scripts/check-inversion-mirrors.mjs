// Certifies that the mirror balls of the inversion scenes stay apart, using
// the exact decimals in the generated GLSL rather than the renderer's
// floating-point distance estimate.
// Run with node scripts/check-inversion-mirrors.mjs. No browser required.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const generator = fileURLToPath(new URL('./gen.mjs', import.meta.url));
const units = 10_000_000_000n;
const clearance = 300_000n; // 0.000030 world units
const numerator = 1999n, denominator = 2000n; // largest radius multiplier

for(const [name,count] of Object.entries({
    trefoilLimit:243, trefoilLimitDetail:243, trefoilInversions:27,
    tetrahedralInversions:5, icosahedralInversions:13, inversions24:24,
})){
    const glsl = execFileSync(process.execPath,[generator,name],{encoding:'utf8'});
    const array = glsl.match(/const vec4 mirrors3D\[(\d+)\]\s*=\s*vec4\[\d+\]\(([^;]+)\);/);
    assert.equal(Number(array?.[1]), count, name);
    const balls = Array.from(array[2].matchAll(/vec4\(([^)]+)\)/g), m=>{
        const coords = m[1].split(',').map(v=>{
            assert.match(v.trim(),/^-?\d+\.\d{10}$/);
            return BigInt(v.trim().replace('.',''));
        });
        assert.equal(coords.length,4);
        assert(coords[3]>0n);
        return coords;
    });
    assert.equal(balls.length,count);
    let pairs=0;
    for(const [i,a] of balls.entries()){
        for(let j=0;j<i;j++){
            const b=balls[j];
            const d2=(a[0]-b[0])**2n+(a[1]-b[1])**2n+(a[2]-b[2])**2n;
            const threshold=numerator*(a[3]+b[3])+denominator*clearance;
            assert(denominator**2n*d2 > threshold**2n, name+' mirrors '+i+' and '+j);
            pairs++;
        }
    }
    console.log(name, pairs, 'pairs with gap >',Number(clearance)/Number(units),'at scale 0.9995');
}
