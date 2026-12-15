//Small line drawings shared by the header and the render buttons.
const paths = {
    code: 'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
    lens: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M10 2.2l6 10 M2.6 8.5h11.3 M4.5 18.5l5.5-10 M14 21.8l-6-10 M21.4 15.5H10.1 M19.5 5.5l-5.5 10',
    controls: 'M4 7h4m4 0h8M4 17h9m4 0h3M8 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
    pause: 'M8 5v14 M16 5v14',
    play: 'M7 4l12 8-12 8z',
    reset: 'M4 4v6h6 M4 10a8 8 0 1 1 1 7',
    save: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
};

export function icon(name){
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(svg.namespaceURI, 'path');
    path.setAttribute('d', paths[name]);
    svg.append(path);
    return svg;
}
