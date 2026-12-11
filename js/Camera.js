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


class Camera {
    constructor(location){
        this.home = {
            position: [...location.position],
            facing:   [...location.facing],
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

    //format the pose as the `location` block of settings.js
    format(){
        //internally `facing` is column-major, but settings.js stores it row-major
        let m = this.facing.clone().transpose().elements;
        let p = this.position;
        return [
            `let position = [${p.x}, ${p.y}, ${p.z}];`,
            '',
            `let facing = [${m}];`,
            '',
            `let location = { position: position, facing: facing };`,
            '',
            `export {location};`,
        ].join('\n');
    }
}


export default Camera;
