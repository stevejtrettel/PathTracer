//-------------------------------------------------
// FPS METER
//-------------------------------------------------
// the frame rate, shown in the upper right. createScene calls end() once per
// frame; the number is an average over about half a second.

class FpsMeter {
    constructor(){
        this.dom = document.createElement('div');
        this.dom.className = 'fps-meter';
        this.dom.textContent = '— fps';

        this._prev   = performance.now();
        this._frames = 0;
        this._acc    = 0;
    }

    end(){
        let now = performance.now();
        this._acc += now - this._prev;
        this._prev = now;
        this._frames++;
        if(this._acc >= 500){
            this.dom.textContent = `${(this._frames * 1000 / this._acc).toFixed(0)} fps`;
            this._frames = 0;
            this._acc = 0;
        }
    }
}

export default FpsMeter;
