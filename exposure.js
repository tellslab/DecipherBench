// Source clips are decoded only when the viewer approaches them.
// Registration uses the same camera transform as the underlying plate.
window.exposures=(()=>{
 const stage=$('.exposure-stage'),dark=$('.darkroom'),plate=$('.film-plane'),nav=$('.exposure-nav'),copy=$('.exposure-copy');
 const slider=$('#reel-seek'),track=$('.reel-track'),play=$('#reel-play'),control=$('.decode');
 const reg=$('#registration'),ctx=reg.getContext('2d'),cases=cyberCases;
 const blend=(a,b,k)=>a+(b-a)*k,ramp=(a,b,t)=>{const k=clamp((t-a)/(b-a));return k*k*(3-2*k)};
 const green='#5db6ff',cyan='#8cd6ff',white='#f2f8ff',TAU=Math.PI*2;
 let w,h,d,mobile,current=-1,frame=0,solved=false,reveal=0,age=0,elapsed=0,mark=0,phase=0;
 let behindIris=false,jump=false,departure=0;
 let activeBox=null;
 document.addEventListener('casejump',()=>{jump=true});
 let still=0,media=null,held=false,live=false,override=null,subject=null,lastFrame=null;
 const layers=new Map(),pin=cases[0].result; // supplied by the recorded test
 const wake=()=>document.dispatchEvent(new Event('observeframe'));
 const button=(a)=>{const el=document.createElement('button');el.type='button';a.append(el);return el};
 // One speaker from the iris through the five reveals. Keep the system
 // status and the agent's reply separate, including for screen readers.
 const persona=$('.iris-line .agent-reply'),core=$('.agent-core',persona);
 for(let i=0;i<16;i++){
   const ring=document.createElementNS('http://www.w3.org/2000/svg','ellipse');
   ring.setAttribute('rx',42-i*.45);ring.setAttribute('ry',19+i*.63);
   ring.setAttribute('transform','rotate('+(i*11.25)+')');
   ring.setAttribute('stroke',i%4===0?'#b8e4ff':i%2?'#62bcff':'#b8e4ff');
   ring.setAttribute('opacity',.46+i%4*.13);
   core.appendChild(ring)
 }
 const meter=$('.agent-meter',persona);
 for(let i=0;i<3;i++){
   const bar=document.createElement('i');
   bar.style.setProperty('--n',i);meter.appendChild(bar)
 }
 function reply(text,animate){
   const node=persona.cloneNode(true),words=$('.agent-words',node);
   words.removeAttribute('data-t');words.textContent=text;
   words.style.setProperty('--chars',Array.from(text).length);
   if(animate&&!motion.quiet)node.classList.add('responding');
   return node
 }
 const max=cases.length-1;
 let selected=0,eyeWatch=0;
 function go(i,instant=false,advance=false){
   const space=gallery.offsetHeight-stage.offsetHeight;
   if(!instant&&location.protocol!=='file:')history.replaceState(history.state,'','#case-'+cases[i].key);
   if(!window.drawFilm){
     selected=i;
     document.dispatchEvent(new Event('casejump'));
     if(!advance&&Math.abs(scrollY-gallery.offsetTop)>2){
       // The intro pins the stage above its normal position. Reset that
       // offset in the same frame as a direct jump, before a tap can scroll it.
       stage.style.transform='none';
       window.scrollTo({top:gallery.offsetTop,behavior:'instant'})
     }
     return
   }
   // A chapter chosen out of sequence is a direct navigation, not a tour
   // through every intermediate answer.
   instant=instant||current>=0&&Math.abs(i-current)>1;
   if(instant||motion.user)document.dispatchEvent(new Event('casejump'));
   const top=gallery.offsetTop+space*(clamp(i,max)+.08)/cases.length;
   window.scrollTo({top,behavior:instant||motion.user?'instant':'smooth'})
 }
 function sourcePath(item){
   const suffix=item.key==='bridge'?'-ab':item.key==='location'?'-story':'';
   return mediaSource(item.src)+suffix
 }
 function newPlate(i){
   if(layers.has(i))return layers.get(i);
   const id=cases[i].src,clip=id!==null&&clips[id];
   if(!clip)return null;
   const v=document.createElement(clip.still?'img':'video'),src=mediaSource(id);
   if(clip.still){v.alt='';v.src=src+'.webp';v.onload=wake}
   else{
     v.muted=v.defaultMuted=v.playsInline=v.loop=true;v.disablePictureInPicture=true;
     const pair=cases[i].key==='bridge',geo=cases[i].key==='location';
     const take=sourcePath(cases[i]);
     v.poster=take+'.webp';v.preload='auto';v.src=take+'.mp4';
     if(pair||geo||isPlate(cases[i])){
       v.loop=false;
       v.onended=()=>{
         if(media!==v)return;
         // Hold the last evidence frame until replay or reset.
         held=true;lastFrame=null;hush();sync();wake()
       }
     }
     v.onseeked=v.onloadeddata=wake;
     v.onloadedmetadata=()=>{
       // A paused release must show the same frame as its magnified crops.
       if((motion.user||departure>0)&&!v.currentTime)v.currentTime=.001;
       wake()
     };
     v.onplaying=()=>{
       if(media!==v||motion.quiet||!live||held||behindIris||departure>0){v.pause();return}
       if(!v.requestVideoFrameCallback||v.tick)return;
       const onFrame=(_,r)=>{
         v.tick=0;
         if(media!==v||v.paused)return;
         if(!v.seeking)lastFrame=r.mediaTime;
         v.tick=v.requestVideoFrameCallback(onFrame)
       };
       v.tick=v.requestVideoFrameCallback(onFrame)
     };
   }
   v.dataset.take=cases[i].key;
   layers.set(i,v);return v
 }
 // Only a click on this button may make a clip audible. A chapter change,
 // departure or a modal always returns the wall to its default silent state.
 const listen=$('.keys-hear',stage);
 const tape=window.filmFrames;
 const isPair=()=>subject?.key==='bridge';
 const isGeo=()=>subject?.key==='location';
 // Both authored plates have baked-in motion. Drive their result, frame
 // cursor, and viewer from a single clock, even while scrolling backward.
 const isPlate=(item=subject)=>item?.key==='contact'||item?.key==='router';
 const plateReveal=150,plateStill=197;
 let stillOnEntry=false;
 const limit=()=>isPair()?2*tape.bridge.count:clips[subject.src].frames.length;
 let hearing=false;
 function soundLabel(){
   listen.hidden=subject?.key!=='bridge';
   listen.setAttribute('aria-pressed',String(hearing));
   $('span',listen).textContent=tr(hearing?'停止试听|Stop audio':'听对比|Compare')
 }
 function hush(){
   if(!hearing)return;
   hearing=false;
   if(media)media.muted=true;
   soundLabel()
 }
 listen.onclick=()=>{
   if(hearing){hush();return}
   if(!live||subject?.key!=='bridge'||motion.blocked||departure)return;
   const v=media;
   if(motion.user){motion.user=false;updateMotion()}
   held=false;v.dataset.held='0';hearing=true;v.currentTime=0;lastFrame=null;
   v.muted=false;v.loop=false;soundLabel();
   v.play().catch(()=>{if(v===media)hush()});
   override=false;solve(false);sync();wake()
 };
 function start(i,joining){
   if(i===current)return;
   eyeWatch=0;
   hush();if(media?.pause)media.pause();
   current=i;subject=cases[i];frame=0;age=0;mark=0;held=false;override=null;lastFrame=null;solved=false;reveal=0;complete=false;beat=0;
   stillOnEntry=motion.user;
   reg.style.zIndex='1';
   media=newPlate(i);
   stage.dataset.key=subject.key;
   if(media.parentNode!==plate)plate.append(media);
   still=!media?.play;
   if(!still){
     if(!joining&&media.readyState>0)media.currentTime=0;
     slider.max=limit()-1
   }
   slider.hidden=play.hidden=!!still;
   track.style.setProperty('--point',0);
   paintCopy(!joining);
 }
 // Only publish the public text and mask lengths. No underlying values to
 // reveal by selecting text, disabling styles or slowing the animation down.
 function writeResult(node,caption){
   const parts=caption.split(/(•{2,})/u);
   node.replaceChildren(...parts.map(part=>{
     if(!part.startsWith('••'))return part;
     const band=document.createElement('span');
     band.className='redaction';
     band.style.setProperty('--units',part.length);
     band.setAttribute('role','img');
     band.setAttribute('aria-label',tr('已遮挡|Redacted'));
     band.textContent=part;
     return band
   }))
 }
 function paintCopy(animate=false){
   if(!subject)return;
   soundLabel();
   stage.toggleAttribute('data-solved',solved);
   $('.exposure-type').textContent=num(current+1)+'   /   '+subject.code;
   const ready=solved&&complete;
   const title=tr(ready?subject.found:subject.ask),headline=$('#lead');
   stage.toggleAttribute('data-impact',ready);
   if(ready){
     const [first,second]=title.split('\n');
     const status=document.createElement('span');
     status.className='device-state';status.textContent=first;
     headline.replaceChildren(status,reply(second,animate))
   }else{
     const punctuation=title.match(/[？。?.]$/)?.[0];
     headline.textContent=punctuation?title.slice(0,-1):title;
     if(punctuation){const el=document.createElement('em');el.textContent=punctuation;headline.append(el)}
   }
   $('#sublead').textContent=tr(ready?subject.note:subject.line);
   $('span',control).textContent=tr(solved?'返回观察|Reset view':subject.act);
   control.setAttribute('aria-pressed',String(solved));
   use(control,'right');
   receipt.setAttribute('aria-hidden',String(!ready));
   const showResult=current===0?solved:ready;
   if(current===0)finding.textContent=showResult?pin:'';
   else writeResult(finding,showResult?tr(subject.result):'');
   writeResult($('.receipt small'),showResult?tr(subject.tag):'');
   $('.receipt small').hidden=!subject.tag;
   receipt.style.opacity=solved&&!ready?'0':'';
   if(!complete)glyphs=null;
   Array.from(nav.children).forEach((el,i)=>{
      if(i===current)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');
   });
   if(animate&&!motion.quiet){
     for(const [i,node] of [headline,$('#sublead')].entries())node.animate([{opacity:0,transform:'translateY(15px)',filter:'blur(3px)'},{opacity:1,transform:'none',filter:'none'}],{duration:410,easing:'cubic-bezier(.2,.81,.26,1)',delay:i*52,fill:'backwards'})
   }
   sync()
 }
 function renderNav(){
   nav.replaceChildren();
   cases.forEach((q,i)=>{
     const el=button(nav),n=document.createElement('span');n.textContent=num(i+1);el.append(n,tr(q.name));el.onclick=()=>go(i)
   });paintCopy()
 }
 function solve(next){
   if(next===solved)return;
   eyeWatch=0;
   solved=next;mark=age;beat=0;
   complete=motion.user;
   paintCopy(!solved||complete);wake()
 }
 function sync(){
   if(!live||motion.quiet||held||departure)hush();
   const freeze=held||motion.user;
   use(play,freeze?'play':'pause');label(play,freeze?'播放原片|Play clip':'暂停原片|Pause clip');
   if(media?.play){
     media.dataset.held=held?'1':'0';
     startAmbient(media,live&&!behindIris&&!departure)
   }
 }
 function next(d){go((current+d+cases.length)%cases.length)}
 $('#reel-before').onclick=()=>next(-1);$('#reel-after').onclick=()=>next(1);
 control.onclick=()=>{
   if(solved)hush();
   if(isPlate()){
     // With motion enabled, show the evidence leading up to the answer.
     // A paused viewer sees the same result on a single selected frame.
     const skip=!solved&&(held||motion.user);
     lastFrame=null;age=0;
     media.currentTime=solved?0:skip?plateStill/30+.001:Math.max(3.35,media.currentTime);
     held=skip;
     stillOnEntry=false;
     solve(skip);sync();wake();return
   }
   if((isPair()||isGeo())&&solved){
     media.currentTime=0;lastFrame=null;age=0;held=false
   }
   // If the viewer paused on the walking shot, play the evidence before
   // the answer. Reduced motion switches directly to the registered still.
   if(isGeo()&&!solved&&held&&!motion.user)held=false;
   const next=!solved;
   override=isGeo()&&!next?null:next;solve(next)
 };
 slider.oninput=()=>{
   if(still)return;
   hush();held=true;media.pause();lastFrame=null;
   const n=+slider.value;
   frame=isGeo()?tape.location.original(n):isPair()?tape.original(n):n;
   media.currentTime=(isPair()||isGeo()?n/30:clips[subject.src].frames[n])+.001;
   if(isGeo()){override=null;solve(n>=136)}
   if(isPlate()){stillOnEntry=false;solve(n>=plateReveal)}
   sync();wake()
 };
 play.onclick=()=>{
   if((isPair()||isGeo()||isPlate())&&media.ended){media.currentTime=0;lastFrame=null;age=0;override=isPair()?false:null;solve(false)}
   if(isPlate())stillOnEntry=false;
   if(motion.user){held=false;motion.user=false;updateMotion()}
   else held=!held;
   sync();wake()
 };
 let swipe=null;
 stage.addEventListener('touchstart',e=>{swipe=e.touches.length===1&&!e.target.closest('.deck')?e.touches[0]:null},{passive:true});
 stage.addEventListener('touchend',e=>{
   if(!swipe)return;const dx=e.changedTouches[0].clientX-swipe.clientX,dy=e.changedTouches[0].clientY-swipe.clientY;
   if(Math.abs(dx)>62&&Math.abs(dx)>1.45*Math.abs(dy))next(dx<0?1:-1);
   swipe=null
 },{passive:true});
 document.addEventListener('translated',renderNav);
 document.addEventListener('motionchange',sync);
 document.addEventListener('keydown',e=>{
   if(e.defaultPrevented||motion.blocked||e.altKey||e.metaKey||e.ctrlKey||!live||stage.inert||e.target.closest('input,select,textarea,[role=tablist]'))return;
   const y=stage.getBoundingClientRect().top;
   if(Math.abs(y)>h*.35)return;
   if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();next(e.key==='ArrowLeft'?-1:1)}
   if(e.code==='Space'&&!still&&!e.target.closest('button,a')){e.preventDefault();play.click()}
 });
 function resize(){
   glyphs=null;w=stage.clientWidth;h=stage.clientHeight;
   d=Math.min(devicePixelRatio,1.6,Math.sqrt(2300000/(w*h)));
   reg.width=Math.round(w*d);reg.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);
   mobile=matchMedia('(max-aspect-ratio:11/10),(max-width:740px) and (min-height:541px)').matches
 }
 function line(a,b,c,e,color,l=1){
   ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,e);ctx.strokeStyle=color;ctx.lineWidth=l;ctx.stroke()
 }
 function ring(x,y,r,a,b,color,l=1){
   ctx.beginPath();ctx.arc(x,y,r,a,b);ctx.strokeStyle=color;ctx.lineWidth=l;ctx.stroke()
 }
 function dot(x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()}
 // The artwork samples a typeset prop PIN only. No image data is read from the video.
 const receipt=$('.receipt'),finding=$('.finding');
 const noise=n=>{const v=Math.sin(n*114.193+3.21)*39721.43;return v-Math.floor(v)};
 let glyphs=null,complete=false,beat=0;
 function typeset(){
   const g=getComputedStyle(finding),size=parseFloat(g.fontSize);
   const cw=finding.offsetWidth/6,ch=finding.offsetHeight;
   const paper=document.createElement('canvas');
   paper.width=100;paper.height=120;
   const c=paper.getContext('2d',{willReadFrequently:true});
   c.font='400 100px '+g.fontFamily;c.textAlign='center';
   const x0=receipt.offsetLeft+finding.offsetLeft+cw*.5-parseFloat(g.letterSpacing||0)/2;
   const y0=receipt.offsetTop+finding.offsetTop+ch*.5;
   return Array.from(pin,(letter,index)=>{
     c.clearRect(0,0,100,120);c.fillText(letter,50,95);
     const mask=c.getImageData(0,0,100,120).data,points=[];
     for(let j=0;j<120;j+=3)for(let i=0;i<100;i+=3){
       if(mask[(j*100+i)*4+3]<110)continue;
       const n=index*15000+j*100+i;
       points.push([(i-50)*size/100,(j-60)*size/100,noise(n),noise(n+1),noise(n+2)])
     }
     return {x:x0+cw*index,y:y0,points,size}
   })
 }
 function pulse(x,y,r,tint){
   const glow=ctx.createRadialGradient(x,y,0,x,y,r);
   glow.addColorStop(0,tint+'90');glow.addColorStop(1,tint+'00');
   ctx.fillStyle=glow;ctx.fillRect(x-r,y-r,r*2,r*2)
 }
 function spill(x,y,r){
   if(!solved||motion.user)return;
   glyphs??=typeset();
   ctx.save();ctx.globalCompositeOperation='lighter';
   for(const [j,g] of glyphs.entries()){
     const t=beat-j*.085;
     if(t<.12)continue;
     const sx=x+r*(j-2.5)*.133,sy=y+r*(.02+.13*Math.cos(j*1.9));
     const dx=g.x-sx,dy=g.y-sy;
     const arc=(j-2.5)*r*.088,dy0=r*(.22+.052*j);
     const pathPoint=(u)=>{
       const inv=1-u,b=inv*u*3;
       return [sx+u*u*(3-2*u)*dx+arc*b,sy+u*u*(3-2*u)*dy+b*(inv*dy0-u*g.size*.66)]
     };
     ctx.globalAlpha=ramp(.12,.55,t)*(.48-.35*ramp(1,1.55,t));
     ctx.beginPath();ctx.moveTo(sx,sy);ctx.bezierCurveTo(sx+arc,sy+dy0,g.x+arc,g.y-g.size*.66,g.x,g.y);
     ctx.lineWidth=.82;ctx.strokeStyle=green;ctx.stroke();
     const [ax,ay]=pathPoint((elapsed*.41+j*.11)%1);
     if(beat>1.6){ctx.globalAlpha=.58;dot(ax,ay,1.45,green)}
     if(beat>2.09||complete)continue;
     ctx.globalAlpha=ramp(.13,.27,t)*(1-ramp(.7,1.4,t));
     pulse(sx,sy,r*.127,green);dot(sx,sy,2,white);
     const [lx,ly]=pathPoint(ramp(.33,1.03,t));pulse(lx,ly,g.size*.44,green);
     ctx.globalAlpha=.8*(1-ramp(1.32,1.65,t));
     dot(lx,ly,1.72,white);
     for(const [a,b,c,e,f] of g.points){
       const z=t-.14-c*.49;
       if(z<=0)continue;
       const u=ramp(0,.71,z),s=Math.sin(Math.PI*u),spread=r*.102*(s+.2*(1-u));
       const [ox,oy]=pathPoint(u);
       const px=ox+u*a+spread*(e-.5)*1.94,py=oy+u*b+spread*(f-.5);
       ctx.globalAlpha=(.48+.49*f)*ramp(0,.12,z)*(1-ramp(1.76,2.07,beat));
       ctx.fillStyle=c>.28?green:white;
       const h=Math.max(1.16,g.size*.028)*(1+.55*e);
       ctx.fillRect(px-h/2,py-h/2,h,h+s*2.9)
     }
   }
   ctx.restore()
 }
 const iris=window.corneaShot.centers;
 function scanPair(x,y,X,Y,r,u){
   if(u<=0)return;
   ctx.save();
   ctx.globalAlpha=u;
   const s=motion.quiet?.5:Math.sin(age*3)*.5+.5;
   for(const [cx,cy] of [[x,y],[X,Y]]){
     const a=elapsed*.36;
     ring(cx,cy,r,a,a+TAU,'#c8e9ff66');
     for(const q of [0,1,2,3]){
       const t=q*TAU/4+a;
       ring(cx,cy,r+4,t,t+.36,q%2?cyan:green,1.6);
     }
     line(cx-r*.6,cy+(s-.5)*r,cx+r*.6,cy+(s-.5)*r,'#b8e4ff7a');
   }
   line(x+r,y,X-r,Y,'#a2eafe5a');
   const p=blend(x+r,X-r,s);
   dot(p,blend(y,Y,s),2.1,green);
   ctx.restore()
 }
 function reflection(x,y,W){
   const r=Math.min(W*.065,h*(mobile?.132:.247)),sweep=Math.sin(elapsed*1.42)*r*.96;
   ctx.save();ctx.translate(x,y);
   for(let i=0;i<100;i++){
     const a=i*TAU/100+elapsed*.027,j=i%10===0?12:i%5===0?7:3;
     const X=Math.cos(a),Y=Math.sin(a);
     line(X*(r+6),Y*(r+6),X*(r+6+j),Y*(r+6+j),i%10?'#e8f5ff80':green,i%10?.68:1.6);
   }
   ring(0,0,r,0,TAU,'#e8f5ff75');
   for(let i=0;i<4;i++){
     const a=i*Math.PI/2+.15;
     ring(0,0,r+3,a,a+.32,green,2);
     const t=i*TAU/4-elapsed*.23;
     ring(0,0,r*.77,t,t+.3,'#8cd6ffb0')
   }
   const u=elapsed*.42,v=elapsed*-.81;
   ring(0,0,r+19,u,u+1.2,'#c8e9ffad');dot((r+19)*Math.cos(u),(r+19)*Math.sin(u),2,green);
   ring(0,0,r*.94,v,v+.8,green,2);
   ctx.save();ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.clip();
   const grad=ctx.createLinearGradient(0,sweep-r*.42,0,sweep);grad.addColorStop(0,'#8cd6ff00');grad.addColorStop(1,'#8cd6ff32');
   ctx.fillStyle=grad;ctx.fillRect(-r,sweep-r*.42,r*2,r*.42);line(-r,sweep,r,sweep,'#b8e4ffcc');
   ctx.restore();
   ctx.restore();
   spill(x,y,r)
 }
 // Only the part of the real source behind the pupil is visible. The edge
 // expands past all four corners before the digital plane leaves the scene.
 const deck=$('.deck',stage);
 const camera=createCaseCamera(stage,plate,reg,deck);
 function plane(i){
   if(i===current)return activeBox;
   const v=newPlate(i),src=clips[cases[i].src];
   if(v.parentNode!==plate)plate.append(v);
   const frame=src.still?0:frameAt(v.currentTime||0,cases[i].src);
   return {i,v,frame,lens:cases[i].key==='bridge'?bridgeLens[Math.min(197,Math.floor((v.currentTime||0)*30))]:null,X:0,Y:0,W:w,H:w/src.aspect,active:false}
 }
 function register(X,Y,W,H){
   activeBox={i:current,v:media,frame,X,Y,W,H,active:true}
 }
 const softMask=CSS.supports('mask-image','radial-gradient(black,transparent)')||
   CSS.supports('-webkit-mask-image','radial-gradient(black,transparent)');
 function aperture(shot){
   if(!shot){
     if(!stage.hasAttribute('data-dive'))return;
     stage.removeAttribute('data-dive');
     stage.style.maskImage=stage.style.webkitMaskImage=stage.style.clipPath='';
     stage.style.removeProperty('--pull');deck.style.opacity='';
     return
   }
   stage.dataset.dive=shot.progress.toFixed(4);
   stage.style.setProperty('--pull',shot.pull.toFixed(4));
   deck.style.opacity=shot.titles;
   if(shot.covered){
     stage.style.maskImage=stage.style.webkitMaskImage=stage.style.clipPath='';
   }else if(shot.light>0){
     const center=shot.x.toFixed(2)+'px '+shot.y.toFixed(2)+'px';
     const shape='circle '+shot.radius.toFixed(2)+'px at '+center;
     if(softMask){
       const mask='radial-gradient('+shape+',#000 77%,#000e 85%,#0006 95%,transparent 103%)';
       stage.style.webkitMaskImage=mask;stage.style.maskImage=mask;
     }else stage.style.clipPath='circle('+shot.radius.toFixed(2)+'px at '+center+')'
   }
 }
 function rim(shot){
   if(shot.covered)return;
   const {x,y,radius:r}=shot;
   const glow=ctx.createRadialGradient(x,y,r*.46,x,y,r*1.04);
   glow.addColorStop(0,'#5db6ff00');glow.addColorStop(.66,'#5faaff22');
   glow.addColorStop(.90,'#5db6ff4c');glow.addColorStop(1,'#79c8ff00');
   ctx.save();ctx.globalCompositeOperation='lighter';
   ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);ctx.restore()
 }
 // Transform the same decoded element from the first glimpse of the cornea
 // to the interactive case. Pin the screen-right iris to the optical axis
 // before widening into the existing two-eye registration coordinates.
 function enterReflection(shot,ratio,natural,cx,cy,lx,ly,rx,ry,focus){
   const {n,pull,x,y}=shot;
   const hold=focus*ramp(220,236,n);
   const width=natural*(1+(mobile?3.31:3.58)*hold*hold);
   const targetX=cx+width*(rx-lx)*.5*(1-hold);
   const targetY=cy+width/ratio*(ry-ly)*.5*(1-hold);
   const wide=Math.min(w*5.05,Math.max(w*2.38,h*2.08));
   const near=blend(Math.min(w,h)*1.69,wide,ramp(183,205,n));
   const size=Math.exp(blend(Math.log(near),Math.log(width),pull));
   const pan=pull*(1+.30*(1-pull));
   const U=blend(x,targetX,pan),V=blend(y,targetY,pull);
   const roll=-.11345*ramp(174,207,n)*(1-pull);
   const scale=size/natural;
   media.style.width=natural+'px';media.style.height=natural/ratio+'px';
   media.style.transform='translate3d('+U+'px,'+V+'px,0) rotate('+roll+'rad) scale('+scale+') translate3d('+(-rx*100)+'%,'+(-ry*100)+'%,0)';
   rim(shot);
   if(shot.scan>0){
     const a=(lx-rx)*size,b=(ly-ry)*size/ratio;
     const cross=ramp(.03,.48,hold);
     scanPair(U+a*Math.cos(roll)-b*Math.sin(roll),V+a*Math.sin(roll)+b*Math.cos(roll),U,V,size*.067,shot.scan*(1-cross));
     if(cross>0){
       ctx.save();ctx.globalAlpha=cross*shot.scan;reflection(U,V,size);ctx.restore()
     }
   }
 }
 function draw(shot){
   // Once the photograph is fully behind the dial, its projected geometry is
   // stationary. Keep the active box but skip painting the covered plate.
   if(departure>=.36&&activeBox?.contact&&activeBox.exitWidth===w&&activeBox.exitHeight===h)return;
   const q=reveal*reveal*(3-2*reveal);
   const center=w*(mobile?.5:.692),height=h*((mobile?.241:.434)-(current===0?q*(mobile?.022:.017):0));
   ctx.clearRect(0,0,w,h);
   const src=clips[subject.src],ratio=src.aspect;
   const t=still?0:((!media.paused&&!media.seeking?lastFrame:null)??media.currentTime??0);
   const nativeFrame=isPair()||isGeo()?Math.max(0,Math.min(limit()-1,Math.floor(t*30+.0001))):frameAt(t,subject.src);
   frame=isPair()?tape.original(nativeFrame):isGeo()?tape.location.original(nativeFrame):nativeFrame;
   const position=nativeFrame/Math.max(1,limit()-1);
   if(!still){
     track.style.setProperty('--point',position.toFixed(4));
     slider.value=String(nativeFrame);
     const pass=isPair()?(nativeFrame>=tape.bridge.count?'B  ':'A  '):'';
     const displayed=(isGeo()?nativeFrame:frame)+1;
     slider.setAttribute('aria-valuetext',pass+tr('第 '+displayed+' 帧|Frame '+displayed));
     $('#reel-time').textContent=(pass||'F ')+String(displayed).padStart(3,'0')+' / '+src.frames.length
   }
   if(current!==0){
     const box=recordReports.layout(current,w,h,mobile,ratio,q);
     if(current===max&&departure){
       // The plate and its traced edges approach the same centre of projection.
       const scale=1+.105*ramp(0,.36,departure);
       box.X=(box.X-w*.67)*scale+w*.67;box.Y=(box.Y-h*(mobile?.22:.4))*scale+h*(mobile?.22:.4);
       box.W*=scale;box.H*=scale
     }
     const {X,Y,W,H}=box;
     media.style.width=W+'px';media.style.height=H+'px';
     media.style.transform='translate3d('+X+'px,'+Y+'px,0)';
     register(X,Y,W,H);
     if(isGeo())activeBox.story=nativeFrame;
     if(isPair()){
       activeBox.filtered=nativeFrame>=tape.bridge.count;
       activeBox.lens=bridgeLens[nativeFrame]
     }
     recordReports.paint(ctx,activeBox,{w,h,mobile,q,elapsed,age,beat,solved,quiet:motion.user,departure});
     if(departure>=.36){activeBox.exitWidth=w;activeBox.exitHeight=h}
     return
   }
   const [lx,ly,rx,ry]=iris[frame];
   const focus=Math.max(q,motion.user?0:ramp(1.12,2.63,age)*.54);
   const x=blend((lx+rx)/2,rx,focus),y=blend((ly+ry)/2,ry,focus);
   const natural=mobile?w*1.14:Math.min(w*.669,h*1.36);
   if(shot){
     enterReflection(shot,ratio,natural,center,height,lx,ly,rx,ry,focus);return
   }
   const W=natural*(1+(mobile?3.31:3.58)*focus*focus),H=W/ratio;
   const X=center-W*x,Y=height-H*y;
   media.style.width=W+'px';media.style.height=H+'px';
   media.style.transform='translate3d('+X+'px,'+Y+'px,0)';
   const cross=ramp(.03,.48,focus);
   scanPair(X+lx*W,Y+ly*H,X+rx*W,Y+ry*H,W*.067,1-cross);
   if(cross>0){
     ctx.save();ctx.globalAlpha=cross;reflection(X+rx*W,Y+ry*H,W);ctx.restore()
   }
   register(X,Y,W,H);
   if(cross>.33)recordReports.paint(ctx,activeBox,{w,h,mobile,q,elapsed,age,beat,solved,quiet:motion.user})
 }
 function update(f,dt,visibility,clock,shot=null,travel=0){
   aperture(shot);
   // Keep the last decoded frame, including a frame chosen by the viewer.
   // The former loop could restart while the attached traces were in flight.
   const changing=!!travel!==!!departure;
   departure=travel;
   const active=shot||travel||f>=-.155&&f<=1.14;
   if(!active){
     jump=true;
     if(live){live=false;sync()}return
   }
   // Only the export timeline advances the five cases with scroll position.
   const raw=window.drawFilm?clamp((travel?1:f)*cases.length,cases.length-.00001):selected+.08;
   if(travel)jump=true;
   if(hearing&&(raw<4||visibility<.9||travel))hush();
   const chapter=camera.follow(raw,dt,jump||!!shot||motion.user||!live);
   jump=false;
   const pass=!window.drawFilm||motion.user||shot?null:camera.section(chapter);
   const i=pass?pass.k+Number(pass.t>=.5):Math.floor(chapter);
   phase=clamp(chapter-i);
   if(!pass||stage.dataset.join!==String(pass.k))camera.reset();
   // Prime the clip as the globe digitizes. Leave the source clock parked
   // until the pull-back starts so a long look at the blue iris costs no footage.
   const park=i===0&&(!visibility||shot&&shot.n<210);
   const resync=!!park!==behindIris||changing;
   behindIris=!!park;
   if(current!==i)start(i,!!pass);
   // Keep decoded nodes attached throughout the handoff, in either direction.
   if(plate.children.length>1){
     for(const v of Array.from(plate.children))
       if(pass?v!==layers.get(pass.k)&&v!==layers.get(pass.k+1):v!==media){
         v.remove();
         if(v.loop===false&&v.readyState>0)v.currentTime=0
       }
   }
   if(resync&&live)sync();
   if(behindIris){age=0;override=null;reveal=0}

   if(!live){live=true;sync()}
   // Count only visible, playing time for the first shot and its reveal.
   // Advance directly to the next case without moving the viewport.
   if(i===0&&!window.drawFilm&&!behindIris&&!shot&&!stage.inert&&Math.abs(f)<.26&&
      !motion.quiet&&!held&&!media.paused){
     if(!solved||complete)eyeWatch+=dt;
     if(!solved&&override===null&&eyeWatch>=3.6)override=true;
     if(solved&&complete&&eyeWatch>=2.9){go(1,false,true);return}
   }
   if(!motion.user){if(!behindIris&&!shot)age+=dt;elapsed=clock}
   if(window.drawFilm&&!navigator.connection?.saveData){
     if(phase>.34&&i<max)newPlate(i+1);
     if(phase<.21&&i>0)newPlate(i-1)
   }
   if(hearing&&isPair()&&media.currentTime>=tape.bridge.count/30)override=true;
   // In the location story the camera clock owns the order, even when
   // the visitor has already scrolled deep into the chapter.
   const tracing=isGeo()&&!motion.user;
   const screenTime=tracing?(window.drawFilm?window.stamp-tape.from(2)/tape.fps:media.currentTime):0;
   if(isPlate()){
     // The film worker seeks its media elements after this update. Read
     // the same cut list now to keep the text on the highlighted frame.
     const plateFrame=window.drawFilm?tape.at(i,Math.round(window.stamp*tape.fps)):
       frameAt((media.paused||media.seeking?null:lastFrame)??media.currentTime,subject.src);
     // Reduced-motion visitors can scroll from the first frame to the
     // conclusion. Pausing an already playing plate must keep its time.
     if(!motion.user)stillOnEntry=false;
     const parked=stillOnEntry&&!held;
     const show=parked?phase>.41:plateFrame>=plateReveal;
     if(parked&&show!==solved){
       lastFrame=null;media.currentTime=show?plateStill/30+.001:0
     }
     solve(show)
   }else solve(override??(tracing?screenTime>=(held?136/30:2.94):phase>.41));
   // A reverse entry may start from a cold deep link to the results.
   if(travel&&solved&&reveal<1)reveal=Math.max(reveal,ramp(.01,.15,travel));
   if(solved){
     const duration=[1.77,0,1.65,0,1.62][i];
     // Keep the visual explanation ahead of the answer, even on fast scroll.
     beat=Math.max(beat,motion.user?3:age-mark,override===null?duration*ramp(.415,.635,phase):0);
     // Let the audience find the speakers before presenting the decoded line.
     const approaching=(tracing&&screenTime<(held?136/30:4.56))||
       (isPair()&&!held&&!motion.user&&!travel&&!window.drawFilm&&media.currentTime<2.86);
     if(!complete&&beat>=duration&&!approaching){complete=true;paintCopy(true)}
   }
   reveal=motion.user?Number(solved):blend(reveal,Number(solved),1-Math.exp(-dt*5));
   if(Math.abs(reveal-Number(solved))<.001)reveal=Number(solved);
   if(still)$('#reel-time').textContent='01  /  01';
   stage.style.opacity=String(visibility);
   if(visibility>.002)draw(shot);
   const words=pass?camera.render(pass,plane(pass.k),plane(pass.k+1),clock,w,h):shot?shot.titles:1;
   copy.style.opacity=words;
   const hide=words<=.68;
   if(copy.inert!==hide)copy.inert=hide;
 }
 renderNav();resize();
 function contact(){return activeBox?.contact}
 return {go,resize,update,contact,sourcePath}
})();
