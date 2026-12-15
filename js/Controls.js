import {Vector3} from "./math/index.js";
import {isTypingTarget} from "./browser.js";


//-------------------------------------------------
// CAMERA CONTROLS  (keyboard + mouse, one shared pivot)
//-------------------------------------------------
// drives a Camera from both keyboard and mouse so flying and orbiting feel
// like one seamless instrument:
//
//   Keyboard
//     Arrows         forward / back / left / right
//     ' / /          up / down
//     W / S / A / D  pitch / yaw
//     Q / E          roll
//     Shift          hold to fly faster (translation only)
//
//   Mouse / Trackpad
//     left drag              orbit around the pivot
//     right / shift drag     pan camera and pivot together
//     scroll / pinch         dolly toward / away from the pivot
//     Alt-click / dblclick   snap pivot & Focus Distance to the clicked surface
//
// The pivot starts at the saved camera target or the subject center. Keyboard
// strafing pans the pivot with you, keyboard turning aims it ahead of you,
// and forward flying/scrolling pushes it ahead if you pass through it — so
// grabbing the mouse after flying always orbits naturally around what you
// are looking at.


//--- bindings & speeds ------------------------------------------------------

const MOVE_KEYS = {
    ArrowRight: [ 1,  0,  0],
    ArrowLeft:  [-1,  0,  0],
    Quote:      [ 0,  1,  0],
    Slash:      [ 0, -1,  0],
    ArrowUp:    [ 0,  0, -1],
    ArrowDown:  [ 0,  0,  1],
};

const TURN_KEYS = {
    KeyD: new Vector3( 0, -1,  0),
    KeyA: new Vector3( 0,  1,  0),
    KeyW: new Vector3( 1,  0,  0),
    KeyS: new Vector3(-1,  0,  0),
    KeyE: new Vector3( 0,  0,  1),
    KeyQ: new Vector3( 0,  0, -1),
};

const FLY_SPEED   = 1.8;      // units / sec
const TURN_SPEED  = 0.42;     // rad / sec
const BOOST       = 5;        // Shift multiplier for translation
const ORBIT_SPEED = 0.004;    // rad / px (up close; capped at distance)
const WHEEL_SPEED = 0.0015;   // fraction of pivot distance / wheel px
const PINCH_SPEED = 0.01;     // fraction of pivot distance / pinch unit
const MIN_DIST    = 0.2;      // closest approach before pushing pivot ahead


class Controls {
    constructor(canvas, camera, opts){
        this.canvas  = canvas;
        this.camera  = camera;
        this.pick    = opts.pick;      // (clientX, clientY) -> {hit, dist, planeDist, point}
        this.fov     = opts.fov;       // () -> horizontal fov in degrees
        this.locked  = opts.locked;    // () => bool (true while paused or rendering)
        this.onMove  = opts.onMove;    // called when mouse moves the camera
        this.onFocus = opts.onFocus;   // (planeDist) -> sets Focus Distance

        //user-facing toggles (Camera tab)
        this.speed        = 1;         // fly speed multiplier
        this.mouseEnabled = true;

        //shared orbit/zoom pivot
        this.homePivot = new Vector3().fromArray(opts.target ?? [0, 0, 0]);
        this.pivot     = this.homePivot.clone();

        //keyboard state
        this._held    = new Set();
        this._boosted = false;

        //mouse drag state
        this._drag  = null;            // 'orbit' | 'pan' | null
        this._lastX = 0;
        this._lastY = 0;

        this._bindEvents();
    }

    _bindEvents(){
        document.addEventListener('keydown', (e) => this._onKeyDown(e));
        document.addEventListener('keyup',   (e) => this._onKeyUp(e));
        window.addEventListener('blur',      ()  => this.releaseAll());

        this.canvas.addEventListener('mousedown',   (e) => this._onMouseDown(e));
        this.canvas.addEventListener('dblclick',    (e) => this._onDblClick(e));
        this.canvas.addEventListener('wheel',       (e) => this._onWheel(e), {passive: false});
        this.canvas.addEventListener('contextmenu', (e) => { if(this._canMouse()) e.preventDefault(); });
        window.addEventListener('mousemove',        (e) => this._onMouseMove(e));
        window.addEventListener('mouseup',          ()  => { this._drag = null; });
    }

    _canMouse(){
        return this.mouseEnabled && !this.locked();
    }

    _pivotDist(){
        return Math.max(this.camera.position.clone().sub(this.pivot).length(), MIN_DIST);
    }

    //pan both camera and pivot by (dx, dy) in camera-frame world units
    _pan(dx, dy){
        let step = new Vector3(dx, dy, 0).applyMatrix3(this.camera.facing);
        this.camera.position.add(step);
        this.pivot.add(step);
    }

    //dolly forward by `amount` (> 0 = closer to pivot); if we pass through the
    //pivot, push it ahead with us so we never get stuck at distance 0
    _dolly(amount){
        let dist = this._pivotDist();
        this.camera.moveLocal(0, 0, -amount);
        if(amount > dist - MIN_DIST){
            this.pivot.addScaledVector(this.camera.forward(), amount);
        }
    }

    // Save the pivot even if panning or picking moved it off the view axis.
    pose(){
        const {x, y, z} = this.pivot;
        return {...this.camera.pose(), target: [x, y, z]};
    }

    reset(){
        this.camera.reset();
        this.pivot.copy(this.homePivot);
    }

    level(){
        this.camera.level();
    }

    releaseAll(){
        this._boosted = false;
        this._held.clear();
        this._drag = null;
    }


    //--- keyboard -----------------------------------------------------------

    _onKeyDown(e){
        if(this.locked() || e.repeat || isTypingTarget(e.target) || e.metaKey || e.ctrlKey) return;
        if(e.code === 'ShiftLeft' || e.code === 'ShiftRight'){ this._boosted = true; return; }
        if(e.code in MOVE_KEYS || e.code in TURN_KEYS) this._held.add(e.code);
    }

    _onKeyUp(e){
        //macOS drops keyup for keys released while Cmd is held
        if(e.key === 'Meta'){ this.releaseAll(); return; }
        if(e.code === 'ShiftLeft' || e.code === 'ShiftRight'){ this._boosted = false; return; }
        this._held.delete(e.code);
    }

    //called once per frame by PathTracer; returns true if held keys moved the camera
    update(dt){
        if(this.locked() || this._held.size === 0) return false;

        let step = FLY_SPEED * this.speed * (this._boosted ? BOOST : 1) * dt;
        let dx = 0, dy = 0, dz = 0;
        let aimed = false;
        let dist  = this._pivotDist();

        for(let code of this._held){
            let m = MOVE_KEYS[code];
            if(m){ dx += m[0] * step; dy += m[1] * step; dz += m[2] * step; }
            let axis = TURN_KEYS[code];
            if(axis){
                this.camera.turnLocal(axis, TURN_SPEED * dt);
                if(axis.z === 0) aimed = true;   //yaw/pitch re-aims the pivot ahead
            }
        }
        if(dx || dy) this._pan(dx, dy);
        if(dz)       this._dolly(-dz);
        if(aimed){
            this.pivot.copy(this.camera.position).addScaledVector(this.camera.forward(), dist);
        }
        return true;
    }


    //--- mouse & trackpad ---------------------------------------------------

    _onMouseDown(e){
        if(!this._canMouse()) return;

        //Alt/Option-click: snap pivot and Focus Distance to the clicked surface
        if(e.altKey && e.button === 0){
            e.preventDefault();
            this._focusAt(e.clientX, e.clientY);
            return;
        }

        if(e.button === 2 || e.button === 1 || (e.button === 0 && e.shiftKey)){
            e.preventDefault();
            this._drag = 'pan';
        }
        else if(e.button === 0){
            this._drag = 'orbit';
        }
        else {
            return;
        }

        this._lastX = e.clientX;
        this._lastY = e.clientY;
    }

    _onMouseMove(e){
        if(!this._drag) return;
        if(!this._canMouse()){ this._drag = null; return; }

        let dx = e.clientX - this._lastX;
        let dy = e.clientY - this._lastY;
        this._lastX = e.clientX;
        this._lastY = e.clientY;

        let dist = this._pivotDist();
        if(this._drag === 'orbit'){
            //constant angular speed up close; cap linear swing speed when far
            let rate = ORBIT_SPEED * Math.min(1, 8 / dist);
            this.camera.orbitAround(this.pivot, -dx * rate, -dy * rate);
        } else {
            let rect       = this.canvas.getBoundingClientRect();
            let worldPerPx = (2 * dist * Math.tan((this.fov() * Math.PI) / 360)) / Math.max(rect.width, 1);
            this._pan(-dx * worldPerPx, dy * worldPerPx);
        }
        this.onMove();
    }

    _onWheel(e){
        if(!this._canMouse()) return;
        e.preventDefault();

        let scale = e.ctrlKey ? PINCH_SPEED : WHEEL_SPEED;
        let delta = Math.max(-120, Math.min(120, e.deltaY));
        this._dolly(-delta * scale * this._pivotDist());
        this.onMove();
    }

    _onDblClick(e){
        if(!this._canMouse()) return;
        this._focusAt(e.clientX, e.clientY);
    }

    _focusAt(clientX, clientY){
        let hit = this.pick(clientX, clientY);
        if(hit.hit && hit.planeDist > 0){
            this.pivot.copy(hit.point);
            this.onFocus?.(hit.planeDist);
        }
    }
}


export default Controls;
