//-------------------------------------------------
// WIDGETS
//-------------------------------------------------
// Pure DOM builders for the custom GUI. A widget knows nothing about the path
// tracer: it renders an element and calls onChange(newValue) when the user
// touches it. The engine coupling (updateUniforms + reset) is injected as that
// onChange from UI.js (see `wire`).
//
//   control(knob, onChange)  routes a knob to the right widget by type
//   slider / toggle          the real per-type widgets
//   button/numberField/select   hand-written "furniture" (non-knob actions)
//   el(tag, cls, text)       createElement shorthand


// createElement shorthand: el('div', 'gui-body', 'text')
function el(tag, cls, text){
    let node = document.createElement(tag);
    if(cls)  node.className = cls;
    if(text != null) node.textContent = text;
    return node;
}


// true when focus is in a text-entry field, so global single-key shortcuts
// (X to save, H to hide the panel) should not fire
function isTypingTarget(a){
    let tag = a && a.tagName;
    return tag === 'TEXTAREA' || tag === 'SELECT' ||
           (tag === 'INPUT' && (a.type === 'number' || a.type === 'text'));
}


// largest {x,y} box of the given width/height ratio that fits the window
// (null aspect = fill the window). Used by createScene (initial size) and the
// UI's Aspect selector.
function fitAspect(aspect){
    let w = window.innerWidth, h = window.innerHeight;
    if(aspect){
        if(w / h > aspect) w = Math.round(h * aspect);
        else               h = Math.round(w / aspect);
    }
    return {x: w, y: h};
}


// pretty-print a slider value: ints bare, floats trimmed to 3 decimals
function fmt(v){
    if(Number.isInteger(v)) return String(v);
    return String(Math.round(v * 1000) / 1000);
}


// double-click a knob's NAME: back to the value it started with (the scene's).
// Every knob widget uses this, so the gesture is the same everywhere.
function resetOnDoubleClick(label, reset){
    label.title = 'double-click to reset';
    label.addEventListener('dblclick', reset);
}


// keyboard nudge: click a slider to select it (focus), then =/+ and -/_ step it
// by one step. Installed once; a no-op unless a slider is focused, so it never
// interferes with the camera keys (which are all other keys).
let selectedSlider = null;
let nudgeInstalled = false;
function installNudge(){
    if(nudgeInstalled) return;
    nudgeInstalled = true;
    window.addEventListener('keydown', (e) => {
        if(!selectedSlider) return;
        let dir = (e.key === '=' || e.key === '+') ? 1
                : (e.key === '-' || e.key === '_') ? -1 : 0;
        if(!dir) return;
        e.preventDefault();
        let s = selectedSlider;
        let step = parseFloat(s.step) || 1;
        let v = parseFloat(s.value) + dir * step;
        v = Math.min(parseFloat(s.max), Math.max(parseFloat(s.min), v));
        s.value = v;
        s.dispatchEvent(new Event('input'));   // reuse the slider's own handler
    });
}


// float/int knob:  [ label · track+dot · value ]
function slider(knob, onChange){
    let row = el('div', 'knob');
    let label = el('label', 'knob-label', knob.label ?? knob.name);
    row.append(label);

    let input = el('input', 'knob-range');
    input.type  = 'range';
    input.min   = knob.min  ?? 0;
    input.max   = knob.max  ?? 1;
    input.step  = knob.step ?? 0.001;
    input.value = knob.value;

    let readout = el('span', 'knob-value', fmt(knob.value));

    input.addEventListener('input', () => {
        let v = knob.type === 'int' ? parseInt(input.value) : parseFloat(input.value);
        readout.textContent = fmt(v);
        onChange(v);
    });

    //set a value from outside the track (reset, typed entry): kept exactly —
    //the track only shows it, snapped to its step — and clamped to the range
    let min = parseFloat(input.min), max = parseFloat(input.max);
    let setValue = (v) => {
        v = Math.min(max, Math.max(min, knob.type === 'int' ? Math.round(v) : v));
        input.value = v;
        readout.textContent = fmt(v);
        onChange(v);
    };

    //select this slider for =/- nudging by clicking its NAME (not the track —
    //that would move the value). Focusing selects without changing anything;
    //blur (clicking away) deselects.
    installNudge();
    //a focused range input steps itself on the arrow keys (and Home/End/Page),
    //which are the camera's keys: holding ArrowUp flew forward AND walked the
    //slider. Cancel only the slider's own response — the event still bubbles to
    //KeyControls, so the camera flies and the value stays put (=/- nudge it).
    input.addEventListener('keydown', (e) => {
        if(/^(Arrow|Page|Home$|End$)/.test(e.key)) e.preventDefault();
    });
    input.addEventListener('focus', () => { selectedSlider = input; row.classList.add('knob-selected'); });
    input.addEventListener('blur',  () => { if(selectedSlider === input) selectedSlider = null; row.classList.remove('knob-selected'); });
    label.style.cursor = 'pointer';
    label.addEventListener('mousedown', (e) => { e.preventDefault(); input.focus(); });
    resetOnDoubleClick(label, () => setValue(knob.value));

    //click the VALUE to type one: Enter or clicking away commits, Esc cancels
    readout.title = 'click to type a value';
    readout.style.cursor = 'text';
    readout.addEventListener('click', () => {
        let field = el('input', 'knob-edit');
        field.type  = 'number';
        field.step  = 'any';
        field.value = readout.textContent;
        readout.replaceWith(field);
        field.focus();
        field.select();
        let open = true;
        let close = (commit) => {
            if(!open) return;
            open = false;
            field.replaceWith(readout);
            let v = parseFloat(field.value);
            if(commit && Number.isFinite(v)) setValue(v);
        };
        field.addEventListener('keydown', (e) => {
            if(e.key === 'Enter')  close(true);
            if(e.key === 'Escape') close(false);
        });
        field.addEventListener('blur', () => close(true));
    });

    row.append(input, readout);
    return row;
}


// bool knob:  [ label · checkbox ]
function toggle(knob, onChange){
    let row = el('div', 'knob knob-toggle');
    let label = el('label', 'knob-label', knob.label ?? knob.name);
    row.append(label);

    let input = el('input', 'knob-check');
    input.type    = 'checkbox';
    input.checked = !!knob.value;
    input.addEventListener('change', () => onChange(input.checked));
    resetOnDoubleClick(label, () => { input.checked = !!knob.value; onChange(input.checked); });

    row.append(input);
    return row;
}


// color knob (vec3 in 0..1):  [ label · native color swatch ]
function rgbToHex([r, g, b]){
    let h = (n) => Math.round(Math.max(0, Math.min(1, n)) * 255).toString(16).padStart(2, '0');
    return `#${h(r)}${h(g)}${h(b)}`;
}
function hexToRgb(hex){
    return [parseInt(hex.slice(1, 3), 16) / 255,
            parseInt(hex.slice(3, 5), 16) / 255,
            parseInt(hex.slice(5, 7), 16) / 255];
}
function colorPicker(knob, onChange){
    let row = el('div', 'knob');
    let label = el('label', 'knob-label', knob.label ?? knob.name);
    row.append(label);

    let input = el('input', 'knob-color');
    input.type  = 'color';
    input.value = rgbToHex(knob.value);
    input.addEventListener('input', () => onChange(hexToRgb(input.value)));
    resetOnDoubleClick(label, () => { input.value = rgbToHex(knob.value); onChange([...knob.value]); });

    row.append(input);
    return row;
}


// vec2 knob:  [ label · draggable 2D pad · value ]. Both axes share the knob's
// min/max; the pad's y runs bottom(min)->top(max).
function xyPad(knob, onChange){
    let row = el('div', 'knob knob-xy');
    let label = el('label', 'knob-label', knob.label ?? knob.name);
    row.append(label);

    let pad = el('div', 'knob-pad');
    let dot = el('div', 'knob-pad-dot');
    pad.append(dot);
    let readout = el('span', 'knob-value');

    let min = knob.min ?? 0, max = knob.max ?? 1, span = (max - min) || 1;
    let val = [knob.value[0], knob.value[1]];

    let place = () => {
        dot.style.left = `${((val[0] - min) / span) * 100}%`;
        dot.style.top  = `${(1 - (val[1] - min) / span) * 100}%`;
        readout.textContent = `${fmt(val[0])}, ${fmt(val[1])}`;
    };
    let setFromEvent = (e) => {
        let r = pad.getBoundingClientRect();
        let fx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
        let fy = Math.min(1, Math.max(0, (e.clientY - r.top)  / r.height));
        val = [min + fx * span, min + (1 - fy) * span];
        place();
        onChange([val[0], val[1]]);
    };

    let dragging = false;
    pad.addEventListener('mousedown', (e) => { dragging = true; setFromEvent(e); });
    window.addEventListener('mousemove', (e) => { if(dragging) setFromEvent(e); });
    window.addEventListener('mouseup',   ()  => { dragging = false; });

    resetOnDoubleClick(label, () => { val = [knob.value[0], knob.value[1]]; place(); onChange([val[0], val[1]]); });

    place();
    row.append(pad, readout);
    return row;
}


// the router: a knob's type -> its widget, mirroring the switch in knobs.js.
function control(knob, onChange){
    switch(knob.type){
        case 'bool':   return toggle(knob, onChange);
        case 'choice': return choice(knob, onChange);
        case 'color': return colorPicker(knob, onChange);
        case 'vec2':  return xyPad(knob, onChange);
        default:      return slider(knob, onChange);   // float, int
    }
}


//--- furniture: hand-written action widgets that aren't knobs ---

// a labelled action button
function button(label, action){
    let b = el('button', 'gui-btn', label);
    b.addEventListener('click', action);
    return b;
}

// a free-entry number field, fires onChange on commit (blur / enter).
// a cleared or non-numeric field restores the last good value instead of
// committing NaN.
function numberField(label, value, onChange){
    let row = el('div', 'knob knob-numrow');
    row.append(el('label', 'knob-label', label));

    let input = el('input', 'knob-num');
    input.type  = 'number';
    input.value = value;
    let lastGood = value;
    input.addEventListener('change', () => {
        let v = parseFloat(input.value);
        if(!Number.isFinite(v)){ input.value = lastGood; return; }
        lastGood = v;
        onChange(v);
    });

    row.append(input);
    return row;
}

// buttons side by side, sharing the row's width equally
function buttonRow(...buttons){
    let row = el('div', 'gui-btn-row');
    row.append(...buttons);
    return row;
}

// a row of segment buttons, one per option ([label, value]); clicking one calls
// onPick(value). row.mark(stateOf) restyles every button from stateOf(value):
// 'on', 'working', 'ready' or '' (see gui.css .gui-seg-btn).
function segmented(options, onPick){
    let row = el('div', 'gui-seg');
    let buttons = new Map();
    for(let [label, value] of options){
        let b = el('button', 'gui-seg-btn', label);
        b.addEventListener('click', () => onPick(value));
        row.append(b);
        buttons.set(value, b);
    }
    row.mark = (stateOf) => {
        for(let [value, b] of buttons){
            let state = stateOf(value);
            b.className = state ? `gui-seg-btn ${state}` : 'gui-seg-btn';
        }
    };
    return row;
}

// a dropdown. options is an array of [label, value] pairs; onChange receives
// the selected value (any type — the option's DOM value is its index, so null
// and floats survive). `value` preselects the matching option.
function select(label, options, value, onChange){
    let row = el('div', 'knob');
    row.append(el('label', 'knob-label', label));

    let sel = el('select', 'knob-select');
    options.forEach(([lab, val], i) => {
        let o = el('option', null, lab);
        o.value = String(i);
        if(val === value) o.selected = true;
        sel.append(o);
    });
    sel.addEventListener('change', () => onChange(options[parseInt(sel.value)][1]));

    row.append(sel);
    return row;
}

// choice knob: [ label · dropdown ] over its named options; the value handed
// to onChange is the option's NAME (knobs.js turns it into the uniform's int)
function choice(knob, onChange){
    let row = select(knob.label ?? knob.name, knob.options.map(o => [o.label ?? o.name, o.name]), knob.value, onChange);
    let sel = row.querySelector('select');
    resetOnDoubleClick(row.querySelector('.knob-label'), () => {
        sel.selectedIndex = knob.options.findIndex(o => o.name === knob.value);
        onChange(knob.value);
    });
    return row;
}

// grey out a knob row the current settings make meaningless (still readable,
// no longer touchable)
function setEnabled(row, on){
    row.classList.toggle('knob-disabled', !on);
}

// a small section heading inside a tab body
function section(title){
    return el('div', 'gui-section', title);
}

// a collapsible section: a clickable heading that shows/hides its body (closed
// by default). Returns the wrapper element; append children to its `.body`.
function collapsible(title){
    let wrap = el('div', 'gui-collapse');
    let head = el('div', 'gui-collapse-head');
    head.append(el('span', 'gui-collapse-arrow', '▸'), el('span', null, title));
    let body = el('div', 'gui-collapse-body');
    head.addEventListener('click', () => wrap.classList.toggle('open'));
    wrap.append(head, body);
    wrap.body = body;
    return wrap;
}


//(slider/colorPicker/xyPad are exported as public widget surface even though
//UI.js reaches them only through control())
export {el, control, slider, toggle, choice, colorPicker, xyPad, button, buttonRow, segmented, numberField, select, section, collapsible,
        setEnabled, isTypingTarget, fitAspect};
