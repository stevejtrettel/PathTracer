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


//Every value control returns a row. row.set(value) updates the display.
//Only a user edit calls onChange, so two controls can follow each other.
function knobRow({label, value}, onChange){
    const row = el('div', 'knob');
    row.label = el('span', 'knob-label', label);
    row.change = v => {
        row.set(v);
        onChange(v);
    };
    if(value !== undefined){
        row.label.title = 'Double-click to reset';
        row.label.addEventListener('dblclick', () => row.change(Array.isArray(value) ? [...value] : value));
    }
    row.append(row.label);
    return row;
}

//The same number input sits beside a slider and on its own in Render.
//Typing can be more precise than the slider step. Commit on blur or Enter.
function numberInput({label, min, max, type}, onChange){
    const input = el('input', 'knob-num');
    input.type = 'number';
    input.step = type === 'int' ? 1 : 'any';
    input.min = min;
    if(max !== undefined) input.max = max;
    input.setAttribute('aria-label', label);

    let current;
    input.set = value => {
        current = value;
        input.value = value;
    };
    input.addEventListener('focus', () => input.select());
    input.addEventListener('keydown', e => {
        if(e.key === 'Escape') input.value = current;
        if(e.key === 'Escape' || e.key === 'Enter') input.blur();
    });
    input.addEventListener('blur', () => {
        let value = input.valueAsNumber;
        if(!Number.isFinite(value)) value = current;
        if(type === 'int') value = Math.round(value);
        value = Math.max(min, Math.min(max ?? Infinity, value));
        input.value = value;
        if(value !== current) onChange(value);
    });
    return input;
}

function slider(knob, onChange){
    const {label, min, max, step, value} = knob;
    const row = knobRow({label, value}, onChange);
    const range = el('input', 'knob-range');
    range.type = 'range';
    range.min = min;
    range.max = max;
    range.step = step;
    range.setAttribute('aria-label', label);
    const number = numberInput(knob, row.change);
    number.classList.add('knob-value');

    row.set = v => {
        range.value = v;
        number.set(v);
        const fraction = (range.valueAsNumber - min) / (max - min);
        range.style.setProperty('--fill', (100 * fraction) + '%');
    };
    range.addEventListener('input', () => row.change(range.valueAsNumber));
    row.label.addEventListener('click', () => range.focus());

    //Leave the arrow keys to the camera. Use + and - for a focused slider.
    range.addEventListener('keydown', e => {
        if(e.ctrlKey || e.metaKey) return;
        if(e.key.startsWith('Arrow')) e.preventDefault();
        if(e.key === '=' || e.key === '+') range.stepUp();
        else if(e.key === '-' || e.key === '_') range.stepDown();
        else return;
        e.preventDefault();
        row.change(range.valueAsNumber);
    });

    row.append(range, number);
    row.set(value);
    return row;
}

function toggle({label, value}, onChange){
    const row = knobRow({label, value}, onChange);
    const input = el('input', 'knob-check');
    input.type = 'checkbox';
    input.setAttribute('aria-label', label);
    row.set = v => { input.checked = v; };
    input.addEventListener('change', () => row.change(input.checked));
    row.append(input);
    row.set(value);
    return row;
}

//The native picker takes hex. The shader takes three numbers in [0,1].
function colorPicker({label, value}, onChange){
    const row = knobRow({label, value}, onChange);
    const input = el('input', 'knob-color');
    input.type = 'color';
    input.setAttribute('aria-label', label);
    const code = el('span', 'knob-hex');
    row.set = rgb => {
        const hex = rgb.map(n => Math.round(Math.max(0, Math.min(1, n)) * 255).toString(16).padStart(2, '0'));
        input.value = '#' + hex.join('');
        code.textContent = input.value;
    };
    input.addEventListener('input', () => {
        const hex = input.value;
        row.change([1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255));
    });
    row.append(code, input);
    row.set(value);
    return row;
}

//Both axes share one range. The bottom left corner is (min, min).
function xyPad({label, min, max, value}, onChange){
    const row = knobRow({label, value}, onChange);
    row.classList.add('knob-xy');
    const pad = el('div', 'knob-pad');
    const dot = el('div', 'knob-pad-dot');
    const readout = el('span', 'knob-value');
    const span = max - min || 1;
    pad.append(dot);

    row.set = ([x, y]) => {
        dot.style.left = (100 * (x - min) / span) + '%';
        dot.style.top = (100 * (max - y) / span) + '%';
        readout.textContent = [x, y].map(n => Number(n.toFixed(3))).join(', ');
    };
    function drag(e){
        const rect = pad.getBoundingClientRect();
        const axis = t => min + span * Math.max(0, Math.min(1, t));
        row.change([axis((e.clientX - rect.left) / rect.width), axis((rect.bottom - e.clientY) / rect.height)]);
    }
    pad.addEventListener('pointerdown', e => {
        pad.setPointerCapture(e.pointerId);
        drag(e);
    });
    pad.addEventListener('pointermove', e => {
        if(pad.hasPointerCapture(e.pointerId)) drag(e);
    });

    row.append(pad, readout);
    row.set(value);
    return row;
}

function control(knob, onChange){
    if(knob.choices){
        const options = knob.choices.map((text, i) => [text, knob.min+i]);
        return select(knob.label, options, knob.value, onChange, knob.value);
    }
    switch(knob.type){
        case 'bool':  return toggle(knob, onChange);
        case 'color': return colorPicker(knob, onChange);
        case 'vec2':  return xyPad(knob, onChange);
        default:      return slider(knob, onChange);
    }
}

function numberField(label, value, onChange, min = 0){
    const row = knobRow({label}, onChange);
    const input = numberInput({label, min, type: 'int'}, row.change);
    row.set = input.set;
    row.append(input);
    row.set(value);
    return row;
}

//Options are [label, value] pairs. The value can even be null (fill window).
function select(label, options, value, onChange, resetValue){
    const row = knobRow({label, value: resetValue}, onChange);
    const menu = el('select', 'knob-select');
    menu.setAttribute('aria-label', label);
    row.set = v => { menu.selectedIndex = options.findIndex(([, option]) => option === v); };
    row.setOptions = (choices, selected) => {
        options = choices;
        menu.replaceChildren(...options.map(([text]) => el('option', null, text)));
        row.set(selected);
    };
    menu.addEventListener('change', () => row.change(options[menu.selectedIndex][1]));
    row.append(menu);
    row.setOptions(options, value);
    return row;
}

function button(label, action){
    const b = el('button', 'gui-btn', label);
    b.addEventListener('click', action);
    return b;
}

function section(title){
    return el('div', 'gui-section', title);
}

export {el, control, toggle, button, numberField, select, section};
