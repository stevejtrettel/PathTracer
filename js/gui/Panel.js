//-------------------------------------------------
// PANEL
//-------------------------------------------------
// the panel: a button in the upper right that opens a set of tabs. it
// remembers which tab is showing and whether it is open.

import './gui.css';
import {el, isTypingTarget} from './widgets.js';


// open or closed, and which tab, remembered across reloads (the same for
// every scene)
const STORE = 'pt-gui';
function loadState(){
    try { return JSON.parse(localStorage.getItem(STORE)) || {}; }
    catch { return {}; }
}


class Panel{
    constructor(){
        this.el     = el('div', 'gui');
        this.toggle = el('button', 'gui-hamburger', '☰');
        this.panel  = el('div', 'gui-panel');
        this.strip  = el('div', 'gui-tabs');

        this.panel.append(this.strip);
        this.el.append(this.toggle, this.panel);
        document.body.append(this.el);

        this.tabs = [];

        //as it was left: open or closed now, the tab once it exists (tab())
        let saved = loadState();
        this.savedTab = saved.tab ?? 0;
        this.activeTab = this.savedTab;
        this.open = false;
        this.setOpen(saved.open ?? false);

        this.toggle.addEventListener('click', () => this.setOpen(!this.open));

        //H shows and hides the panel (not while typing in a field)
        window.addEventListener('keydown', (e) => {
            if(e.key !== 'h' && e.key !== 'H') return;
            if(isTypingTarget(document.activeElement)) return;
            this.setOpen(!this.open);
        });
    }

    //remember open or closed, and the tab
    save(){
        try { localStorage.setItem(STORE, JSON.stringify({open: this.open, tab: this.activeTab})); }
        catch { /* storage unavailable — persistence is best-effort */ }
    }

    setOpen(open){
        this.open = open;
        this.el.classList.toggle('open', open);
        this.save();
    }

    // add a tab; returns its empty body for the caller to fill
    tab(title){
        let btn  = el('button', 'gui-tab', title);
        let body = el('div', 'gui-body');

        btn.addEventListener('click', () => this.show(body, btn));
        this.strip.append(btn);
        this.panel.append(body);
        this.tabs.push({body, btn});

        //the first tab shows, until the remembered one is added
        let index = this.tabs.length - 1;
        if(index === 0) this.show(body, btn);
        if(index === this.savedTab) this.show(body, btn);
        return body;
    }

    show(body, btn){
        for(let t of this.tabs){
            let active = (t.body === body);
            t.body.classList.toggle('active', active);
            t.btn.classList.toggle('active', active);
        }
        this.activeTab = this.tabs.findIndex(t => t.body === body);
        this.save();
    }
}


export default Panel;
