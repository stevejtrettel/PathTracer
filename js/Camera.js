import {Vector3, Matrix3} from "./math/index.js";


//-------------------------------------------------
// CAMERA
//-------------------------------------------------
// owns the camera's world pose: `position` (lens centre) and `facing`
// (orthogonal 3x3 whose columns are right, up, and back = -forward).
// keyboard flying, mouse controls, Reset/Level, and settings export all
// work on this one object.

const WORLD_UP  = new Vector3(0, 1, 0);
const MAX_ELEV  = Math.PI / 2 - 0.08;    // stay just off the vertical poles

// Frame a point from a distance. Angles are in degrees. Start on +z, swing
// toward +x with azimuth and rise toward +y with elevation. The horizon is
// level unless roll tips the camera counterclockwise about its own axis.
// With up: 'z' the vertical is z: start on -y and rise toward +z.
export function orbitView({target = [0, 0, 0], distance, azimuth = 0, elevation = 0, roll = 0, up = 'y'}){
    if(!Array.isArray(target) || target.length !== 3 || !target.every(Number.isFinite)){
        throw new Error('orbitView needs a target [x, y, z]');
    }
    if(!Number.isFinite(distance) || distance <= 0){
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
    return {
        target: [...target],
        position: target.map((x, i) => x + distance*back[i]),
        facing: [
            right[0], top[0], back[0],
            right[1], top[1], back[1],
            right[2], top[2], back[2],
        ],
    };
}


class Camera {
    constructor(pose){
        this.home = {
            position: [...pose.position],
            facing:   [...pose.facing],
        };
        this.position = new Vector3();
        this.facing   = new Matrix3();
        this.reset();
    }

    //restore the saved pose from settings.js
    reset(){
        this.position.fromArray(this.home.position);
        this.facing.fromRowMajor(this.home.facing).orthonormalize();
    }

    //camera frame basis vectors in world coordinates (columns of `facing`)
    right(){   let e = this.facing.elements; return new Vector3( e[0],  e[1],  e[2]); }
    up(){      let e = this.facing.elements; return new Vector3( e[3],  e[4],  e[5]); }
    forward(){ let e = this.facing.elements; return new Vector3(-e[6], -e[7], -e[8]); }

    //translate in the camera's own coordinates (+x right, +y up, -z forward)
    moveLocal(dx, dy, dz){
        let step = new Vector3(dx, dy, dz).applyMatrix3(this.facing);
        this.position.add(step);
    }

    //rotate in place about an axis in the camera's own frame
    turnLocal(axis, angle){
        let rot = new Matrix3().makeRotationAxis(axis, angle);
        this.facing.multiply(rot).orthonormalize();
    }

    //apply a world-space rotation R about `pivot` to both position and facing
    _swingAbout(pivot, R){
        let rel = this.position.clone().sub(pivot).applyMatrix3(R);
        this.position.copy(pivot).add(rel);
        this.facing.premultiply(R).orthonormalize();
    }

    //orbit about a 3D world point: yaw around world up, pitch around the
    //horizontal right axis, stopping short of the poles
    orbitAround(pivot, yaw, pitch){
        if(yaw !== 0){
            this._swingAbout(pivot, new Matrix3().makeRotationAxis(WORLD_UP, yaw));
        }
        if(pitch !== 0){
            let fwd   = this.forward();
            let right = new Vector3().crossVectors(fwd, WORLD_UP);
            if(right.length() < 1e-4) right = this.right();
            else                      right.normalize();

            let R      = new Matrix3().makeRotationAxis(right, pitch);
            let newFwd = fwd.clone().applyMatrix3(R);
            let elev   = Math.asin(Math.max(-1, Math.min(1, newFwd.y)));
            if(elev > -MAX_ELEV && elev < MAX_ELEV){
                this._swingAbout(pivot, R);
            }
        }
    }

    //remove roll: keep the current look direction and make the horizon level
    level(){
        let fwd = this.forward();
        if(Math.abs(fwd.y) > 0.999) return;
        let right = new Vector3().crossVectors(fwd, WORLD_UP).normalize();
        let up    = new Vector3().crossVectors(right, fwd).normalize();
        this.facing.set(
            right.x, up.x, -fwd.x,
            right.y, up.y, -fwd.y,
            right.z, up.z, -fwd.z,
        ).orthonormalize();
    }

    //unit world ray direction for normalized screen coordinates (u: 0..1 left
    //to right, v: 0..1 bottom to top), matching glsl/tracer/rays/camera.glsl
    rayDir(u, v, fovDeg, aspect){
        let x = u * 2 - 1;
        let y = (v * 2 - 1) / aspect;
        let z = -1 / Math.tan((fovDeg * Math.PI) / 360);
        return new Vector3(x, y, z).normalize().applyMatrix3(this.facing);
    }

    //Settings store the rows of the matrix. WebGL stores its columns.
    pose(){
        const {x, y, z} = this.position;
        return {position: [x, y, z], facing: [...this.facing.clone().transpose().elements]};
    }
}

export default Camera;
