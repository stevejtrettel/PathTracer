//-------------------------------------------------
// WIDGETS
//-------------------------------------------------
// the pieces the panel is built from. a widget knows nothing about the path
// tracer: it makes an element and calls onChange(newValue) when it is used.
// js/UI.js decides what onChange does (see `wire` there).
//
//   control(knob, onChange)     the right widget for a knob's type
//   slider / toggle / ...       the widgets themselves
//   button/numberField/select   for things that are not knobs
//   el(tag, cls, text)          short for createElement


// short for createElement: el('div', 'gui-body', 'text')
function el(tag, cls, text){
    let node = document.createElement(tag);
    if(cls)  node.className = cls;
    if(text != null) node.textContent = text;
    return node;
}


// is the user typing in a field? (then X, H and the camera keys are just letters)
function isTypingTarget(a){
    let tag = a && a.tagName;
    return tag === 'TEXTAREA' || tag === 'SELECT' ||
           (tag === 'INPUT' && (a.type === 'number' || a.type === 'text'));
}


// the largest {x,y} box of the given width/height that fits the window
// (null = the whole window)
function fitAspect(aspect){
    let w = window.innerWidth, h = window.innerHeight;
    if(aspect){
        if(w / h > aspect) w = Math.round(h * aspect);
        else               h = Math.round(w / aspect);
    }
    return {x: w, y: h};
}


// a slider's value as text: whole numbers plain, others to 3 decimals
function fmt(v){
    if(Number.isInteger(v)) return String(v);
    return String(Math.round(v * 1000) / 1000);
}


// double-click a knob's name: back to the value it started with
function resetOnDoubleClick(label, reset){
    label.title = 'double-click to reset';
    label.addEventListener('dblclick', reset);
}


// click a slider's name to select it, then = and - move it one step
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
        s.dispatchEvent(new Event('input'));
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

    //set a value by reset or by typing: kept exactly, within the range
    let min = parseFloat(input.min), max = parseFloat(input.max);
    let setValue = (v) => {
        v = Math.min(max, Math.max(min, knob.type === 'int' ? Math.round(v) : v));
        input.value = v;
        readout.textContent = fmt(v);
        onChange(v);
    };

    //clicking the name selects the slider for = and -
    installNudge();
    //a selected slider would also move on the arrow keys, which fly the
    //camera: stop the slider from answering them (the camera still does)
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
    let row = el('div', 'knob');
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


// the right widget for a knob's type
function control(knob, onChange){
    switch(knob.type){
        case 'bool':   return toggle(knob, onChange);
        case 'choice': return choice(knob, onChange);
        case 'color': return colorPicker(knob, onChange);
        case 'vec2':  return xyPad(knob, onChange);
        default:      return slider(knob, onChange);   // float, int
    }
}


//--- for things that are not knobs ---

// a labelled action button
function button(label, action){
    let b = el('button', 'gui-btn', label);
    b.addEventListener('click', action);
    return b;
}

// a number you type. onChange is called on Enter or on clicking away.
// something that is not a number puts the last good value back
function numberField(label, value, onChange){
    let row = el('div', 'knob');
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

// a dropdown. options is a list of [label, value] pairs, of any type;
// onChange gets the chosen value. `value` is the one selected to start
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

// choice knob: [ label · dropdown ]. onChange gets the option's name
function choice(knob, onChange){
    let row = select(knob.label ?? knob.name, knob.options.map(o => [o.label ?? o.name, o.name]), knob.value, onChange);
    let sel = row.querySelector('select');
    resetOnDoubleClick(row.querySelector('.knob-label'), () => {
        sel.selectedIndex = knob.options.findIndex(o => o.name === knob.value);
        onChange(knob.value);
    });
    return row;
}

// grey out a knob that means nothing right now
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


export {el, control, slider, toggle, choice, colorPicker, xyPad, button, numberField, select, section, collapsible,
        setEnabled, isTypingTarget, fitAspect};
