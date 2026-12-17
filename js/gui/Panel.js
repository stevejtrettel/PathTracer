import './gui.css';
import {icon} from './icons.js';
import {isTypingTarget} from '../browser.js';
import {el, button} from './widgets.js';

const STORE = 'pt-gui';
function loadState(){
    try { return JSON.parse(localStorage.getItem(STORE)) || {}; }
    catch { return {}; }
}

// The header and render controls stay put. Only the active tab scrolls.
export default class Panel{
    constructor(title, meter, files){
        const saved = loadState();
        this.activeTab = saved.tab ?? 0;
        this.tabs = [];
        this.el = el('aside', 'gui');
        this.el.setAttribute('aria-label', 'Render controls');

        this.toggle = button('', () => this.setOpen(!this.open));
        this.toggle.className = 'gui-icon';
        this.toggle.append(icon('controls'));

        const header = el('header', 'gui-header');
        const name = el('strong', 'gui-name', title);
        name.title = title;
        this.help = el('button', 'gui-icon gui-help', '?');
        this.help.title = 'Keyboard and mouse shortcuts';
        this.help.setAttribute('aria-label', 'Help');
        header.append(icon('lens'), name);
        if(files) header.append(...sourceViewer(title, files));
        header.append(this.help, this.toggle);

        this.strip = el('nav', 'gui-tabs');
        this.content = el('div', 'gui-content');
        this.footer = el('footer', 'gui-footer');
        this.status = el('div', 'gui-status');
        this.samples = el('span', 'gui-samples');
        this.status.append(this.samples, meter);
        this.el.append(header, this.strip, this.content, this.status, this.footer);
        document.body.append(this.el);

        this.previousTab = 0;
        this.setOpen(saved.open ?? window.innerWidth >= 1024);
        window.addEventListener('keydown', e => {
            if(e.repeat || e.metaKey || e.ctrlKey || isTypingTarget(e.target)) return;
            if(e.key.toLowerCase() !== 'h') return;
            if(e.shiftKey || this.el.hidden) this.el.hidden = !this.el.hidden;
            else this.setOpen(!this.open);
        });
    }

    save(){
        try { localStorage.setItem(STORE, JSON.stringify({open: this.open, tab: this.activeTab})); }
        catch { /* storage is optional */ }
    }

    setOpen(open){
        this.open = open;
        this.el.classList.toggle('open', open);
        this.toggle.title = open ? 'Hide controls (H)' : 'Show controls (H)';
        this.toggle.setAttribute('aria-label', this.toggle.title);
        this.toggle.setAttribute('aria-expanded', open);
        this.save();
    }

    tab(title){
        const index = this.tabs.length;
        const body = el('section', 'gui-body');
        body.setAttribute('aria-label', title);
        const btn = title === 'Help' ? this.help : button(title, () => this.show(index));
        if(btn === this.help){
            btn.addEventListener('click', () => this.show(this.activeTab === index ? this.previousTab : index));
        } else {
            this.strip.append(btn);
        }
        this.content.append(body);
        this.tabs.push({body, btn});
        body.hidden = true;
        if(index === this.activeTab) this.show(index);
        return body;
    }

    show(index){
        this.activeTab = index;
        this.tabs.forEach(({body, btn}, i) => {
            body.hidden = i !== index;
            btn.setAttribute('aria-pressed', i === index);
            if(i === index && btn !== this.help) this.previousTab = i;
        });
        this.save();
    }
}

// A native dialog keeps focus in the reader and restores it on close.
function sourceViewer(title, files){
    const dialog = el('dialog', 'gui-source');
    dialog.setAttribute('aria-label', title + ' source');
    // Keep camera and render shortcuts out of the reader.
    dialog.addEventListener('keydown', e => e.stopPropagation());

    const bar = el('div', 'gui-tabs');
    const code = el('pre');
    code.tabIndex = 0;
    const names = Object.keys(files);
    const choices = names.map((name, i) => button(name, () => show(i)));
    function show(index){
        choices.forEach((choice, i) => choice.setAttribute('aria-pressed', i === index));
        code.textContent = files[names[index]];
        code.scrollTo(0, 0);
    }
    bar.append(...choices, button('Close', () => dialog.close()));
    dialog.append(bar, code);

    const open = button('', () => {
        show(0);
        dialog.showModal();
    });
    open.className = 'gui-icon';
    open.title = 'View source';
    open.setAttribute('aria-label', open.title);
    open.setAttribute('aria-haspopup', 'dialog');
    open.append(icon('code'));
    return [open, dialog];
}
