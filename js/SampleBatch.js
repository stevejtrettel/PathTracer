// Adaptive batching. Pack several samples into each animation frame while
// the GPU stays within budget, and back off at once if a frame runs long.
const LIVE_BUDGET_MS = 22;     // ~50-60 fps in normal window view
const FULL_BUDGET_MS = 150;    // locked rendering and manual guide preparation
const MAX_BATCH      = 32;     // cap samples per frame
const RAMP_FRAMES    = 3;      // consecutive under-budget frames before +1
const COOLDOWN_MS    = 2000;   // hold steady this long after backing off

// Only use the time between ordinary tracing frames to choose a batch size.
// A pause, preview or PNG download can take arbitrarily long.
export default class SampleBatch{
    constructor(){
        this.reset();
    }

    reset(size = 1){
        this.size = size;
        this.goodFrames = 0;
        this.holdUntil = 0;
        this.measuring = false;
        this.rate = 0;
        this.samples = 0;
        this.start = performance.now();
    }

    // How many samples can we fit in the next frame?
    next(now, frameMs, fullSpeed){
        if(!this.measuring) return this.size;
        if(frameMs > 2000){
            this.reset();
            return this.size;
        }

        const budget = fullSpeed ? FULL_BUDGET_MS : LIVE_BUDGET_MS;
        if(frameMs > budget){
            const smaller = frameMs > 2 * budget ? Math.floor(this.size / 2) : this.size - 1;
            this.size = Math.max(1, smaller);
            this.goodFrames = 0;
            this.holdUntil = now + COOLDOWN_MS;
        } else if(now >= this.holdUntil && this.size < MAX_BATCH){
            this.goodFrames++;
            if(this.goodFrames >= RAMP_FRAMES){
                this.size++;
                this.goodFrames = 0;
            }
        }
        return this.size;
    }

    // Report samples per second twice a second, with an early first estimate.
    record(now, count, saving){
        this.measuring = !saving;
        this.samples += count;
        const elapsed = now - this.start;
        if(elapsed >= 500 || (this.rate === 0 && elapsed > 100)){
            this.rate = this.samples * 1000 / elapsed;
        }
        if(elapsed >= 500){
            this.samples = 0;
            this.start = now;
        }
    }
}
