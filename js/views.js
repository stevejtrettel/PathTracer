// A view tells the sampler what to compute and the display how to read it.
// The numbers also appear in older scene settings as uDebugMode.
export const Quantity = { LIGHT: 0, ALBEDO: 1, NORMAL: 2, COLOR: 3 };

export const View = {
    RENDER:          {id: 0, label: 'Render',           quantity: Quantity.LIGHT},
    PREVIEW:         {id: 1, label: 'Lit Preview',      quantity: Quantity.LIGHT},
    ALBEDO:          {id: 6, label: 'Albedo',           quantity: Quantity.ALBEDO},
    NORMALS:         {id: 2, label: 'Normals',          quantity: Quantity.NORMAL},
    OPTICAL_PREVIEW: {id: 7, label: 'Optical Preview', quantity: Quantity.LIGHT},
    VISIBLE_ALBEDO:  {id: 8, label: 'Visible Albedo',  quantity: Quantity.ALBEDO},
    VISIBLE_NORMALS: {id: 9, label: 'Visible Normals', quantity: Quantity.NORMAL},
    FOCUS:           {id: 5, label: 'Focus Peaking',    quantity: Quantity.COLOR},
    HEATMAP:         {id: 3, label: 'Cost Heatmap',     quantity: Quantity.COLOR},
    DE_QUALITY:      {id: 4, label: 'DE Quality',       quantity: Quantity.COLOR},
};

export function savedView(id){
    return Object.values(View).find(view => view.id === id) ?? View.RENDER;
}
