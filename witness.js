// Frame inspector, measured overlays and the source links from the film.
(()=>{
'use strict';
const {sin,cos,PI,max,min,abs}=Math, tau=2*PI;
// Several thousand short paths and gradients overlay one decoded image.
// Prefer a CPU backing store for those 2D paths. Compositing, video decoding
// and the globe keep their own accelerated resources.
const overlayContext=canvas=>canvas.getContext('2d',{willReadFrequently:true});
const surface=$('.player-evidence'),overlay=overlayContext(surface),toggle=$('.layers-toggle');
function bindStudy(n){
    clip.muted=clips[n].id!=='bridge';
    toggle.hidden=true;surface.hidden=true;
    $('.brief-tag').textContent=tr(tasks[n].title)+(clips[n].excerpt?tr('  ·  节选|  ·  Excerpt'):'');
  }
  // Each of the five chapters links to its corresponding release clip.
const lookup=$('.from-film');
const {fps,cuts:sourceShots,duration}=window.filmFrames;
const cuts=sourceShots.map(([first,name,frames])=>({
  first,frames,n:clips.findIndex(c=>c?.name===name)
}));
let presentTime=null,frameRequest=0,returnToFilm=false;
function sourceAtPause(){
 if(!cinema.open||!film.paused||film.seeking||film.ended||film.readyState<2)return null;
 // Never link a still-cached previous edition of the film to this edit.
 if(!Number.isFinite(film.duration)||abs(film.duration-duration)>.1)return null;
 const head=film.currentTime;
 const isRecent=presentTime!==null&&Math.abs(presentTime-head)<1.35/fps;
 const frame=isRecent?Math.round(presentTime*fps):Math.floor(head*fps+.00001);
 const cut=cuts.find(e=>frame>=e.first&&frame<e.first+e.frames.length);
 if(!cut||cut.n<0)return null;
 const f=cut.frames[frame-cut.first];
 return Number.isFinite(clips[cut.n].frames[f])?{n:cut.n,f}:null
}
function linkShot(){
 const match=sourceAtPause();
 lookup.hidden=!match;
 if(!match)return;
 const {n,f}=match;
 const still=!!clips[n].still;
 const labelText=tr(still?'比对卫星图|Compare landmarks':'逐帧看原片|Inspect footage');
 $('.from-film span').textContent=labelText;
 lookup.setAttribute('aria-label',labelText+' · '+tr(tasks[n].title)+(still?'':' · '+(f+1)));
 $('.from-film .mono').hidden=still;
 $('.from-film .mono').textContent=still?'':'F '+String(f+1).padStart(3,'0');
}
function monitor(){
 if(!film.requestVideoFrameCallback||frameRequest||!cinema.open)return;
 frameRequest=film.requestVideoFrameCallback((_,info)=>{
   frameRequest=0;
   if(!film.seeking)presentTime=info.mediaTime;
   if(film.paused)linkShot();else monitor()
 })
}
function resetSource(){
 if(frameRequest)film.cancelVideoFrameCallback?.(frameRequest);
 frameRequest=0;presentTime=null;lookup.hidden=true
}
film.addEventListener('emptied',resetSource);
film.addEventListener('play',()=>{lookup.hidden=true;monitor()});
film.addEventListener('seeking',()=>{resetSource();monitor()});
film.addEventListener('seeked',()=>{linkShot();monitor()});
film.addEventListener('pause',linkShot);
film.addEventListener('ended',linkShot);
cinema.addEventListener('close',()=>{resetSource();returnToFilm=false});
lookup.addEventListener('click',()=>{
 const match=sourceAtPause();
 if(!match)return;
 returnToFilm=true;
 cinema.focus({preventScroll:true});
 openTask(match.n,false,match.f)
});
function backToCut(){
 if(returnToFilm&&cinema.open&&!study.open){cinema.focus({preventScroll:true});returnToFilm=false}
}
study.addEventListener('close',backToCut);
// Legacy links open one source on demand. They add no scroll stops.
function priorStudy(){
 if(location.hash==='#showcase'||location.hash.startsWith('#case-')){
   const key=location.hash==='#showcase'?'reflection':location.hash.slice(6);
   const index=cyberCases.findIndex(x=>x.key===key);
   if(index>=0)window.exposures?.go(index,true);
   return;
 }
 if(['#board','#observation'].includes(location.hash)){
   const target=$(location.hash==='#board'?'#leaderboard':'#abilities');
   if(location.protocol!=='file:')history.replaceState(history.state,'','#'+target.id);
   target.scrollIntoView({behavior:'instant'});return;
 }

}
addEventListener('hashchange',priorStudy);
if(document.readyState==='complete')requestAnimationFrame(priorStudy);
else addEventListener('DOMContentLoaded',()=>requestAnimationFrame(priorStudy),{once:true});
window.witness={overlayContext,bindStudy};
})();
