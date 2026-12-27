// The horizon, the five cases and the taxonomy respond to one native scroll.
(()=>{
'use strict';
const PI=Math.PI,lerp=(a,b,x)=>a+(b-a)*x;
const ease=x=>x*x*(3-2*x),smooth=(a,b,x)=>ease(clamp((x-a)/(b-a)));
const eyes=createPeriphery(),horizon=createHorizons(),heroType=$('.hero'),page=$('.orbit-page'),foot=$('.hero-foot');
const fallback=$('.orbit-fallback'),stage=$('.exposure-stage'),atlas=$('#abilities'),method=$('#method'),pinned=$('.convergence');
const irisLine=$('.iris-line'),statement=$('.method-copy'),end=$('.closing'),floor=$('footer'),bar=$('.read-progress');
const glass=$('#parallax'),c=glass.getContext('2d');
const watchHero=bindWatchHero(end,c);
const ink='#6abeff',ice='#b8deff';
const benchmark=$('.benchmark-line'),rain=createMatrixRain(c);
const board=$('#leaderboard'),lensBoard=$('.lb-camera'),dial=window.watchBoard;
const privacy=$('#privacy');
createSignalField(privacy);
let nativeCases=true,py=0,by=0,travel=null,transferring=false,coast=false;
// One camera across the two moves on either side of the rankings. If the
// table is taller than the viewport, the middle is ordinary native scrolling.
function handoff(raw,dt,span,pos){
 // The site scrolls naturally past one case. Only the film cuts
 // straight from the final case to the ranking dial.
 if(nativeCases)return raw;
 const epsilon=1.25/span,end=1+(ay-by)/span,start=Math.max(1,end-V/span);
 const at=p=>Math.abs(raw-p)<epsilon;
 const target=at(0)?0:at(1)?1:at(end)?end:at(start)?start:raw;
 const free=v=>v>=1&&v<=start;
 const sameSide=travel<=0&&target<=0||travel>=end&&target>=end||free(travel)&&free(target);
 if(motion.user||travel===null||Math.abs(prev-pos)>H*1.75||sameSide&&!coast){
   coast=false;travel=target
 }else{
   if(!coast){
     travel=clamp(travel,end);
     if(free(travel))travel=target>start?start:1
   }
   const outside=Math.abs(target-clamp(target,end));
   const delta=target-travel,onMap=travel>=start&&target>=start;
   const cap=Math.min(onMap ? .067 : .088,dt*((onMap?2.05:1.59)+2.73*smooth(0,.37,outside)));
   const step=Math.min(cap,Math.abs(delta)*(1-Math.exp(-dt*(onMap?31:26))));
   travel+=Math.sign(delta)*step;
   // Hand distant scroll and navigation back to the rest of the page.
   travel=lerp(travel,target,smooth(.42,.83,outside));
   if(Math.abs(target-travel)<.0008)travel=target;
   coast=travel!==target&&(travel<0||travel>end||free(travel))
 }
 return travel
}
// In short viewports the bottom of the table is the last visible frame.
// Reserve both heights before pinning the two planes to that exact view.
let assembling=false,spread=0;
function reserveMap(){
 const boardHeight=dial.geometry().height;
 board.style.height=boardHeight+'px';
 lensBoard.style.top=(V-boardHeight)+'px';
 atlas.style.height=window.observatory.geometry().height+'px'
}
function pinMap(active){
 if(assembling===active)return;
 if(active){
   atlas.style.transform='';
   reserveMap()
 }
 else{
   if(!transferring)board.style.height='';
   lensBoard.style.top='';
   atlas.style.height='';
   atlas.inert=false;
   window.observatory.enter(1)
 }
 board.toggleAttribute('data-outgoing',active);
 atlas.toggleAttribute('data-arriving',active);
 assembling=active
}
function pinHandoff(active){
  if(transferring===active)return;
  // Keep both planes in the same compositor space during a trackpad fling.
  // A reserved height keeps the anchor fixed on short and landscape screens.
  if(active)board.style.height=dial.geometry().height+'px';
  board.toggleAttribute('data-incoming',active);
  stage.toggleAttribute('data-receding',active);
  if(!active){
    stage.style.removeProperty('--echo');stage.style.removeProperty('--traces');
    board.style.height=''
  }
  transferring=active
}
const fade=(n,t)=>{n.style.opacity=clamp(t).toFixed(3);n.style.visibility=t<.001?'hidden':'visible'};
let W,H,D,V,L,sy,sh,ay,ey,eh,total,maxY,prev=0,clock=0,last=0,dirt=true,layout=true;
let glanceX=0,glanceY=0,inWindow=false;
let x=.56,y=.43,tx=.56,ty=.43,fx=.56,fy=.43,aim=-20,glance=0;
let orbit=null,released=false,arrived=false,fly=0,home=scrollY>20||location.hash&&location.hash!=='#overview'||motion.user?5.1:0;
let landing=null,observed=-1,linger=0;
const wake=()=>{dirt=true};
const reset=()=>{layout=true;wake()};
const project=(x,y)=>[W*x,H*y];
const line=(a,b,u,v,t,n=1)=>{c.beginPath();c.moveTo(a,b);c.lineTo(u,v);c.strokeStyle=t;c.lineWidth=n;c.stroke()};

function resize(){
 // Keep the same exposure or map beat through device rotation.
 // Mobile browser bars can change innerHeight during the gesture while
 // the small viewport used by both chapters stays exactly the same.
 const nextV=page.clientHeight,changed=W!==innerWidth||V!==nextV;
 const keepTransfer=transferring&&changed?clamp((prev-sy-sh)/Math.max(1,by-sy-sh)):null;
 const keepSpread=assembling&&changed?spread:null;
 const keep=sh>0&&stage.hasAttribute('data-impact')&&prev>=sy&&prev<sy+sh
   &&changed?(prev-sy)/sh:null;
 W=window.innerWidth;H=window.innerHeight;V=nextV;L=W/H<1.1;
 D=Math.min(1.65,devicePixelRatio,Math.sqrt(2280000/(W*H)));
 glass.width=Math.round(W*D);glass.height=Math.round(H*D);c.setTransform(D,0,0,D,0,0);
 exposures.resize();dial.resize();window.observatory?.size();
 if(assembling)reserveMap();
 if(transferring)board.style.height=dial.geometry().height+'px';
 sy=gallery.offsetTop;sh=nativeCases?stage.clientHeight:Math.max(1,gallery.offsetHeight-stage.clientHeight);ay=atlas.offsetTop;
 by=board.offsetTop;py=privacy.offsetTop;ey=method.offsetTop;total=document.documentElement.scrollHeight;maxY=total-H;eh=Math.max(1,maxY-ey);
 if(keepSpread!==null){
   const y=ay+(keepSpread-1)*V;
   travel=1+(y-by)/(nativeCases?V:Math.max(1,by-sy-sh));
   scrollTo({top:y,behavior:'instant'})
 }else if(keepTransfer!==null){
   travel=keepTransfer;
   scrollTo({top:sy+sh+(by-sy-sh)*keepTransfer,behavior:'instant'})
 }else if(keep!==null)scrollTo({top:sy+keep*sh,behavior:'instant'});
 layout=false
}
new ResizeObserver(reset).observe($('main'));
addEventListener('resize',reset);addEventListener('scroll',wake,{passive:true});
for(const name of ['translated','worldready','observeframe','motionchange'])document.addEventListener(name,name==='translated'?reset:wake);
document.fonts.ready.then(reset);
addEventListener('pointermove',e=>{
 if(motion.quiet||e.pointerType==='touch')return;
 inWindow=true;
 tx=e.clientX/Math.max(1,innerWidth);ty=e.clientY/Math.max(1,innerHeight);aim=clock
},{passive:true});
document.documentElement.addEventListener('pointerleave',()=>{inWindow=false});
addEventListener('blur',()=>{inWindow=false});
addEventListener('pointerdown',e=>{
 inWindow=e.pointerType!=='touch';
 if(motion.quiet)return;
 tx=e.clientX/Math.max(1,innerWidth);ty=e.clientY/Math.max(1,innerHeight);aim=clock
},{passive:true});
function stop(){if(fly)cancelAnimationFrame(fly);fly=0}
for(const t of ['wheel','touchstart','pointerdown','keydown'])addEventListener(t,stop,{passive:true});
function takeOff(){
 stop();
 if(nativeCases||motion.user||scrollY>sy+5){exposures.go(0);return}
 const y0=scrollY,t0=performance.now(),length=2580*(1-clamp(y0/sy)*.72);
 const step=now=>{
   if(motion.blocked)return;
   const p=clamp((now-t0)/length);
   scrollTo({top:lerp(y0,sy,.68*p+.32*ease(p)+.055*Math.sin(2*PI*p)),behavior:'instant'});
   if(p<1)fly=requestAnimationFrame(step);else{
     fly=0;if(location.protocol!=='file:')history.replaceState(null,'','#samples')
   }
 };fly=requestAnimationFrame(step)
}
for(const a of $$('a[href="#samples"]'))a.onclick=e=>{e.preventDefault();takeOff()};
$('#dive-now').onclick=()=>{stop();exposures.go(0,true)};
document.addEventListener('casejump',()=>{stop();orbit=1;released=true;travel=null;wake()});
$('#replay').onclick=()=>{
 if(motion.user){motion.user=false;updateMotion()}
 if(location.protocol!=='file:')history.replaceState(null,'','#overview');
 scrollTo({top:0,behavior:'instant'});home=0;orbit=0;released=false;horizon.clear();wake()
};
window.addEventListener('keydown',e=>{
 if(!motion.blocked&&scrollY<sy*.75&&e.key==='ArrowRight'&&!e.target.closest('input,textarea,[role=tablist]')&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();takeOff()}
});
// The first flick exposes the digital globe. On the next threshold the
// digits finish their flight without another wheel event. No scroll trapping.
function blendOrbit(r,dt){
 if(r>.455)released=true;
 if(r<.377)released=false;
 // Complete the last few centimetres once the controls come into view.
 // A little hysteresis keeps a resting trackpad from reopening the aperture.
 if(r>=.953)arrived=true;
 if(r<.941)arrived=false;
 if(motion.user)return r<.52?0:1;
 const shell=.492*(1-Math.pow(1-clamp(r/.355),1.32));
 const goal=arrived?1:released?.792+.038*smooth(.455,.74,r)+.17*clamp((r-.745)/.245):shell+.041*smooth(.355,.46,r);
 if(nativeCases&&(r>=.953||r===0))return goal;
 if(orbit===null||r>1.56||r===0&&prev>sy*1.55)return goal;
 const dx=goal-orbit;
 if(Math.abs(dx)<.0007)return goal;
 // Give the short pupil crossing enough samples even on a large trackpad fling.
 const rate=dx<0?(orbit>.83?.207:1.96):orbit<.48?1.13:orbit<.54?.41:orbit<.79?.33:orbit<.83?.16:.119;
 return orbit+Math.sign(dx)*Math.min(Math.abs(dx)*(1-Math.exp(-dt*29)),dt*rate*(nativeCases?3.5:1))
}
// A small parallax between two reflected paths. The second path arrives
// after the first and comes to rest at the same focal plane.
function glints(t,opening,reentry,r,dt){
 c.clearRect(0,0,W,H);
 if(motion.user)return;
 const motionTime=t-aim,rest=smooth(.23,.86,motionTime),engaged=1-smooth(1.3,3.25,motionTime);
 const centerX=.5+Math.cos(t*.53+r*4)*.115,centerY=.457+Math.sin(t*.69+r*3)*.085;
 const goalX=lerp(centerX,tx,engaged),goalY=lerp(centerY,ty,engaged);
 x=lerp(x,goalX,1-Math.exp(-dt*8.9));y=lerp(y,goalY,1-Math.exp(-dt*8.9));
 fx=lerp(fx,x,1-Math.exp(-dt*6.2));fy=lerp(fy,y,1-Math.exp(-dt*6.2));
 const [cx,cy]=project(fx,fy);
 const S=Math.min(W,H),s=Math.min(1.6,S/740),e=L?W*.023:W*.022;
 const reg=engaged*(.76+.24*rest);
 const lens=opening+reentry;
 // The ground light and the contour of the atmosphere share an axis.
 if(lens>.002){
  const xx=W*(.5+(fx-.5)*.49),yy=H*((L?.508:.557)+.11*Math.pow((xx-W*.5)/W,2)+.031*(fy-.45));
  c.save();c.globalAlpha=lens;c.globalCompositeOperation='lighter';
  c.translate(xx,yy);c.rotate((fx-.5)*.075);c.scale(1,.31);
  let rad=S*(.19+.014*Math.sin(t*1.41));
  const g=c.createRadialGradient(0,0,0,0,0,rad);
  g.addColorStop(0,'#d5ebff70');g.addColorStop(.17,'#a2cefb32');g.addColorStop(1,'#77c5fd00');
  c.fillStyle=g;c.fillRect(-rad,-rad,2*rad,2*rad);
  const ray=c.createLinearGradient(-S*.4,0,S*.4,0);
  ray.addColorStop(0,'#abc4ff00');ray.addColorStop(.5,'#bfddffa3');ray.addColorStop(1,'#abc4ff00');
  line(-S*.4,0,S*.4,0,ray,2.3);
  c.restore()
 }
 // Faint ticks at the edge of the glass draw in to the viewer's height.
 for(const side of [-1,1]){
   const ax=side===1?W-e:e;
   const target=H*clamp(.105+.79*fy);
   const end=Math.floor(H*.32/12);
   for(let i=-end;i<=end;i++){
     const Y=H*.5+i*12,z=Math.abs(Y-target)/H;
     const power=.06+.27*Math.exp(-z*18)+.07*lens;
     c.globalAlpha=power;
     line(ax,Y,ax-side*(i%5===0?8:3),Y,ice,.85)
   }
   c.globalAlpha=.76;
   line(ax,target,ax-side*(10+5*rest),target,ink,1.3);c.globalAlpha=1
 }
 if(reg>.01){
   // Lock in two stages, like an aperture breathing after a focus pull.
   const snap=smooth(.27,.58,motionTime)*(1-smooth(.69,1.95,motionTime));
   if(snap>.001){
     const outer=Math.hypot(W,H)*.71,inner=S*(.23-.13*snap);
     const aperture=c.createRadialGradient(cx,cy,inner,cx,cy,outer);
     aperture.addColorStop(0,'#01040a00');aperture.addColorStop(.65,'#02081220');aperture.addColorStop(1,'#00040a58');
     c.globalAlpha=snap;c.fillStyle=aperture;c.fillRect(0,0,W,H);c.globalAlpha=1
   }
   const px=lerp(cx,W*.5,.06),py=lerp(cy,H*.5,.06);
   c.save();c.globalCompositeOperation='screen';
   const rad=72+s*43;
   const halo=c.createRadialGradient(px,py,0,px,py,rad);
   halo.addColorStop(0,'#b7dcff20');halo.addColorStop(.22,'#77bdfe12');halo.addColorStop(1,'#8fcfff00');
   c.globalAlpha=reg;c.fillStyle=halo;c.fillRect(px-rad,py-rad,rad*2,rad*2);c.restore()
 }
 if(lens>.01){
   // The glancing path is intentionally incomplete. No reticle stays fixed.
   c.save();c.globalAlpha=lens*.88;
   for(let i=0;i<98;i++){
     const v=i/97-.5;
     const X=W*(.5+.78*v),Y=H*(.219+.21*v*v+.024*(fy-.5)+.018*v*(fx-.5));
     const alpha=.12+.58*Math.pow(Math.max(0,Math.cos((v-(fx-.5)*.72)*5)),17);
     c.globalAlpha=alpha*lens;
     line(X,Y,X,Y-(i%8===0?6:2)*s,i%8===0?ink:ice,.8)
   }c.restore()
 }
}
// Screen coordinates are shared by the digital iris, the moving circular
// aperture and the tracked eye in the actual video. Stay on the film's camera
// curve, increasing travel on a tall phone to clear the farthest corner.
function throughPupil(p,t,w,h,mx,my){
 if(p<=.83||p>=1||motion.user)return null;
 const progress=clamp((p-.83)/.17),n=165+71*progress;
 const half=watchOptic(w,h),extent=Math.hypot(w,h)*.5;
 const focal=half*.35*(1+.006*Math.sin(t*2.1));
 const center=1-smooth(165,181,n);
 const x=w*.5+half*mx*center,y=h*(.5-.04*center)+half*my*center;
 const lens=irisDolly(n);
 const fit=Math.max(1,extent*1.38/(focal*.307*15.7));
 lens.zoom=(lens.zoom-.0284*center)*(1+(fit-1)*smooth(176,204,n));
 const radius=focal*.307*lens.zoom;
 return {...lens,progress,n,x,y,extent,radius,
   covered:radius*.77>extent+1,
   light:smooth(181,196,n),pull:smooth(204,236,n),
   scan:smooth(224,235,n),titles:smooth(219,235,n)}
}
// Project six concentric traces onto the actual card edges. The point at
// each corner keeps its polar angle throughout, so the outlines never cross
// themselves. Table and card heights can change independently of the viewport.
const segments=80;
let plate=null,traces=[];
function prepare(geometry){
 plate=geometry;
 traces=geometry.tiles.map(([x,y,w,h],j)=>{
   if(y>H+2)return null;
   const rays=new Float32Array(segments*4);
   for(let k=0;k<segments;k++){
     const side=4*k/segments;
     const u=side<1?side:side<2?1:side<3?3-side:0;
     const v=side<1?0:side<2?side-1:side<3?1:4-side;
     const dx=w*(u-.5),dy=h*(v-.5),radius=Math.hypot(dx,dy);
     rays.set([dx/radius,dy/radius,dx,dy],4*k)
   }
   return {x:x+w*.5,y:y+h*.5,span:Math.max(w,h),rays,dots:new Float32Array(2*segments),delay:.028*j}
 })
}
function printPulse(x,y,k){
 c.save();
 const size=Math.max(10,Math.min(28,H*.018));
 c.globalAlpha=k;
 const flare=c.createRadialGradient(x,y,0,x,y,size);
 flare.addColorStop(0,'#edffff');flare.addColorStop(.18,'#7bd0ffb0');flare.addColorStop(1,'#378aff00');
 c.fillStyle=flare;c.fillRect(x-size,y-size,size*2,size*2);
 line(x-size*1.63,y,x+size*1.63,y,'#8dccffac',.76);
 c.restore()
}
function assemble(t,pos){
 const room=window.observatory;
 if(!room)return;
 if(!assembling){
   if(pos>=ay-V&&pos<=py)room.frame(clock);
   return
 }
 if(atlas.inert!==(t<.92))atlas.inert=t<.92;
 room.enter(t);
 if(t>.314)room.frame(clock);
 if(plate!==room.geometry())prepare(room.geometry());
 const {cx,cy,r,height}=dial.geometry(),originY=cy+V-height;
 c.save();c.lineJoin='round';
 for(let j=0;j<traces.length;j++){
   const ring=traces[j];if(!ring)continue;
   const {x,y,span,rays,dots,delay}=ring;
   const open=smooth(.018+delay*.29,.501+delay*.75,t);
   const shape=smooth(.113+delay*.43,.552+delay*.87,t);
   const shine=smooth(.002,.185+delay*.44,t)*(1-smooth(.533+delay,.846+delay,t));
   if(shine<.002){room.place(j,0,0,1);continue}
   const bow=4*open*(1-open);
   const X=lerp(cx,x,open);
   const Y=lerp(originY,y,open)+bow*(y<V*.57?-1:1)*Math.min(V,W)*.042;
   const rad=r*(.982-j*.072)*(1-shape)*(1-.555*smooth(.052,.334,t));
   // The text can only appear inside the moving outline. Bring the whole card
   // to the same centre, then restore exact pixel-aligned type at the end.
   room.place(j,X-x,Y-y,shape+rad*1.55/span);
   c.beginPath();
   for(let k=0;k<segments;k++){
     const a=4*k;
     const px=X+rays[a]*rad+rays[a+2]*shape,py=Y+rays[a+1]*rad+rays[a+3]*shape;
     dots[k*2]=px;dots[k*2+1]=py;
     c.lineTo(px,py)
   }
   c.closePath();
   c.globalAlpha=shine*(.027+.052*bow);c.fillStyle=ink;c.fill();
   c.strokeStyle=j%2?ink:ice;c.globalAlpha=shine*.82;c.lineWidth=1.12;c.stroke();
   const run=(clock*.128+j*.161+t*.818)%1;
   const n=segments*run,head=Math.floor(n),frac=n-head;
   const a=head*2,b=(a+2)%dots.length;
   const hx=lerp(dots[a],dots[b],frac),hy=lerp(dots[a+1],dots[b+1],frac);
   // Short registration marks unwind from the instrument ticks.
   if(bow>.02){
     c.beginPath();
     for(let k=0;k<segments;k+=2){
       const px=dots[2*k],py=dots[2*k+1],v=bow*(k%10===0?.115:.032);
       c.moveTo(px,py);c.lineTo(px+(X-px)*v,py+(Y-py)*v)
     }
     c.strokeStyle='#8dd1ff';c.lineWidth=.86;c.globalAlpha=shine*.62;c.stroke()
   }
   c.fillStyle='#d9efff';c.globalAlpha=shine;
   for(let k=0;k<segments;k+=2){
     const d=k%20===0?3:1.45;
     c.fillRect(dots[k*2]-d*.5,dots[k*2+1]-d*.5,d,d)
   }
   c.beginPath();c.moveTo(hx,hy);
   for(let k=0;k<6;k++){const p=(head+segments-k)%segments;c.lineTo(dots[p*2],dots[p*2+1])}
   c.strokeStyle='#d6f1ff';c.lineWidth=1.65;c.stroke();
   printPulse(hx,hy,shine)
 }
 const [x,y,w,h]=plate.ruler,u=smooth(.139,.742,t);
 const a=smooth(.139,.288,t)*(1-smooth(.61,.763,t));
 if(a>0){
   c.globalAlpha=a;
   line(x,y+h,x+w*u,y+h,ice,1.1);
   printPulse(x+w*u,y+h,a)
 }
 c.restore()
}
function tick(now){
 requestAnimationFrame(tick);
 if(motion.blocked){last=0;return}
 if(motion.user&&!dirt||last&&now-last<15&&!dirt&&!transferring&&!assembling&&orbit>=1)return;
 const dt=last?Math.min(.074,(now-last)*.001):.016;last=now;
 if(layout)resize();
 const pos=Math.max(0,scrollY),r=pos/sy,f=(pos-sy)/sh;
 if(!dirt&&pos===prev&&pos>=py&&pos<=ey-V&&!assembling&&!transferring&&!coast)return;
 const target=(pos-ey)/(pos<ey?V:eh);
 if(!motion.user){clock+=dt;if(orbit<.001||home<5.1)home+=dt*5.1/3.2}
 if(pos>V*.015||motion.user)home=Math.max(5.1,home);
 landing=landing===null||motion.user||Math.abs(landing-target)>1.19?target:lerp(landing,target,1-Math.exp(-dt*22));
 if(Math.abs(target-landing)<.0003)landing=target;
 orbit=blendOrbit(r,dt);
 // The gaze is faster than the trailing reflections. The iris and the
 // aperture share this offset, so the takeover also works off-axis.
 const fix=inWindow&&!motion.user&&!window.drawFilm;
 const targetX=fix?Math.tanh((tx-.5)*3.24)*.297:(fx-.5)*.51;
 const targetY=fix?Math.tanh((ty-.46)*3.36)*.126:(fy-.5)*.295;
 const follow=1-Math.exp(-dt*(fix?14.7:6));
 glanceX=lerp(glanceX,targetX,follow);glanceY=lerp(glanceY,targetY,follow);
 const track=smooth(.575,.74,orbit)*(1-smooth(.818,.868,orbit));
 const gx=glanceX*track,gy=glanceY*track;
 const shot=throughPupil(orbit,clock,W,H,gx,gy);
 const covered=eyes.update(orbit,clock,W,H,gx,gy,shot,fx,fy);
 // Avoid revealing the night-side loading poster through the pupil.
 const backing=orbit<.28?'visible':'hidden';
 if(fallback.style.visibility!==backing)fallback.style.visibility=backing;
 const seen=shot?shot.light:Number(orbit>=1),alpha=(1-smooth(.03,.233,orbit));
 const homeTime=motion.user?5.1:home<5.1?home:5.1+((home-5.1)*3.2/5.1)%8;
 const awake=smooth(1.26,2.45,homeTime);
 const introducing=awake*alpha;
 // The eye speaks once the digits settle. Reverse the cue on the way back.
 const glanceLine=smooth(.687,.762,orbit)*(1-smooth(.835,.878,orbit));
 fade(irisLine,glanceLine);
 irisLine.style.transform='translateY('+((1-glanceLine)*8)+'px)';
 fade(heroType,introducing);
 heroType.style.setProperty('--lift',(1-introducing)*13+'px');
 fade(foot,smooth(2,3.14,homeTime)*(1-smooth(.04,.24,orbit)));
 fade(benchmark,alpha);
 const past=orbit>.243;
 if(page.inert!==past)page.inert=past;
 page.style.visibility=past?'hidden':'visible';
 const back=landing>-.9;
 if(back){
   const stop=landing<0?.24*clamp(1+landing/.9):.24+.76*clamp(landing);
   horizon.display('end',stop,W,H,D,x-.5,y-.5,smooth(-.9,-.13,landing),clock);
 }else if(orbit<1&&covered<.999){
   const atHome=orbit<.0001;
   horizon.display(atHome?'home':'arc',atHome?homeTime:orbit,W,H,D,x-.5,y-.5,1-covered,clock);
 }else horizon.hide();
 if(f>.79&&landing<-.9&&!motion.user)horizon.warm('end',W,H);
 const span=nativeCases?V:Math.max(1,by-sy-sh),rawLift=1+(pos-by)/span;
 const position=handoff(rawLift,dt,span,pos),lift=clamp(position);
 const visualY=position===rawLift?pos:by+(position-1)*span;
 const wasTransferring=transferring;
 const contact=!nativeCases&&!motion.user&&lift>0&&lift<1;
 pinHandoff(contact);
 const exit=motion.user||contact||visualY<=ay-V+1?0:visualY>=ay-1?1:(visualY-ay+V)/V;
 const wasRolling=assembling,rolling=exit>0&&exit<1;
 spread=exit;
 pinMap(rolling);
 const showCases=!shot&&seen===1&&pos<by&&(!contact||lift<.085);
 if(stage.inert===showCases)stage.inert=!showCases;
 // Cancel the section's native offset only. Scaling this wrapper shifts the
 // two pupil centres apart, especially when scrolling backwards on a phone.
 const shift=pos<sy?pos-sy:0;
 stage.style.transform=shift?'translate3d(0,'+shift+'px,0)':'none';
 exposures.update(shot?Math.min(f,0):(visualY-sy)/sh,dt,seen,clock,shot,contact?lift:0);
 if(!seen)stage.style.opacity='0';
 const entering=smooth(-.53,.003,landing),leaving=1-smooth(.038,.43,landing);
 fade(statement,entering*leaving);statement.style.transform='translateY('+((1-entering)*46-48*(1-leaving))+'px)';
 linger=landing>.87?linger+dt:0;
 end.classList.toggle('found-you',motion.user?landing>.88:linger>1.18);
 watchHero.closing(landing);
 fade(end,smooth(.48,.77,landing));fade(floor,smooth(.66,.974,landing));
 const endOffset=Math.min(0,Math.max(-V,pos-ey));
 pinned.style.transform=back?'translateY('+endOffset+'px)':'none';
 pinned.style.visibility=landing<-.61?'hidden':'visible';
 if(contact){
   stage.style.setProperty('--echo',(1-smooth(.002,.208,lift)).toFixed(3));
   stage.style.setProperty('--traces',(1-smooth(.08,.211,lift)).toFixed(3))
 }
 const boardShift=coast&&lift===1&&exit===0?pos-visualY:0;
 const boardXform=boardShift?'translate3d(0,'+boardShift+'px,0)':'';
 if(lensBoard.style.transform!==boardXform)lensBoard.style.transform=boardXform;
 const locked=contact&&lift<.88||rolling&&exit>.08;
 if(lensBoard.inert!==locked)lensBoard.inert=locked;
 if(wasTransferring||wasRolling||contact||rolling||pos>=by-V-1&&pos<ay){
   const intro=motion.user||nativeCases?1:lift;
   dial.update(clock,dt,intro,exit,contact?exposures.contact():null,fx)
 }
 // On the video wall the decoder runs alone. The chapter has no
 // scroll track, pinned layer, per-tile transforms or playhead seeks.
 if(!rolling&&pos>=py&&pos<=ey-V){
   if(dirt||pos!==prev||wasRolling)c.clearRect(0,0,W,H)
 }else{
   glints(clock,introducing,smooth(.6,.96,landing),r,dt);
   watchHero.sweep(W,H,home,orbit,clock);
   rain(clock,W,H,orbit,landing,fx,fy,motion.user?0:exit);
   assemble(exit,visualY)
 }
 if(!rolling){
   const residual=coast&&exit===1?pos-visualY:0;
   const xform=residual?'translate3d(0,'+residual+'px,0)':'';
   if(atlas.style.transform!==xform)atlas.style.transform=xform
 }
 if(dirt||pos!==prev||orbit!==observed||rolling||wasRolling||transferring||wasTransferring){
   header.classList.toggle('scrolled',pos>60&&landing<-.59);
   const focus=pos>ey-V*.45?4:pos>py-V*.4?3:visualY>ay-V*.36?2:visualY>by-V*.36?1:orbit>.90?0:-1;
   links.forEach((el,i)=>{
     if(i===focus&&!el.hasAttribute('aria-current'))el.setAttribute('aria-current','location');
     else if(i!==focus&&el.hasAttribute('aria-current'))el.removeAttribute('aria-current')
   });
   bar.style.transform='scaleX('+(pos/maxY)+')'
 }
 prev=pos;observed=orbit;dirt=false
}
requestAnimationFrame(tick)
// The film renderer installs drawFilm above and retains the original timeline.
nativeCases=!window.drawFilm;
scene.classList.toggle('compact-site',nativeCases)
})();
