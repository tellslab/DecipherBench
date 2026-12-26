// Image-space registration only. The page makes no map requests. The white
// roof and the road bend are visible at both dates. Court paint is visible
// only in the aerial shot, so its outline is projected onto the satellite.
window.courtyardMatch=(()=>{
 const stills=['location-0','courtyard','location-1','location-2'].map(file=>{
   const img=new Image();img.decoding='async';
   img.onload=()=>document.dispatchEvent(new Event('observeframe'));
   img.src='media/field/'+file+'.webp';return img
 });
 const A=[[169,196],[490,248]],B=[[108,143],[208,139]],court=[154,140],ramp=[147,105];
 const mix=(x,y,p)=>x+(y-x)*p;
 const blend=(x,y,p)=>x.map((n,j)=>mix(n,y[j],p));
 const center=([x,y,w,h])=>[x+w*.5,y+h*.5];
 const turn=Math.atan2(52,321)+Math.atan2(4,100),z=Math.hypot(100,4)/Math.hypot(321,52);
 const angle=(p,a)=>[p[0]*Math.cos(a)-p[1]*Math.sin(a),p[0]*Math.sin(a)+p[1]*Math.cos(a)];
 return function draw(g){
   const {c,w,h,mobile,frame,story,solved,v,px,unit,t,quiet,stroke,frameLine,square,glow,ease,corners,lettering,point}=g;
   const f=quiet?(solved?179:0):(story??window.filmFrames.location.story(frame));
   // Leave the first shot untouched. A live crop of the walk then shrinks
   // into the evidence strip before the next underlying shot begins.
   if(f<=43||!stills.every(img=>img.naturalWidth))return;
   const [air,map,hoop,walk]=stills;
   const width=mobile?Math.min(w*.926,h*.718):Math.min(w*.528,h*.99);
   const height=Math.min(h*(mobile?.224:.456),width*.614);
   const cx=w*(mobile?.5:.693),cy=h*(mobile?.218:.405);
   const left=cx-width*.5,top=cy-height*.5;
   const full=[left,top,width,height],gap=unit*6;
   const westW=width*.52-gap*.5,miniW=(westW-gap)*.5;
   const miniH=Math.min(height*.34,miniW*.62),miniY=top+height-miniH;
   const west=[left,top,westW,height-miniH-gap];
   const east=[left+westW+gap,top,width-westW-gap,height];
   const stage=ease(43,57,f),extract=ease(43,65,f),split=ease(57,72,f);
   const join=ease(102,122,f),pull=ease(116,136,f),scale=unit*.94;
   const gold='#ffd49a',ice='#90e5ff';
   const halo=c.createRadialGradient(cx,cy,width*.07,cx,cy,width*.90);
   halo.addColorStop(0,'#071525');halo.addColorStop(.82,'#020813');halo.addColorStop(1,'#02081300');
   c.save();
   c.fillStyle=halo;c.globalAlpha=stage;c.fillRect(0,0,w,h);

   function panel(box,im,origin,size,rot,alpha,shade,edge=1){
     if(alpha<=0)return;
     c.save();c.beginPath();c.rect(...box);c.clip();
     c.globalAlpha=alpha;c.fillStyle='#071423';c.fillRect(...box);
     c.save();c.translate(...origin);c.rotate(rot);
     c.drawImage(im,0,0,im.naturalWidth*size,im.naturalHeight*size);c.restore();
     c.fillStyle='#011934';c.globalAlpha=alpha*shade;c.fillRect(...box);
     c.restore();
     frameLine(corners(box),alpha*edge,.077)
   }
   // On the way in, the satellite pushes left under the walking frame.
   // On the way out, the aerial rotates/scales until both fixed points match.
   const mapBox=blend([east[0]+width*.116*(1-split),...east.slice(1)],full,join);
   const airBox=blend([left,top+height*.16*(1-extract),...west.slice(2)],full,join);
   // Frame the ramp just above centre so that even a wide viewport keeps
   // the court in view below it as a reference for the final pin.
   const focus=blend([155,134],[ramp[0],117],pull);
   const near=mix(Math.max(width/253,height/188),Math.min(width/148,height/96),pull);
   const sm=mix(Math.max(east[2]/211,height/217),near,join);
   const mid=center(mapBox);
   function geo([x,y]){return [mid[0]+sm*(x-focus[0]),mid[1]+sm*(y-focus[1])]}
   const sa=mix(Math.max(westW/640,west[3]/360),sm*z,join),pivot=center(airBox);
   const anchor=blend([pivot[0]+sa*(A[0][0]-322),pivot[1]+sa*(A[0][1]-180)],geo(B[0]),join);
   const rotation=-join*turn;
   const drone=([x,y])=>{
     const [dx,dy]=angle([x-A[0][0],y-A[0][1]],rotation);
     return [anchor[0]+dx*sa,anchor[1]+dy*sa]
   };
   panel(mapBox,map,geo([0,0]),sm,0,split,.17);
   const aerial=ease(47,61,f)*(1-ease(112,124,f));
   panel(airBox,air,drone([0,0]),sa,rotation,aerial,.09,1-join);
   const labels=1-ease(103,113,f);
   if(labels>.001){
     lettering(tr('02:00  航拍|02:00  Aerial'),airBox[0]+px,airBox[1]+px*1.19,aerial*labels);
     lettering(tr('卫星图  /  北 ↑|Satellite  /  N ↑'),mapBox[0]+px,top+px*1.19,split*labels)
   }

   const scan=split*ease(63,82,f)*(1-ease(116,138,f));
   const zero=geo(court),goal=geo(ramp);
   // Trace the drone footprint as it rotates onto the older satellite image.
   function fromMap([x,y]){
     const [dx,dy]=angle([(x-B[0][0])/z,(y-B[0][1])/z],turn);
     return drone([A[0][0]+dx,A[0][1]+dy])
   }
   const bounds=[[127,130],[151,117],[182,149],[154,164]];
   const locked=ease(112,122,f);
   const courtPoint=p=>blend(fromMap(p),geo(p),locked);
   const footprint=bounds.map(courtPoint),aim=courtPoint(court);
   c.save();
   c.beginPath();c.rect(...full);c.clip();
   for(let j=-6;j<7&&scan>.02;j++){
     const x=zero[0]+j*width*.092,y=zero[1]+j*width*.092;
     stroke([[x,top],[x,top+height]],.146*scan,.6);
     stroke([[left,y],[left+width,y]],.146*scan,.6)
   }
   for(const j of [0,1]){
     const a=drone(A[j]),b=geo(B[j]),col=j?gold:ice;
     const level=ease(64+9*j,74+9*j,f)*(1-ease(115,124,f));
     if(!level)continue;
     const r=width*(.016+.002*Math.sin(t*4+j));
     stroke([a,b],.5*level,3.2,'#011221');
     c.setLineDash([5*unit,3*unit]);stroke([a,b],level,1.52,col);c.setLineDash([]);
     glow(blend(a,b,(t*.89+j*.43)%1),unit*10,level,col);
     for(const [n,pt] of [a,b].entries()){
       const alpha=level*(n?1:1-join);
       glow(pt,r*1.85,.7*alpha,col);
       c.globalAlpha=alpha;c.lineWidth=scale*1.56;c.strokeStyle=col;
       c.beginPath();c.arc(...pt,r,0,Math.PI*2);c.stroke();square(pt,2.1,alpha,col)
     }
     if(labels>0){
       const text=j?tr('弯路|Bend'):tr('白屋顶|White roof');
       lettering(text,b[0]+(j?1:-1)*r,b[1]+(j?1:-1)*(r+px*1.38),labels*level,j?'right':'left')
     }
   }
   const route=ease(112,122,f),step=ease(116,136,f),trace=ease(80,94,f);
   if(trace>.001){
     const loop=[...footprint,footprint[0]];
     stroke(loop,.72*trace,3.8,'#04152e');
     stroke(loop,.92*trace,1.55,ice);
     frameLine(footprint,trace,.18);
     const hit=trace*(1-route);
     glow(aim,unit*18,hit,ice);
     square(aim,2.24,hit);
   }
   if(route>.001){
     const bend=geo([169,117]),dot=step<.5?blend(zero,bend,step*2):blend(bend,goal,step*2-1);
     const line=step<.5?[zero,dot]:[zero,bend,dot];
     stroke(line,route,4.8,'#061832');stroke(line,route,1.45,ice);
     square(zero,2.8,route);glow(dot,unit*21,route);
     const pin=ease(127,136,f),pulse=quiet?0:(t*1.25)%1;
     for(const r of [.016,.024+.039*pulse]){
       c.lineWidth=scale*1.6;c.strokeStyle=gold;c.globalAlpha=pin*(r>.02?1-pulse:1);
       c.beginPath();c.arc(...goal,r*width,0,2*Math.PI);c.stroke()
     }
     square(goal,3.05,pin,gold);
     lettering(tr('球场|Court'),zero[0]-px*.75,zero[1]-px*1.3,route,'right');
     lettering(tr('步行机位|Camera'),goal[0]+px*1.51,goal[1]-px*.28,pin);
     lettering(tr('卫星图  /  北 ↑|Satellite  /  N ↑'),left+px,top+px*1.3,route)
   }
   c.restore();

   // Frame stamps come from the raw shot times plus the selected frame
   // offsets (27, 35 and 30 at 30 fps). Only flattened release stills are used.
   function sample(box,image,text,alpha,live=0){
     if(alpha<=0)return;
     const [x,y,W,H]=box;
     const k=Math.max(W/640,H/360);
     c.save();c.beginPath();c.rect(...box);c.clip();
     c.globalAlpha=alpha;
     if(live>0&&v.readyState>=2)c.drawImage(v,...box);else live=0;
     if(live<1){
       c.globalAlpha=alpha*(1-live);
       c.drawImage(image,x+W*.5-320*k,y+H*.5-180*k,640*k,360*k)
     }
     c.restore();
     frameLine(corners(box),alpha,.14);
     if(alpha*extract>.01)lettering(text,x+px*.82,y+px*1.04,alpha*extract)
   }
   const hoopBox=[left,miniY,miniW,miniH];
   const start=point(0,0),end=point(1,1);
   const shift=ease(113,126,f);
   const walkBox=blend([...start,end[0]-start[0],end[1]-start[1]],
     [left+(miniW+gap)*(1-shift),miniY,miniW,miniH],extract);
   const hoopOn=ease(52,66,f)*(1-ease(111,120,f));
   const walkOn=ease(43,50,f)*(1-ease(134,142,f));
   // Link each ground view to the registered image in turn.
   for(const [box,target,tone,a] of [
     [hoopBox,aim,ice,hoopOn*ease(81,94,f)],
     [walkBox,goal,gold,walkOn*ease(120,132,f)]
   ]){
     const src=[box[0]+box[2],box[1]+box[3]*.42];
     stroke([src,target],.63*a,3.45,'#04152e');
     stroke([src,target],.94*a,1.34,tone);
     glow(blend(src,target,a),unit*15,a,tone);square(src,2,a,tone)
   }
   sample(hoopBox,hoop,mobile?'02:09':tr('02:09  球场|02:09  Court'),hoopOn);
   sample(walkBox,walk,mobile?'02:11':tr('02:11  坡道|02:11  Ramp'),walkOn,1-ease(50,58,f));

   // Keep attribution with the satellite image, including the held frame.
   if(split>.01){
     const sz=Math.max(9,Math.min(px*.84,width/24));
     c.textBaseline='top';c.textAlign='right';c.font='500 '+sz+'px Manrope,sans-serif';
     c.globalAlpha=split;c.fillStyle='#051324';
     const s='© Esri, Vantor  /  2021',tw=c.measureText(s).width;
     const x=mapBox[0]+mapBox[2]-sz*.26,y=top+height-sz*1.79;
     c.fillRect(x-tw-sz*.92,y,tw+sz*.92,sz*1.53);
     c.fillStyle='#dceeff';c.fillText(s,x-sz*.46,y+sz*.19)
   }
   c.restore()
 }
})();
