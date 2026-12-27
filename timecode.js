// Single cut list for both languages and the source-frame links on pause.
// Zero-based frames refer only to the anonymized release copies.
const releaseEdit=(()=>{
 const fps=30,duration=76;
 const first=10*fps,span=7*fps;
 const media=[['cornea',119],['field/contact',209],['field/location',179],['field/router',209],['field/bridge',179]];
 const from=i=>first+span*i;
 // The public edit leads with the walk. Inspection always refers to the
 // original anonymized release in aerial → court → walk order.
 const location={original:k=>(k+120)%180,story:f=>(f+60)%180};
 // In the bridge chapter the same 99 frames play twice. Inspecting
 // either pass must open the corresponding frame of the original clip.
 const bridge={first:80,count:99,start:from(4)-4};
 const replay=n=>Math.min(2*bridge.count-1,Math.max(0,n-bridge.start));
 const original=k=>bridge.first+k%bridge.count;
 const at=(i,n)=>{
   if(i===4)return original(replay(n));
   // Roll the cafe at native speed as the camera settles. At +32 frames
   // this meets the original edit, including the pause-to-source links.
   if(i===1&&n<from(i)+32)return Math.max(0,n-from(i)+1);
   // Reach the final composition as the next camera starts its sweep.
   if(i===1||i===3)return Math.round(media[i][1]*Math.max(0,Math.min(1,(n-from(i)-3)/183)));
   if(i===2)return location.original(Math.min(media[i][1],Math.max(0,n-from(i))));
   return Math.round(media[i][1]*Math.max(0,Math.min(1,(n-from(i)+8)/199)))
 };
 const cuts=media.map(([name],i)=>{
   const start=from(i)+9,stop=from(i)+178;
   return [start,name,Array.from({length:stop-start},(_,j)=>at(i,j+start))]
 });
 return {fps,duration,cuts,at,from,span,first,bridge,replay,original,location}
})();
if(typeof window!=='undefined')window.filmFrames=releaseEdit;
if(typeof module!=='undefined')module.exports=releaseEdit;
