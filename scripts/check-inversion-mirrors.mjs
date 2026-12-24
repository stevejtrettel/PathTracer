// Check the ten-decimal mirror coordinates emitted by the scene generator.
// Run with node scripts/check-inversion-mirrors.mjs. No browser required.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const generator = fileURLToPath(new URL('./gen.mjs', import.meta.url));
const clearance = 300_000n; // 0.00003 in units of 10⁻¹⁰

function readMirrors(name, count) {
    const glsl = execFileSync(process.execPath, [generator, name], {encoding: 'utf8'});
    const array = glsl.match(/const vec4 mirrors3D\[(\d+)\]\s*=\s*vec4\[\d+\]\(([^;]+)\);/);
    assert.equal(Number(array?.[1]), count, name);
    const balls = Array.from(array[2].matchAll(/vec4\(([^)]+)\)/g), match => {
        const coords = match[1].split(',').map(v => {
            assert.match(v.trim(), /^-?\d+\.\d{10}$/);
            return BigInt(v.trim().replace('.', ''));
        });
        assert.equal(coords.length, 4);
        assert(coords[3] > 0n);
        return coords;
    });
    assert.equal(balls.length, count);
    return balls;
}

function distanceSquared(a, b) {
    return (a[0] - b[0])**2n + (a[1] - b[1])**2n + (a[2] - b[2])**2n;
}

// The separated mirrors are closest at the slider maximum, 1999/2000.
for (const [name, count] of Object.entries({
    tetrahedralInversions: 5, icosahedralInversions: 13, inversions24: 24,
})) {
    const balls = readMirrors(name, count);
    for (const [i, a] of balls.entries()) {
        for (let j = 0; j < i; j++) {
            const b = balls[j];
            const threshold = 1999n * (a[3] + b[3]) + 2000n * clearance;
            assert(2000n**2n * distanceSquared(a, b) > threshold**2n, `${name} mirrors ${i}, ${j}`);
        }
    }
    console.log(name, 'all gaps above 0.00003 at scale 0.9995');
}

function checkNecklace(name, count, ringSize = 0) {
    const balls = readMirrors(name, count * (1 + ringSize));
    let contacts = 0;
    for (const [i, a] of balls.entries()) {
        // The main beads come first. Each ring then touches the two beads at its join.
        const join = i < count ? i : Math.floor((i - count) / ringSize);
        for (let j = 0; j < i; j++) {
            const b = balls[j];
            const d2 = distanceSquared(a, b);
            const sum = a[3] + b[3];
            const touches = i < count
                ? i - j === 1 || i - j === count - 1
                : j === join || j === (join + 1) % count;
            if (touches) {
                // Rounding the centers and radii shifts a gap by at most √3 + 1 units.
                assert((sum - 3n)**2n <= d2 && d2 <= (sum + 3n)**2n, `${name} lost contact ${i}, ${j}`);
                contacts++;
            } else {
                assert(d2 > (sum + clearance)**2n, `${name} unexpected contact ${i}, ${j}`);
            }
        }
    }
    assert.equal(contacts, count * (1 + 2 * ringSize));
    console.log(name, contacts, 'contacts within 3e-10 at full radius');
}

checkNecklace('trefoilInversions', 18);
checkNecklace('trefoilLimit', 27, 8);
checkNecklace('trefoilLimitDetail', 27, 8);
