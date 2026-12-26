// A shared virtual camera for the 30 fps film and the scroll-driven site.
// The recording begins inside the aperture. Both views use the same lens.
function irisDolly(n){
 const s=(a,b,v)=>{const x=Math.min(1,Math.max(0,(v-a)/(b-a)));return x*x*(3-2*x)};
 const dive=Math.max(0,(n-165)/39);
 const zoom=1+.052*s(147,182,n)+2.06*dive**2.38+12.6*dive**5.32;
 const parallax=.12*s(170,201,n);
 const roll=.017*Math.sin((n-128)*.09)*s(122,163,n)-.116*s(174,207,n);
 return {zoom,parallax,roll}
}
if(typeof module!=='undefined')module.exports=irisDolly;
