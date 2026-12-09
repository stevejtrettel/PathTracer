import {Vector3,Matrix3,Matrix4} from "./math/index.js";
import {isTypingTarget} from "./gui/widgets.js";


class KeyControls{
    constructor(location) {

        document.addEventListener('keydown', e => this.down(e));
        document.addEventListener('keyup', e => this.up(e));
        //if the window loses focus, let go of every key
        window.addEventListener('blur', () => this.releaseAll());

        //speeds are per second, so a slow scene flies as fast as a quick one
        this.translateSpeed = 1.8;    //units per second
        this.rotateSpeed = 0.42;      //radians per second

        //the Camera tab's Speed, and the boost while Shift is held.
        //these change how fast it moves, not how fast it turns
        this.speed = 1;
        this.boostFactor = 5;
        this.boosted = false;

        //the keys that move: `action` is the direction, as the camera sees it
        this.translate = {
             right:    { code: "ArrowRight", pressed: false, action: new Vector3( 1, 0, 0) },
             left:     { code: "ArrowLeft",  pressed: false, action: new Vector3(-1, 0, 0) },
             up:       { code: "Quote",      pressed: false, action: new Vector3( 0, 1, 0) },
             down:     { code: "Slash",      pressed: false, action: new Vector3( 0,-1, 0) },
             forward:  { code: "ArrowUp",    pressed: false, action: new Vector3( 0, 0,-1) },
             backward: { code: "ArrowDown",  pressed: false, action: new Vector3( 0, 0, 1) },
        };

        //the keys that turn: `axis` is the axis, as the camera sees it
        this.rotate = {
            right:           { code: "KeyD", pressed: false, axis: new Vector3(0,-1, 0) },
            left:            { code: "KeyA", pressed: false, axis: new Vector3(0, 1, 0) },
            up:              { code: "KeyW", pressed: false, axis: new Vector3(1, 0, 0) },
            down:            { code: "KeyS", pressed: false, axis: new Vector3(-1,0, 0) },
            clockwise:       { code: "KeyE", pressed: false, axis: new Vector3(0, 0, 1) },
            counterclockwise: { code: "KeyQ", pressed: false, axis: new Vector3(0, 0,-1) },
        }

        //start at the position and facing in the settings file
        this.position = new Vector3(location.position[0], location.position[1], location.position[2]);
        this.facing = new Matrix3().set(
            location.facing[0],location.facing[1],location.facing[2],
            location.facing[3],location.facing[4],location.facing[5],
            location.facing[6],location.facing[7],location.facing[8]
        ).orthonormalize();

    }

    down(event){

        //not while typing in a field
        if(isTypingTarget(event.target)) return;

        //not with ⌘ or Ctrl held: that is a shortcut, not flying
        if(event.metaKey || event.ctrlKey) return;

        if(event.code === "ShiftLeft" || event.code === "ShiftRight") this.boosted = true;

        for(const dir in this.translate){
            if(this.translate[dir].code === event.code){
                this.translate[dir].pressed = true;
            }
        }
        for(const dir in this.rotate){
            if(this.rotate[dir].code === event.code){
                this.rotate[dir].pressed = true;
            }
        }
    }

    up(event){

        //letting go of ⌘ lets go of every key (macOS sends no keyup for a
        //key released while ⌘ is held)
        if(event.key === "Meta"){ this.releaseAll(); return; }

        if(event.code === "ShiftLeft" || event.code === "ShiftRight") this.boosted = false;

        for(const dir in this.translate){
            if(this.translate[dir].code === event.code){
                this.translate[dir].pressed = false;
            }
        }
        for(const dir in this.rotate){
            if(this.rotate[dir].code === event.code){
                this.rotate[dir].pressed = false;
            }
        }
    }

    releaseAll(){
        this.boosted = false;
        for(const dir in this.translate){ this.translate[dir].pressed = false; }
        for(const dir in this.rotate){ this.rotate[dir].pressed = false; }
    }

    isPressed(){
        let pressed = false;
        for(const dir in this.translate){
            pressed = pressed || this.translate[dir].pressed;
            }
        for(const dir in this.rotate){
            pressed = pressed || this.rotate[dir].pressed;
        }
        return pressed;
    }

    //move for dt seconds of the held keys
    update(dt){

        //the speed slider and Shift change moving, not turning
        let mult = this.speed * (this.boosted ? this.boostFactor : 1);

        for(const dir in this.translate){
            if(this.translate[dir].pressed){
                let newTrans = this.translate[dir].action.clone().multiplyScalar(this.translateSpeed * mult * dt);
                newTrans.applyMatrix3(this.facing)
                this.position.add(newTrans);
            }
        }

        let rotated = false;
        for(const dir in this.rotate){
            if(this.rotate[dir].pressed){
                let rot = new Matrix4().makeRotationAxis(this.rotate[dir].axis, this.rotateSpeed * dt);
                this.facing.multiply(new Matrix3().setFromMatrix4(rot));
                rotated = true;
            }
        }
        //many small turns drift away from a true rotation: put it back
        if(rotated){ this.facing.orthonormalize(); }

    }


    printLocation(){

        //internally things are stored column-major, but are entered row-major
        //so, to save the correct matrix as output, we transpose a copy
        //(transpose() mutates in place: do not transpose this.facing itself!)
        let origFacing = this.facing.clone().transpose();

        let str = ``;
        str += `let position = [${this.position.x},${this.position.y},${this.position.z}];\n\n`;
        str += `let facing = [${origFacing.elements}]; \n\n`;
        str += `let location = {
position: position,
facing: facing
};\n\n`;
        str += `export {location};`;
        return str;
    }

}


export default KeyControls;
