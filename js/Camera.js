// The camera's world pose: `position` is the lens center and `facing` is an
// orthogonal 3x3 whose columns are right, up and back (minus forward).
// Keyboard flying, the mouse, Reset, Level and the settings export all work
// on this one object.

import {Vector3, Matrix3} from './math/index.js';

const WORLD_UP  = new Vector3(0, 1, 0);
const MAX_ELEV  = Math.PI / 2 - 0.08;    // stay just off the vertical poles

// Frame a point from a distance. Angles are in degrees. Start on +z, swing
// toward +x with azimuth and rise toward +y with elevation. The horizon is
// level unless roll tips the camera counterclockwise about its own axis.
// With up: 'z' the vertical is z: start on -y and rise toward +z.
// To stand at a known point instead, give position in place of target and
// distance. The angles then only turn the camera.
export function orbitView({target = [0, 0, 0], distance, position, azimuth = 0, elevation = 0, roll = 0, up = 'y'}){
    const point = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
    if(!point(target)){
        throw new Error('orbitView needs a target [x, y, z]');
    }
    if(position !== undefined && (!point(position) || distance !== undefined)){
        throw new Error('orbitView takes a position [x, y, z] in place of a distance');
    }
    if(position === undefined && (!Number.isFinite(distance) || distance <= 0)){
        throw new Error('orbitView needs a positive distance');
    }
    if(![azimuth, elevation, roll].every(Number.isFinite) || Math.abs(elevation) > 90){
        throw new Error('orbitView needs angles in degrees with elevation between -90 and 90');
    }
    if(up !== 'y' && up !== 'z'){
        throw new Error("orbitView needs up: 'y' or up: 'z'");
    }

    const a = azimuth * Math.PI / 180;
    const e = elevation * Math.PI / 180;
    const r = roll * Math.PI / 180;
    const level = [Math.cos(a), 0, -Math.sin(a)];
    const rise = [-Math.sin(a)*Math.sin(e), Math.cos(e), -Math.cos(a)*Math.sin(e)];
    // With z up, the same frame is turned so that y becomes z.
    const world = ([x, y, z]) => up === 'z' ? [x, -z, y] : [x, y, z];
    const right = world(level.map((x, i) => x*Math.cos(r) + rise[i]*Math.sin(r)));
    const top = world(rise.map((x, i) => x*Math.cos(r) - level[i]*Math.sin(r)));
    const back = world([Math.sin(a)*Math.cos(e), Math.sin(e), Math.cos(a)*Math.cos(e)]);
    const facing = [
        right[0], top[0], back[0],
        right[1], top[1], back[1],
        right[2], top[2], back[2],
    ];
    if(position) return {position: [...position], facing};
    return {
        target: [...target],
        position: target.map((x, i) => x + distance*back[i]),
        facing,
    };
}

export default class Camera {
    constructor(pose){
        this.home = {
            position: [...pose.position],
            facing:   [...pose.facing],
        };
        this.position = new Vector3();
        this.facing   = new Matrix3();
        this.reset();
    }

    // Restore the saved pose from settings.js.
    reset(){
        this.position.fromArray(this.home.position);
        this.facing.fromRowMajor(this.home.facing).orthonormalize();
    }

    // Camera axes in world coordinates, read from the columns of `facing`.
    right(){   const e = this.facing.elements; return new Vector3( e[0],  e[1],  e[2]); }
    forward(){ const e = this.facing.elements; return new Vector3(-e[6], -e[7], -e[8]); }

    // Translate in the camera's own coordinates: +x right, +y up, -z forward.
    moveLocal(dx, dy, dz){
        const step = new Vector3(dx, dy, dz).applyMatrix3(this.facing);
        this.position.add(step);
    }

    // Rotate in place about an axis in the camera's own frame.
    turnLocal(axis, angle){
        const rot = new Matrix3().makeRotationAxis(axis, angle);
        this.facing.multiply(rot).orthonormalize();
    }

    // Apply a world rotation R about `pivot` to both position and facing.
    _swingAbout(pivot, R){
        const rel = this.position.clone().sub(pivot).applyMatrix3(R);
        this.position.copy(pivot).add(rel);
        this.facing.premultiply(R).orthonormalize();
    }

    // Orbit a world point: yaw about world up, then pitch about the
    // horizontal right axis, stopping short of the poles.
    orbitAround(pivot, yaw, pitch){
        if(yaw !== 0){
            this._swingAbout(pivot, new Matrix3().makeRotationAxis(WORLD_UP, yaw));
        }
        if(pitch !== 0){
            const fwd   = this.forward();
            let right = new Vector3().crossVectors(fwd, WORLD_UP);
            if(right.length() < 1e-4) right = this.right();
            else                      right.normalize();

            const R      = new Matrix3().makeRotationAxis(right, pitch);
            const newFwd = fwd.clone().applyMatrix3(R);
            const elev   = Math.asin(Math.max(-1, Math.min(1, newFwd.y)));
            if(elev > -MAX_ELEV && elev < MAX_ELEV){
                this._swingAbout(pivot, R);
            }
        }
    }

    // Remove roll: keep the look direction and make the horizon level.
    level(){
        const fwd = this.forward();
        if(Math.abs(fwd.y) > 0.999) return;
        const right = new Vector3().crossVectors(fwd, WORLD_UP).normalize();
        const up    = new Vector3().crossVectors(right, fwd).normalize();
        this.facing.set(
            right.x, up.x, -fwd.x,
            right.y, up.y, -fwd.y,
            right.z, up.z, -fwd.z,
        ).orthonormalize();
    }

    // The unit world ray through screen point (u, v), with u from 0 at the
    // left to 1 and v from 0 at the bottom to 1. This matches
    // glsl/tracer/rays/camera.glsl.
    rayDir(u, v, fovDeg, aspect){
        const x = u * 2 - 1;
        const y = (v * 2 - 1) / aspect;
        const z = -1 / Math.tan((fovDeg * Math.PI) / 360);
        return new Vector3(x, y, z).normalize().applyMatrix3(this.facing);
    }

    // Settings store the rows of the matrix. WebGL stores its columns.
    pose(){
        const {x, y, z} = this.position;
        return {position: [x, y, z], facing: [...this.facing.clone().transpose().elements]};
    }
}
