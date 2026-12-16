// Choose infinity in the residual set, never at a tangency. Cycling through
// all four replacements converges to a nested gap with a periodic address.
const caps=[[1,1,1,1],[1,-1,-1,1],[-1,1,-1,1],[-1,-1,1,1]];
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const unit=a=>a.map(x=>x/Math.hypot(...a));
const chain=caps.slice();
for(let k=0;k<48;k++){
    const j=[0,1,0,1,0,1,2,3][k%8];
    chain[j]=chain[j].map((x,i)=>2*chain.reduce((s,v)=>s+v[i],0)-3*x);
}
const pole=unit(chain[3].slice(0,3));
const ex=unit([-pole[1],pole[0],0]);
const ey=pole.map((_,i)=>pole[(i+1)%3]*ex[(i+2)%3]-pole[(i+2)%3]*ex[(i+1)%3]);
// Substitute u=(2x ex + 2y ey + (r²-1)pole)/(1+r²) into each cap.
// Store bend times centre, bend and co-bend. All four transform linearly.
export const planeSeed=caps.map(c=>{
    const t=dot(pole,c);
    return [dot(ex,c),dot(ey,c),1-t,1+t].map(x=>x/Math.SQRT2);
});
