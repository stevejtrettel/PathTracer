import {Vector3, Matrix3, Matrix4} from "./math/index.js";


//-------------------------------------------------
// ORBIT CONTROLS
//-------------------------------------------------
// turning the camera with the mouse. it turns the keyboard's camera
// (KeyControls' `position` and `facing`) about a fixed point, so the mouse
// and the keys work on the same camera.
//
//   drag               turn about the point (the origin, where scenes sit)
//   pinch (trackpad)   move toward or away from it

class OrbitControls{
    constructor(canvas, controls, opts){
        this.canvas   = canvas;
        this.controls = controls;              // KeyControls: has .position and .facing
        this.onChange = opts.onChange;         // called when the camera has moved
        this.enabled  = opts.enabled;          // () => bool

        //the point the camera turns about. PathTracer has already shifted it
        //by the shader's CAMERA_OFFSET
        this.pivot = new Vector3().fromArray(opts.target ?? [0, 0, 0]);

        this.orbitSpeed = 0.003;               // radians per pixel dragged
        this.zoomSpeed  = 0.01;                // distance per unit of pinch
        this.minElev = -Math.PI/2 + 0.1;       // how near the poles it may go
        this.maxElev =  Math.PI/2 - 0.1;

        this.dragging = false;
        this.lastX = 0;
        this.lastY = 0;

        canvas.addEventListener('mousedown', (e) => this.onDown(e));
        window.addEventListener('mousemove', (e) => this.onMove(e));
        window.addEventListener('mouseup',   ()  => { this.dragging = false; });
        canvas.addEventListener('wheel', (e) => this.onWheel(e), {passive: false});
    }

    //the direction the camera looks
    forward(){
        return new Vector3(0, 0, -1).applyMatrix3(this.controls.facing);
    }

    onDown(e){
        if(e.button !== 0 || !this.enabled()) return;
        this.dragging = true;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
    }

    onMove(e){
        if(!this.dragging) return;
        if(!this.enabled()){ this.dragging = false; return; }
        let dx = e.clientX - this.lastX;
        let dy = e.clientY - this.lastY;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        this.orbit(dx, dy);
        this.onChange();
    }

    onWheel(e){
        if(!e.ctrlKey || !this.enabled()) return;   // a pinch arrives as ctrl + wheel
        e.preventDefault();
        this.dolly(-e.deltaY * this.zoomSpeed);      // flip the sign to reverse the pinch
        this.onChange();
    }

    //turn the camera about the pivot by the rotation R3
    applyRig(R3){
        let pos = this.controls.position;
        let rel = pos.clone().sub(this.pivot).applyMatrix3(R3);
        pos.copy(this.pivot).add(rel);
        this.controls.facing.premultiply(R3).orthonormalize();
    }

    //a drag: left and right turn about the vertical, up and down about the
    //camera's right, stopping short of the poles
    orbit(dx, dy){
        //--- left and right ---
        let yaw = new Matrix3().setFromMatrix4(
            new Matrix4().makeRotationAxis(new Vector3(0, 1, 0), -dx * this.orbitSpeed)   // flip the sign to reverse
        );
        this.applyRig(yaw);

        //--- up and down ---
        let fwd   = this.forward();
        let right = new Vector3().crossVectors(fwd, new Vector3(0, 1, 0)).normalize();
        let pitch = new Matrix3().setFromMatrix4(
            new Matrix4().makeRotationAxis(right, dy * this.orbitSpeed)                  // flip the sign to reverse
        );
        let newFwd = fwd.clone().applyMatrix3(pitch);
        let elev   = Math.asin(Math.max(-1, Math.min(1, newFwd.y)));
        if(elev > this.minElev && elev < this.maxElev) this.applyRig(pitch);
    }

    //a pinch: move along the direction the camera looks
    dolly(amount){
        this.controls.position.addScaledVector(this.forward(), amount);
    }
}


export default OrbitControls;
