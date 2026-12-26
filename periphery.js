// From the Earth's illuminated limb to the pupil. A single radius is shared
// with the live WebGL planet, the low-power movie plate and the first camera.
function watchOptic(w,h){return Math.min(w*.43,h*.639)}
function createPeriphery(){
 const el=$('#iris-field'),c=el.getContext('2d'),planet=$('#horizon');
 const TAU=Math.PI*2,{sin,cos,abs}=Math;
 const mix=(a,b,v)=>a+(b-a)*v;
 const q=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
 let seed=17891;
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 const rand=(a,b)=>mix(a,b,rnd());
 const make=(w,h=w)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a};
 const ink=['#509cd9','#96d1ff','#c6ebff','#ffffff'];
 const digits=make(32*10,40*4),d=digits.getContext('2d');
 d.textBaseline='middle';d.textAlign='center';d.font='500 25px monospace';
 ink.forEach((color,i)=>{
   d.fillStyle=color;d.shadowColor='#60adff';d.shadowBlur=i>1?6:2;
   for(let j=0;j<10;j++)d.fillText(String(j),16+32*j,20+i*40)
 });
 const flash=make(128),f=flash.getContext('2d'),flare=f.createRadialGradient(64,64,0,64,64,64);
 [[0,'white'],[.07,'#dcf5ff'],[.22,'#77bcff89'],[.55,'#388eff21'],[1,'#266aff00']].forEach(a=>flare.addColorStop(...a));
 f.fillStyle=flare;f.fillRect(0,0,128,128);
 const sprite=(x,y,r,opacity,aspect=1)=>{
   c.globalAlpha=opacity;c.drawImage(flash,x-r,y-r*aspect,r*2,r*2*aspect)
 };
 const lens=new Image();lens.decoding='async';lens.src='media/optic-iris.webp';
 lens.onload=()=>document.dispatchEvent(new Event('observeframe'));
 const stars=Array.from({length:2280},(_,i)=>{
   const a=rand(0,TAU),z=rand(-1,1),r=Math.sqrt(1-z*z);
   return {x:r*cos(a),y:z,z:r*sin(a),h:rnd()**4,phase:rand(0,TAU),rgb:i%4,s:rnd(),n:i%10}
 });
 const ribbons=Array.from({length:94},(_,i)=>({
   upper:i%2===0,phase:rand(0,TAU),a:rand(-.17,.17),b:rand(-.11,.11),
   wave:rand(1.1,3.9),width:rand(.34,1.4),strength:rand(.155,.51),tail:rand(.91,1.29)
 }));
 let width=0,height=0,ratio=1;
 function stroke(color,lw,opacity){
   c.globalAlpha=clamp(opacity);c.lineWidth=lw;c.strokeStyle=color;c.stroke()
 }
 function ring(x,y,r,ink,lw,a,start=0,end=TAU){
   c.beginPath();c.arc(x,y,r,start,end);stroke(ink,lw,a)
 }
 function network(p,t,x,y,r,alpha,scale){
   const S=Math.min(width,height);
   const a=t*.084+p*.52,ca=cos(a),sa=sin(a),mobile=width<700;
   const emergence=q(.16,.263,p)*(1-q(.46,.639,p));
   const glow=q(.38,.449,p)*alpha;
   const step=mobile?2:1;
   c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
   if(glow>.005){
     const halo=c.createRadialGradient(0,0,r*.83,0,0,r*1.12);
     halo.addColorStop(0,'#1d71ff00');halo.addColorStop(.49,'#5c9aff1d');halo.addColorStop(.58,'#93d7ff65');halo.addColorStop(.62,'#4faeff3c');halo.addColorStop(1,'#2342ff00');
     c.globalAlpha=glow*.84;c.fillStyle=halo;c.fillRect(-r*1.12,-r*1.12,r*2.24,r*2.24);
     ring(0,0,r,'#82ccff',scale*1.2,.82*glow);
     ring(0,0,r*1.012,'#5da7ff',.65,.39*glow)
   }
   if(emergence>.001){
     // Crossings bend around the visible hemisphere rather than the viewport.
     for(let j=0;j<4;j++){
       c.beginPath();
       for(let i=0;i<=100;i++){
         const u=i/50-1,X=u*.997,V=Math.sqrt(1-X*X);
         const Y=V*((j-1.9)*.31+.052*sin(t*.52+j))+(j%2?1:-1)*.09*X;
         c.lineTo(X*r,Y*r)
       }
       stroke('#96d7ff',j===2?1.6:.61,j===2?.73*emergence:.36*emergence)
     }
   }
   for(let i=0;i<stars.length;i+=step){
     const o=stars[i],z=o.z*ca-o.x*sa;
     if(z<-.2)continue;
     const projected=(o.x*ca+o.z*sa),lift=1+o.h*(.051+.11*emergence);
     const u=projected*r*lift,v=o.y*r*lift;
     if(Math.abs(u+x)>width*.51||Math.abs(v+y)>height*.52)continue;
     const light=alpha*(.66+.34*cos(t*1.4+o.phase))*(.25+.75*q(-.2,.18,z));
     if(light<.025)continue;
     const size=scale*(4+o.s*3+o.h*15)*(.45+.83*emergence);
     c.globalAlpha=light*(.17+.52*o.s);
     if(size<4.8||i%5===0){
       c.fillStyle=ink[o.rgb];c.fillRect(u,v,1.15*scale,1.15*scale)
     }else{
       const n=(Math.floor(t*1.65+o.phase)+o.n)%10;
       c.drawImage(digits,n*32,o.rgb*40,32,40,u-size*.5,v-.625*size,size,size*1.25)
     }
   }
   c.restore()
 }
 function filaments(t,half,r,k,breath){
   const open=q(0,.87,k),s=Math.min(1.8,half/440);
   if(open<.0001)return;
   c.save();c.globalCompositeOperation='lighter';
   const b=half*mix(.351,.92,open),yMax=half*.377*breath;
   const lineY=(u,upper)=>mix(Math.sqrt(Math.max(0,1-u*u))*r,yMax*Math.pow(Math.max(0,1-u*u),1.6)*(upper?1.02:.955),open);
   for(let i=0;i<ribbons.length;i++){
     const f=ribbons[i],v=f.upper?-1:1,k1=f.phase+t*.44;
     c.beginPath();
     const fringe=mix(1,f.tail,open);
     for(let n=0;n<=56;n++){
       const u=(n/28-1)*fringe,u2=u*u;
       const Y=v*lineY(u,f.upper);
       const depth=sin(k1+u*3.2)*f.a+f.b*cos(u*5.8+t*.25+f.phase);
       const wing=sin(3.14159*u)*depth*.41+sin(k1+u*f.wave*3)*.021*(1-u2*.72);
       const y=Y+half*wing*open+(u2>1?v*(u2-1)*half*f.a:0);
       c.lineTo(u*b,y)
     }
     stroke(ink[(i%6===0)?2:0],s*f.width,open*f.strength*(.49+.36*sin(k1)))
   }
   for(const sign of [-1,1]){
     const x=b*sign;
     sprite(x,0,s*(22+61*(1-open)),.39*open+.6*sin(open*Math.PI),.58);
     const u=sin(t*.46+sign)*.63;
     const v=sign*lineY(u,sign<0);
     sprite(b*u,v,s*23,.52*open,.66);
     sprite(b*u,v,s*59,.3*open,.064);
   }
   c.restore()
 }
 function update(p,t,w,h,mx,my,shot=null,fx=.5,fy=.5){
   const S=Math.min(w,h),half=watchOptic(w,h),focal=half*.35;
   const enter=q(.416,.604,p),shape=q(.541,.747,p);
   const yShift=-.04*h*enter;
   const unit=Math.max(.72,Math.min(1.54,S/733));
   // A cover-cropped reel has a different projected diameter on tablets.
   const aspect=w/h<.872?780/1688:w/h<1.48?1232/1080:16/9;
   const base=planet.dataset.mode==='film'?Math.max(w/aspect,h)*Math.min(1,aspect):S;
   const scale=mix(1,focal/(base*.421),enter);
   const zoom=p>.415&&p<.78?'translate3d(0,'+yShift.toFixed(2)+'px,0) scale('+scale.toFixed(5)+')':'';
   if(planet.style.transform!==zoom)planet.style.transform=zoom;
   if(motion.user||p<=.15||p>=1||shot?.covered){
     if(!el.hidden)el.hidden=true;
     return p>=.83?1:0
   }
   if(w!==width||h!==height){
     width=w;height=h;ratio=Math.min(1.8,devicePixelRatio,Math.sqrt(2350000/(w*h)));
     el.width=Math.round(ratio*w);el.height=Math.round(ratio*h)
   }
   el.hidden=false;
   el.dataset.phase=p<.54?'globe':shape<.98?'burst':shot?'dive':'eye';
   c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h);
   c.save();c.translate(.5*w,.5*h);
   if(p<.685){
     const u=q(.16,.467,p),big=(1-u);
     const r=base*scale*(.421+big*big*(w/h<.872?3.4:1.36)+big*.128);
     const cy=r-base*scale*(.421+.099*big)+yShift+big*big*.134*h;
     network(p,t,big*big*w*.06,cy,r,q(.13,.199,p)*(1-q(.533,.651,p)),unit)
   }
   if(p>.535){
     const lookX=half*mx,lookY=half*my;
     const breath=1+.0065*sin(t*2.1);
     const eye=q(.55,.646,p);
     if(shot){
       c.translate(shot.x-w*.5,shot.y-h*.5);c.rotate(shot.roll);c.scale(shot.zoom,shot.zoom);
       c.translate(-lookX,-lookY)
     }else c.translate(0,yShift);
     c.save();
     // The lids stay still. Only the iris rolls behind their silhouette.
     if(shape>.26){
       const lid=q(.26,.99,shape);
       c.beginPath();
       for(const side of [-1,1])for(let j=0;j<=52;j++){
         const x=side*(1-j/26);
         const h=half*(.388*breath*Math.pow(1-x*x,1.6)+.69*(1-lid));
         c.lineTo(x*.92*half,h*side)
       }
       c.closePath();c.clip()
     }
     c.translate(lookX*eye,lookY*eye);
     c.rotate(.023*sin(t*.68)+.21*(1-eye));
     c.scale(1-mx*mx*1.37,1-my*my*2.1);
     const R=focal*breath;
     const rad=1.20*R;
     c.globalAlpha=eye;
     if(lens.naturalWidth)c.drawImage(lens,-rad,-rad,rad*2,rad*2);
     else{
       const grd=c.createRadialGradient(0,0,0,0,R);
       grd.addColorStop(0,'#000310');grd.addColorStop(.22,'#050d16');grd.addColorStop(.24,'#bde6ff');
       grd.addColorStop(.57,'#2d79c6');grd.addColorStop(.94,'#102f52');grd.addColorStop(1,'#62c4ff');
       c.fillStyle=grd;c.beginPath();c.arc(0,0,R,0,TAU);c.fill()
     }
     // The aperture dilates before the matched cut to the filmed cornea.
     c.fillStyle='#01050c';c.beginPath();c.arc(0,0,R*(.214+.092*q(.824,.867,p)),0,TAU);c.fill();
     c.globalCompositeOperation='lighter';
     const glintX=R*(-.44-mx*.58+(fx-.5)*.135),glintY=R*(-.45-my*.82+(fy-.5)*.081);
     const shine=eye*(1-q(.82,.86,p));
     sprite(glintX,glintY,R*.22,.7*shine);
     sprite(glintX,glintY,R*.082,.92*shine);
     sprite(glintX+R*.117,glintY-R*.057,R*.033,.89*shine);
     sprite(glintX+R*.056,glintY,R*.31,.21*shine,.088);
     ring(0,0,R*.955,'#c4ecff',1.06*unit,.54*eye,-2.99,-1.72);
     ring(0,0,R*1.02,'#9ed9ff',.78*unit,.31*eye);
     c.restore();
     if(!shot||shot.zoom<4)filaments(t,half,R,shape,breath)
   }
   c.restore();
   return q(.56,.651,p)
 }
 return {update}
}
