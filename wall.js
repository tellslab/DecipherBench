// Play the precomposed wall as one native video. Its clock is independent
// of the camera, scroll direction and pointer; the page owns only visibility.
function createPrivacyWall(stream){
 'use strict';
 let visible=false;
 const sync=()=>startAmbient(stream,visible);
 const warm=new IntersectionObserver(entries=>{
   if(!entries.some(e=>e.isIntersecting)||motion.quiet)return;
   warm.disconnect();
   if(stream.readyState===0)stream.preload='auto'
 },{rootMargin:'85% 0px'});
 const view=new IntersectionObserver(entries=>{
   visible=entries[entries.length-1].isIntersecting;
   sync()
 },{rootMargin:'-1px 0px'});
 stream.muted=true;
 warm.observe(stream);view.observe(stream);
 document.addEventListener('motionchange',sync);
 window.addEventListener('pageshow',sync);
 window.addEventListener('pagehide',()=>stream.pause())
}
