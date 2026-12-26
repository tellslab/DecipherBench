// The seam leaves the space between WATCH and OUT and sweeps through the
// globe as it changes from a photograph to a set of observations.
function bindWatchHero(end,ctx){
 'use strict';
 const label=document.querySelector('.iris-lockup');
 function lettering(){
   if(!window.watchLockup||!label.clientWidth)return;
   const w=Math.min(2400,Math.round(label.clientWidth*Math.min(devicePixelRatio,3)));
   if(label.firstChild?.width!==w)label.replaceChildren(window.watchLockup(w))
 }
 new ResizeObserver(lettering).observe(label);
 window.addEventListener('load',lettering,{once:true});
 const world=document.querySelector('.universe');
 const ease=(a,b,x)=>{const q=clamp((x-a)/(b-a));return q*q*(3-2*q)};
 let lock,planet,lastCut='';
 function closing(k){
   if(!lock&&window.watchLockup&&k>-.45){
     lock=document.createElement('div');
     lock.className='watch-sign';lock.setAttribute('aria-hidden','true');
     const optic=document.createElement('span');
     lock.append(optic);
     const pair=document.createElement('div');
     pair.className='closing-pair';pair.setAttribute('aria-label','WATCH OUT | DecipherBench');
     pair.innerHTML='<i>|</i><strong>DecipherBench</strong>';
     pair.prepend(lock);end.prepend(pair);
     // Reset the raster at native resolution for crisp slanted edges
     // on both small displays and hi-DPI desktops.
     function redraw(){
       const pixels=Math.round(lock.clientWidth*Math.min(devicePixelRatio,3));
       if(pixels<1||lock.querySelector('canvas')?.width===pixels)return;
       lock.querySelector('canvas')?.remove();
       lock.prepend(window.watchLockup(pixels))
     }
     redraw();
     new ResizeObserver(redraw).observe(lock);
     if(!navigator.connection?.saveData){
       planet=document.createElement('video');
       planet.muted=planet.defaultMuted=planet.playsInline=planet.loop=planet.disablePictureInPicture=true;
       planet.preload='auto';planet.src='media/earth-turn.mp4';
       optic.append(planet)
     }
   }
   if(!lock)return;
   const progress=ease(.44,.90,k);
   if(k>.4){
     lock.style.setProperty('--iris-zoom',(1+.9*(1-progress)).toFixed(3));
     lock.style.setProperty('--settle',((1-progress)*.7).toFixed(3)+'em')
   }
   if(planet)startAmbient(planet,k>.41)
 }
 function sweep(w,h,home,orbit,clock){
   const u=ease(.014,.515,orbit),v=ease(.4,.625,orbit);
   const cut=(50-50*u).toFixed(2)+'%';
   if(cut!==lastCut){world.style.setProperty('--watch-cut',cut);lastCut=cut}
   if(motion.quiet||orbit>.63)return;
   const strength=ease(.38,2.25,home)*(1-v);
   if(strength<.001)return;
   const x=(.5-.5*u)*w;
   const top=h*(.122+.03*u);
   const foot=h*(.555+.366*u);
   const unit=Math.min(w,h);
   const run=clamp((home-1.3)/4);
   const y=top+(foot-top)*(.5+.5*Math.sin(clock*1.35-1.14))*(.3+.7*run);
   ctx.save();
   ctx.globalCompositeOperation='lighter';
   const beam=ctx.createLinearGradient(x,top,x,foot);
   beam.addColorStop(0,'#296fff00');beam.addColorStop(.14,'#49abff68');
   beam.addColorStop(.5,'#2b8fff50');beam.addColorStop(.82,'#73d5ff73');
   beam.addColorStop(1,'#429fff00');
   ctx.globalAlpha=strength*(.36+.62*u);
   ctx.fillStyle=beam;ctx.fillRect(x-.55,top,1.1,foot-top);
   const b=unit*(.048+.105*u);
   ctx.translate(x,y);ctx.scale(.083+.056*u,1);
   const spot=ctx.createRadialGradient(0,0,0,0,0,b);
   spot.addColorStop(0,'#cceaff');spot.addColorStop(.15,'#48acff80');spot.addColorStop(1,'#117aff00');
   ctx.fillStyle=spot;ctx.globalAlpha=strength*.84;ctx.fillRect(-b,-b,b*2,b*2);
   ctx.restore()
 }
 return {closing,sweep}
}
