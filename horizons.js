// Three views of the same globe. A draw at any scroll position is reversible.
// On a software GPU the same camera samples are served in short-GOP chapters.
function createHorizons(){
 const host=$('#horizon'),plane=$('.horizon-gl'),shade=$('.horizon-shade');
 const wake=()=>document.dispatchEvent(new Event('observeframe'));
 let gpu,chosen=false,source=null,layout='',lastKey='',lastVideo,epoch=0,anchor=0;
 let wheel=null,settled=0,lastPaint=-1;
 const tracks={};
 const limit=(x,n=1)=>Math.max(0,Math.min(x,n));
 const smooth=(a,b,x)=>{const t=limit((x-a)/(b-a));return t*t*(3-2*t)};
 const fail=()=>{plane.hidden=true;plane.classList.remove('exposed');gpu=null;lastKey='';wake()};
 function select(){
   if(chosen||!window.VisionHorizon)return;
   chosen=true;
   try{
    const gl=plane.getContext('webgl2',{alpha:false,depth:false,stencil:false,antialias:false,powerPreference:'high-performance'});
    const ext=gl&&gl.getExtension('WEBGL_debug_renderer_info');
    const name=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'';
    if(!gl||!gl.getExtension('EXT_color_buffer_float')||/swiftshader|llvmpipe|software|lavapipe/i.test(name)||navigator.connection?.saveData){fail();return}
    gpu=new VisionHorizon(plane);
    gpu.ready.then(wake,fail);
    plane.addEventListener('webglcontextlost',fail,{once:true});
   }catch(_){fail()}
 }
 function load(id){
   if(tracks[id])return tracks[id];
   const v=document.createElement('video'),path='media/earth-'+layout+'-'+id;
   v.preload='auto';v.muted=true;v.defaultMuted=true;v.playsInline=true;v.disablePictureInPicture=true;
   v.poster=(id==='drift'?'media/earth-'+layout+'-home':path+(id==='home'&&!motion.user?'-night':''))+'.webp';v.className='horizon-reel';
   v.loop=id==='drift';
   v.onloadeddata=v.onseeked=()=>{
     if(source===id&&tracks[id]===v&&!gpu?.loaded&&!v.seeking&&v.readyState>=2){
       if(id==='home'||Math.abs(v.currentTime-(v.goal||0))<.24)show(v)
     }
     wake();
   };
   v.onerror=()=>{if(lastVideo===v)releaseReel();v.hidden=true;wake()};
   v.src=path+'.mp4';v.setAttribute('aria-hidden','true');host.insertBefore(v,plane);tracks[id]=v;
   return v;
 }
 function show(v){
   if(v===lastVideo&&v.classList.contains('exposed'))return;
   if(lastVideo&&lastVideo!==v)lastVideo.pause();
   for(const other of Object.values(tracks))other.classList.toggle('exposed',other===v);
   lastVideo=v;
   if(source==='end'&&!v.hidden)host.classList.add('digital-ready');
 }
 function warm(id,w,h){
   if(gpu||navigator.connection?.saveData)return;
   const fmt=w/h<.872?'tall':w/h<1.48?'mid':'wide';
   if(!layout)layout=fmt;
   if(layout===fmt&&!tracks[id])load(id)
 }
 // The software path has two distinct clocks. During travel the browser
 // follows the camera reel. At rest the stars and cities keep moving in a
 // native loop, without repeatedly seeking the short-GOP scroll track.
 function turntable(){
   if(wheel||motion.quiet||navigator.connection?.saveData)return wheel;
   wheel=document.createElement('video');
   wheel.className='horizon-turn';wheel.setAttribute('aria-hidden','true');
   wheel.playsInline=true;wheel.loop=true;wheel.disablePictureInPicture=true;
   wheel.muted=wheel.defaultMuted=true;wheel.preload='auto';
   wheel.src='media/earth-turn.mp4';wheel.onloadeddata=wake;
   wheel.onerror=()=>{wheel.hidden=true};
   host.insertBefore(wheel,shade);
   return wheel
 }
 function stopSpin(){
   settled=0;
   if(!wheel)return;
   if(!wheel.paused)wheel.pause();
   if(wheel.style.opacity!=='0')wheel.style.opacity='0'
 }
 function spin(id,p,w,h,clock,speed,posX,posY,fit,origin){
   const end=id==='end';
   const k=end?smooth(.075,.18,p)*(1-smooth(.306,.485,p)):smooth(.399,.458,p)*(1-smooth(.548,.615,p));
   if(!k||motion.quiet||navigator.connection?.saveData)return stopSpin();
   if(Math.abs(speed)>.065&&!settled)return;
   if(!end&&Math.abs(speed)>.065)return stopSpin();
   const v=turntable();
   if(!v||v.hidden||v.readyState<2)return;
   if(!settled)settled=clock;
   // Reapply exactly the cover crop of the three recorded aspect ratios.
   const tall=layout==='tall',a=tall?780/1688:layout==='mid'?1232/1080:16/9;
   const H=Math.max(h,w/a),W=H*a,m=Math.min(a,1),t=Math.tan(Math.PI/9);
   const z=end?smooth(.285,1,p):0;
   const cx=W*(.5+(end&&!tall?.239*(1-z):0))+(w-W)*posX;
   const x=w*origin+(cx-w*origin)*fit;
   const hold=(tall?Math.min(1.07,a*.78):Math.min(.883,a*.496))*(.74+.26*smooth(0,.26,p));
   const radius=hold*Math.pow((tall?1.19:2.02)/hold,z);
   const cy=H*(.5+(end&&tall?.205:0)*(1-z)+(radius+.14)*.5*z)+(h-H)*posY;
   const y=h*.5+(cy-h*.5)*fit;
   const d=Math.hypot(1,1/(m*.854*t))*(1+.034*smooth(.422,.527,p)*(1-smooth(.553,.642,p)));
   const diam=end?radius:(1+.12*smooth(.553,.635,p))/(Math.sqrt(d*d-1)*t);
   const size=fit*H*diam/.742;
   v.style.width=size.toFixed(2)+'px';v.style.height=v.style.width;
   v.style.left=x.toFixed(2)+'px';v.style.top=y.toFixed(2)+'px';
   v.style.opacity=String(k*smooth(0,.22,clock-settled));
   startAmbient(v,true)
 }
 function releaseReel(){
   if(!lastVideo)return;
   lastVideo.pause();lastVideo.classList.remove('exposed');lastVideo=null;host.classList.remove('digital-ready')
 }
 function hide(){
   if(!source)return;
   host.style.visibility='hidden';source=null;releaseReel();stopSpin();
   for(const v of Object.values(tracks))v.pause()
 }
 function display(id,sec,w,h,dp,x,y,opacity,clock,force=false){
   if(opacity<.001){hide();return}
   select();
   const fmt=w/h<.872?'tall':w/h<1.48?'mid':'wide';
   if(layout!==fmt){
     for(const [k,v] of Object.entries(tracks)){v.onerror=null;v.pause();v.removeAttribute('src');v.load();v.remove();delete tracks[k]}
     releaseReel();layout=fmt;source=null;lastKey='';
   }
   if(source!==id){
     // On slow connections a previous reel can survive a jump to Method.
     // Only home and arc share an endpoint. A cold return starts from
     // its own digital poster and never exposes the physical limb.
     if(id==='end'||source==='end')releaseReel();
     source=id;host.dataset.act=id;host.style.visibility='visible';epoch=clock;stopSpin();
     host.style.backgroundImage='url(media/earth-'+fmt+'-'+id+(id==='home'&&!motion.user&&sec<2?'-night':'')+'.webp)';
     lastKey='';
   }
   host.style.opacity=String(opacity);
   // Carry the exposure of the dawn shot into the pullback. Match both
   // endpoints instead of swapping filters on the first scroll pixel.
   const wash=id==='arc'?smooth(0,.14,sec):1;
   const color=wash===1?'':'hue-rotate('+(66*(1-wash))+'deg) saturate('+(.67+.33*wash)+') brightness('+(.92+.14*wash)+') contrast('+(1.07+.02*wash)+') grayscale('+(.86*wash)+')';
   if(host.style.filter!==color)host.style.filter=color;
   // After the globe contracts, soften the outgoing particles before
   // they reach the edge of the projected canvas, in either orientation.
   const spill=id==='arc'?smooth(.401,.54,sec):0;
   const matte=spill?'radial-gradient(circle closest-side,#000 '+(151-70*spill)+'%,transparent '+(210-110*spill)+'%)':'';
   if(host.style.maskImage!==matte){
     host.style.webkitMaskImage=matte;
     host.style.maskImage=matte;
   }
   shade.style.opacity=id==='home'?String(limit((sec-1.6)/1.7)):id==='arc'?String(limit(1-sec*14)):String(limit((.54-sec)*5)*.68);
   if(id==='home')anchor=Math.max(0,sec-5.1);
   if(gpu?.loaded){
     releaseReel();stopSpin();
     const moving=motion.quiet?0:clock-epoch;
     const key=[id,sec.toFixed(4),w,h,x.toFixed(3),y.toFixed(3),moving.toFixed(3)].join('/');
     if(lastKey===key&&!force)return;
     if(id==='home'&&lastKey&&sec>5.1&&clock-lastPaint<.031&&!force&&!motion.quiet)return;
     lastPaint=clock;
     lastKey=key;
     try{
       const pr=Math.min(dp,Math.sqrt((id==='arc'?1728000:id==='home'?1728000:2100000)/(w*h)));
       gpu.clock=clock;gpu.anchor=anchor;gpu.elapsed=moving;
       gpu.paint(id,sec,w,h,pr,x*1.3,y*1.3);plane.hidden=false;
       plane.classList.add('exposed');
       host.dataset.mode='webgl';
       return;
     }catch(_){fail()}
   }
   // Begin on the real night side even on a cold cache. Never block the first
   // frame or the navigation on a shader compilation or a texture fetch.
   host.dataset.mode='film';
   const v=load(id),duration=id==='arc'?1/50:(fmt==='wide'?1/30:1/25);
   // Keep the stacked title clear of the header when a phone plate is
   // cropped to a portrait tablet. Ease back to the original camera in orbit.
   const lift=fmt==='tall'?limit((w/h-.55)/.215)*limit(id==='home'?1:id==='arc'?1-sec/.29:0):0;
   const crop=fmt==='tall'&&id==='end'?limit((w/h-.5)/.30)*(1-limit((sec-.34)/.53)):0;
   const posY=(50-19*lift+31*crop)/100;
   // Protect the right limb on 16:10 and square screens. During the final
   // push into the horizon the optical axis returns to the frame centre.
   const edge=fmt!=='tall'&&id==='end'?1-smooth(.285,.63,sec):0;
   const posX=.5+.5*edge;
   const aspect=fmt==='mid'?1232/1080:16/9;
   const origin=w/h<aspect?1:.739;
   const fit=1-edge*(1-Math.min(1,w/(aspect*h),16*h/(9*w)));
   if(id==='end'){
     v.style.transformOrigin=(origin*100)+'% 50%';
     v.style.transform='translate3d(0,0,0) scale('+fit.toFixed(5)+')'
   }
   const pos=(posX*100).toFixed(2)+'% '+(posY*100).toFixed(2)+'%';
   if(v.style.objectPosition!==pos){v.style.objectPosition=pos;host.style.backgroundPosition=pos}
   if(id==='home'&&!motion.quiet&&!navigator.connection?.saveData){
     if(sec>1.3)warm('drift',w,h);
     const drift=tracks.drift;
     if(sec>=5.1&&drift?.readyState>=2&&!drift.hidden){
       drift.style.objectPosition=pos;show(drift);startAmbient(drift,true);
       warm('arc',w,h);return
     }
   }
   // On systems without WebGL the return path is recorded in reverse
   // in the back half of the reel. A change of direction costs one jump,
   // not a stream of backward seeks on a codec that only decodes forward.
   const back=id==='end'&&v.duration>7.8||id==='arc'&&v.duration>4.7,now=performance.now();
   const total=(v.duration||({arc:2.4,home:3.2,end:4})[id]);
   const final=(back?total*.5:total)-duration;
   const at=limit(id==='home'?sec/5.1:id==='arc'?sec/.66:sec)*final;
   if(back){
     if(!v.reverse)v.extreme=Math.max(v.extreme??at,at);
     else v.extreme=Math.min(v.extreme??at,at);
     if((v.reverse?at-v.extreme:v.extreme-at)>.043){
       v.reverse=!v.reverse;v.extreme=at;
     }
   }
   const reverse=back&&v.reverse;
   const target=reverse?total-duration-at:at;
   const delta=target-(v.goal??target),elapsed=(now-(v.stamp??now))*.001;
   const speed=elapsed>0&&elapsed<.15&&delta>0?Math.min(4.8,delta/elapsed):0;
   v.goal=target;v.stamp=now;
   // Decode successive frames while rolling forward. Seek only on a large
   // jump, a reversal, or to settle precisely on the requested sample.
   const march=!motion.quiet&&id!=='home'&&speed>.10&&target<(reverse?total-2*duration:final-duration)&&delta<.45;
   if(v.readyState>=2&&!v.seeking&&Math.abs(v.currentTime-target)<.24)show(v);
   if(lastVideo&&lastVideo!==v)lastVideo.pause();
   if(v.readyState>=1&&!v.seeking){
     const play=id==='home'&&sec<5.045&&!motion.quiet&&!force;
     const gap=target-v.currentTime;
     const close=play?.145:march?(id==='arc'?.082:.16):duration*.53;
     if(march){
       const rate=Math.max(.38,Math.min(4,speed+gap*3.75));
       if(Math.abs(rate-v.playbackRate)>.24)v.playbackRate=rate
     }
     if(Math.abs(gap)>close)v.currentTime=target;
     if(play||march)startAmbient(v,true);else if(!v.paused)v.pause();
   }
   if(id!=='end'&&(!lastVideo||v.readyState>=2&&!v.seeking))show(v);
   if(id==='home'&&sec>.48&&!motion.user)warm('arc',w,h);
   if(id!=='home'){
     if(id==='arc'&&sec>.29&&sec<.552||id==='end'&&sec<.28)turntable();
     if(lastVideo===v)spin(id,sec,w,h,clock,elapsed>0?delta/elapsed:0,posX,posY,fit,origin)
   }
 }
 return {display,hide,warm,clear(){
   for(const v of Object.values(tracks))v.pause();
   stopSpin();if(tracks.drift?.readyState>=1)tracks.drift.currentTime=0;
   lastKey=''
 }};
}

// An equivalent, bounded sampler for browsers without accelerated WebGL.
// The readback is only 66 × 37 and occurs once as the last clip leaves.
function softwareTransfer(){
 const c=document.createElement('canvas'),u=c.getContext('2d',{willReadFrequently:true});
 c.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
 c.hidden=true;$('#horizon').before(c);
 let pool=null,last=-1,image;
 const nx=66,ny=37,rand=x=>((x*18789+8231)%18773)/18773;
 function sample(v){
   const f=document.createElement('canvas');f.width=nx;f.height=ny;
   const ctx=f.getContext('2d',{willReadFrequently:true});
   let data;
   if(v?.readyState>=2&&location.protocol!=='file:'){
     try{ctx.drawImage(v,0,0,nx,ny);data=ctx.getImageData(0,0,nx,ny).data}catch(_){}
   }
   const pts=[];
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
     const id=j*nx+i,r=rand(id*71+3),k=id*4,x=i/nx,y=j/ny,a=6.283*x+1.55*(y-.5)+r*.28;
     const light=data?(.30*data[k]+.55*data[k+1]+.15*data[k+2])/255:.54;
     const length=Math.sqrt(.14+.82*y);
     pts.push([x,y,(1-x)*.22+.12*r,length*Math.cos(a),length*Math.sin(a),.26*Math.sin(r*12+2*a),.59*Math.cos(8*r-a),.2+light*.81,r]);
   }
   return pts
 }
 return (video,lens,at,w,h)=>{
   const phase=(at+1.018)/.694;
   if(phase<=0||phase>=1){if(!c.hidden){c.hidden=true;pool=null;last=-1}return}
   if(!pool){pool=sample(video);c.hidden=false}
   const scale=Math.min(1,Math.sqrt(325000/(w*h)));
   const W=Math.round(w*scale),H=Math.round(h*scale);
   if(phase===last&&W===c.width&&H===c.height)return;
   last=phase;
   if(!image||c.width!==W||c.height!==H){c.width=W;c.height=H;image=u.createImageData(W,H)}
   const buffer=image.data;
   buffer.fill(0);
   const b=lens.getBoundingClientRect(),asp=w/h,tall=asp<.872;
   const cx=w*(tall?.5:.739),cy=h*(tall?.702:.5),rad=h*(tall?Math.min(1.07,asp*.78):Math.min(.883,asp*.496))*(.375+phase*.12);

   for(let i=0;i<pool.length;i++){
     const p=pool[i],q=clamp((phase-p[2])/.68);
     if(q<=0||q>=1)continue;
     const t=q*q*(3-2*q),pulse=Math.sin(t*Math.PI),depth=1-pulse*(.05+p[8]*.36);
     const x=cx+((b.left+b.width*p[0]-cx)*(1-t)+rad*(p[3]*t+p[5]*pulse))*depth;
     const y=cy+((b.top+b.height*p[1]-cy)*(1-t)+rad*(p[4]*t+p[6]*pulse))*depth;
     const X=(x*scale)|0,Y=(y*scale)|0;
     if(X<1||X>=W-1||Y<1||Y>=H-1)continue;
     const alpha=255*pulse*p[7];
     const warm=p[8]>.928,idx=4*(X+Y*W);
     const red=warm?255:161,green=warm?149:217,blue=warm?89:255;
     buffer[idx]=red;buffer[idx+1]=green;buffer[idx+2]=blue;buffer[idx+3]=alpha;
     if(p[8]>.62){
       buffer[idx+4]=red;buffer[idx+5]=green;buffer[idx+6]=blue;buffer[idx+7]=alpha*.72;
       buffer[idx+4*W]=red;buffer[idx+4*W+1]=green;buffer[idx+4*W+2]=blue;buffer[idx+4*W+3]=alpha*.72;
     }
   }
   u.putImageData(image,0,0)
 }
}
