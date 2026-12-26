// A reversible camera between consecutive pieces of evidence. Screen-space
// landmarks tie both original media elements and the optical overlay together.
function createCaseCamera(stage,plate,reg,deck){
 'use strict';
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
 canvas.className='case-light';canvas.hidden=true;
 $('.darkroom',stage).append(canvas);
 const tint=$('.photometry',stage),shade=$('.film-plane-falloff',stage);
 const mix=(a,b,t)=>a+(b-a)*t;
 const ease=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
 const PI=Math.PI,T=2*PI,ice='#b5e5ff',blue='#72bfff',snow='#f2f8ff';
 const sine=Math.sin,cos=Math.cos;
 const begin=.78,end=1.04,span=end-begin,count=cyberCases.length-1;
 const random=i=>{const r=sine(i*142.681+.741)*31693.458;return r-Math.floor(r)};
 let w,h,unit,time,shown=false,cursor=null;
 // No wheel interception. Limit camera speed only while traversing a cut.
 // Explicit navigation, reduced motion and distant jumps keep native timing.
 function follow(goal,dt,skip){
   if(skip||cursor===null||Math.abs(cursor-goal)>1.26)cursor=goal;
   const delta=goal-cursor;
   if(Math.abs(delta)<.0008)cursor=goal;
   else{
     const last=Math.floor(cursor-begin);
     const inside=last>=0&&last<count&&cursor<last+end;
     const dir=Math.sign(delta);
     let step=Math.min(Math.abs(delta)*(1-Math.exp(-dt*32)),dt*(inside?(dir>0?.32:.425):5));
     if(!inside){
       const candidate=dir>0?last+1:last;
       const edge=dir>0?candidate+begin:candidate+end;
       if(candidate>=0&&candidate<count&&(goal-edge)*dir>0)
         step=Math.min(step,Math.abs(edge-cursor)+dt*.29);
     }
     cursor+=dir*step
   }
   return cursor
 }
 function section(at){
   const k=Math.floor(at-begin);
   const t=(at-k-begin)/span;
   return k>=0&&k<count&&t>0&&t<1?{k,t}:null
 }
 function reset(){
   if(!shown)return;
   shown=false;canvas.hidden=true;
   delete stage.dataset.join;delete stage.dataset.travel;
   stage.style.removeProperty('--legibility');stage.style.removeProperty('--pass-dark');
   tint.style.opacity=shade.style.opacity=reg.style.opacity=reg.style.transform='';
   deck.style.opacity='';deck.inert=false;
   for(const v of plate.children){
     v.style.opacity=v.style.zIndex=v.style.clipPath='';
   }
 }
 function dot(x,y,r,col,alpha){
   if(alpha<=0)return;
   c.globalAlpha=alpha;c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,T);c.fill()
 }
 function stroke(points,col,width,alpha){
   if(alpha<=0)return;
   c.beginPath();c.moveTo(...points[0]);
   for(let j=1;j<points.length;j++)c.lineTo(...points[j]);
   c.strokeStyle=col;c.lineWidth=width;c.globalAlpha=alpha;c.stroke()
 }
 function glow(x,y,rx,ry,col,alpha,roll=0){
   if(alpha<=0||rx<.25||ry<.25)return;
   c.save();c.translate(x,y);c.rotate(roll);c.scale(rx,ry);
   const g=c.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,col);g.addColorStop(.23,col+'7a');g.addColorStop(.59,col+'21');g.addColorStop(1,col+'00');
   c.globalCompositeOperation='lighter';c.globalAlpha=alpha;c.fillStyle=g;
   c.fillRect(-1,-1,2,2);c.restore()
 }
 function arc(x,y,rx,ry,roll,a,b,col,l,alpha){
   if(alpha<=0)return;
   c.globalAlpha=alpha;c.lineWidth=l;c.strokeStyle=col;
   c.beginPath();c.ellipse(x,y,rx,ry,roll,a,b);c.stroke()
 }
 // Project an anchor in upright source coordinates onto a moving optical axis.
 // At the handoff both sides use absolute framing, independent of UI state.
 function place(box,uv,x,y,width,angle,weight,opacity,above){
   const {v,X,Y,W,H}=box,[u,r]=uv;
   const sx=X+u*W,sy=Y+r*H;
   const px=mix(sx,x,weight),py=mix(sy,y,weight);
   const z=Math.pow(width/W,weight),rot=angle*weight;
   const a=cos(rot)*z,b=sine(rot)*z;
   const M='matrix('+[a,b,-b,a,px-sx*a+sy*b,py-sx*b-sy*a].join(',')+')';
   v.style.width=W+'px';v.style.height=H+'px';
   v.style.transform=M+' translate3d('+X+'px,'+Y+'px,0)';
   v.style.opacity=clamp(opacity).toFixed(4);v.style.zIndex=above?'1':'0';v.style.clipPath='';
   if(box.active)reg.style.transform=M;
   function at(u,v){
     const dx=(u-uv[0])*W,dy=(v-uv[1])*H;
     return [px+dx*a-dy*b,py+dx*b+dy*a]
   }
   return {at,x:px,y:py,width:W*z,height:H*z,rot}
 }
 // The travel period is scroll-driven. Interpolate both sides to an absolute
 // camera while the active registration changes at the midpoint.
 function bridge(t,A,B,k){
   const entry=ease(0,.486,t),exit=ease(1,.514,t),fly=ease(.06,.94,t);
   const veil=ease(.06,.4,t)*(1-ease(.61,.96,t));
   const [,,u,v]=corneaShot.centers[k?0:A.frame];
   // Follow the single phone from its position in the shot to the centre
   // of the rectified screen.
   const phone=mix(.73,.54,ease(24,102,A.frame));
   const focus=[[u,v],[phone,.5],[.52,.76],[.54,.5]][k];
   const landing=[[.73,.5],[.476,.55],[.5,.5],[.44,.45]][k];
   const axis= [.52,.48,.44,.51][k],range=[.07,-.128,.13,.066][k];
   const x=w*(axis+(fly-.5)*range),y=h*(.496+(.5-fly)*.123-.054*sine(PI*fly));
   const roll=[-.091,.044,-.145,.087][k];
   const width=Math.max(w,h*1.35);
   // Sweep in viewport space. A full, zoomed source is up to 2.5 screens
   // wide, so moving its edge in texture space used to skip most of the shot.
   const sweep=k===1||k===2;
   const src=place(A,focus,x,y,width*[2.92,1.62,1.74,1.61][k],roll,entry,k===2?1-ease(.18,.62,t):sweep?1-ease(.61,.867,t):1-ease(.47,.701,t),false);
   const dst=place(B,landing,x,y,width*[1.46,1.78,1.72,1.33][k],-roll*.68,exit,sweep?ease(.122,.48,t):ease(.256,.514,t),true);
   const travel=clamp((t-.057)/.858);
   const curtain=travel*.78+.22*ease(0,1,travel);
   const edgeU=(padding)=>landing[0]+(w*curtain+padding*(2*curtain-1)-dst.x)/dst.width;
   const r=unit*(.073+1.02*ease(.227,.742,t));
   if(k===0){
     // A CSS circle percentage uses the normalized diagonal, not the width.
     const radius=100*r*Math.SQRT2/Math.hypot(dst.width,dst.height);
     B.v.style.clipPath='circle('+radius+'% at '+landing[0]*100+'% '+landing[1]*100+'%)';
     for(let j=0;j<3;j++){
       const R=r*(1+.035*j),phase=-2.1+j*T/3+fly*2;
       arc(x,y,R,R,0,phase,phase+1.86,ice,j===0?1.7:.94,veil*.91);
       glow(x+cos(phase)*R,y+sine(phase)*R,unit*.08,unit*.055,ice,veil*.91)
     }
     for(let j=0;j<141;j++){
       const th=T*random(j)+fly*1.26,d=r*(.96+random(j+71)*.18);
       const a=x+d*cos(th),b=y+d*sine(th);
       dot(a,b,j%8?.76:1.73,ice,.73*veil)
     }
   }else if(k===1){
     // Follow the phone edge onto the opening walk down the ramp.
     const dir=clamp(edgeU(.08*h));
     B.v.style.clipPath='inset(0 '+(100*(1-dir))+'% 0 0)';
     for(let j=0;j<4;j++){
       const a=dir-j*.046;
       const edge=[dst.at(a,0),dst.at(a,1)];
       stroke(edge,j?blue:snow,j?1:2,veil*(1-j*.17));
       for(let z=0;z<18;z++){
         const Y=(z/18+time*.116)%1;
         stroke([dst.at(a,Y),dst.at(a-.009,Y)],ice,2.3,veil*.74)
       }
       const p=dst.at(a,.62-.08*j);
       glow(...p,unit*.053,unit*.27,blue,veil*.61,dst.rot);
       glow(...p,unit*.14,unit*.013,snow,veil*.54,dst.rot)
     }
   }else if(k===2){
     // The map pin expands into the first pulse from the router.
     const R=Math.hypot(w,h)*(.005+.87*ease(.12,.825,t));
     const radius=100*R*Math.SQRT2/Math.hypot(dst.width,dst.height);
     B.v.style.clipPath='circle('+radius+'% at 50% 50%)';
     for(let j=0;j<3;j++){
       const r=R*(1-.16*j);
       arc(dst.x,dst.y,r,r,0,0,T,j?blue:ice,j?.96:1.68,veil*(.94-.25*j));
       for(let z=0;z<4;z++){
         const angle=z*T/4+fly*.8+j*.23;
         const a=dst.x+r*cos(angle),b=dst.y+r*sine(angle);
         glow(a,b,unit*.055,unit*.012,blue,veil*.8,angle+PI/2);dot(a,b,1.55,snow,veil)
       }
     }
   }else{
     // Six CSI traces converge on the waveform of the bridge recording.
     const span=50*(1-ease(.217,.671,t));
     B.v.style.clipPath='inset('+span+'% 0 '+span+'% 0)';
     const data=window.bridgeSignal,open=ease(.1,.77,t);
     for(let j=0;j<180;j++){
       const track=j%6,clock=j/179;
       // Start each group of particles on its own A–F signal strip.
       const a=src.at(.13+.74*clock,.15+.14*track);
       const p=dst.at(.14+clock*.72,mix(.51,.448,open));
       const v=data.wave[Math.round(clock*719)],range=unit*.123*v*(.4+.6*sine(t*PI));
       const k=ease(.067,.67,t-.12*random(j));
       const xx=mix(a[0],p[0],k),yy=mix(a[1],p[1],k)+unit*.156*sine(k*PI)*sine(j*.235);
       const len=range*k;
       stroke([[xx,yy-len],[xx,yy+len]],j%3?blue:ice,1.28,veil*(.4+.6*v));
       dot(xx,yy,1.46,snow,veil);
       if(j%30===0)glow(xx,yy,unit*.033,unit*.06,blue,veil*.9)
     }
     for(let j=0;j<2;j++){
       const m=B.lens;
       const p=dst.at(m[j*4],m[j*4+1]);
       for(let a=0;a<3;a++){
         const R=unit*(.025+.11*(1-open)+a*.015);
         arc(...p,R,R,0,-.98+PI*j,.82+PI*j,ice,1.5,veil*open)
       }
     }
   }
   c.globalAlpha=1
 }
 function render(shot,first,second,clock,width,height){
   const {k,t}=shot;
   w=width;h=height;unit=Math.min(w,h);
   time=clock;shown=true;
   if(canvas.width!==reg.width||canvas.height!==reg.height){
     canvas.width=reg.width;canvas.height=reg.height
   }
   canvas.hidden=false;
   c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);c.clearRect(0,0,w,h);
   c.lineCap='round';c.lineJoin='round';c.globalAlpha=1;
   if(stage.dataset.join!==String(k))stage.dataset.join=k;
   stage.dataset.travel=t.toFixed(4);
   const side=1-ease(.01,.26,t)+ease(.716,.991,t);
   const labels=1-ease(0,.19,t)+ease(.76,1,t);
   const visible=labels>.68;
   stage.style.setProperty('--legibility',labels.toFixed(4));
   deck.style.opacity=labels;deck.inert=!visible;
   shade.style.opacity=.15+.85*side;
   tint.style.opacity=side*[.53,.04,.04,.02,.03][first.active?k:k+1];
   stage.style.setProperty('--pass-dark',(1-side).toFixed(4));
   // Stay on the registered map until the pulse clears the pin.
   reg.style.opacity=1-(k===2?ease(.18,.484,t):ease(0,.184,t))+ease(.824,1,t);
   bridge(t,first,second,k);
   return labels
 }
 return {follow,section,render,reset}
}
