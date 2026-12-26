// Analysis is registered to the public, flattened excerpts.
window.recordReports=(()=>{
 'use strict';
 const blue='#72bfff',ice='#b5e5ff',light='#f2f9ff',tau=2*Math.PI;
 const mix=(a,b,s)=>a+(b-a)*s,cl=v=>Math.max(0,Math.min(1,v));
 const ease=(a,b,v)=>{const u=cl((v-a)/(b-a));return u*u*(3-2*u)};
 function layout(i,w,h,mobile,ratio,q){
   // The phone and CSI shots carry their own camera and graphics. Reserve a
   // fixed aperture above the receipt so that every pixel keeps its place
   // when the answer arrives, including in the reduced-motion player.
   if(i===1||i===3){
     const film=!!window.drawFilm,short=h<=540;
     const safeH=mobile?(h<711?.22:.25):film?.615:short?.478:.542;
     const W=Math.min(w*(mobile?.975:.582),h*safeH*ratio),H=W/ratio;
     const x=mobile?.5:.7,y=mobile?(h<711?.213:.217):film?.427:.381;
     return {X:w*x-W/2,Y:h*y-H/2,W,H}
   }
   // The aerial view and the bridge recording retain their own zoom.
   const bridge=i===4;
   const base=mobile?Math.min(w*(bridge?1.18:1.19),h*.383*ratio):
     Math.min(w*(bridge?.687:.675),h*.79*ratio);
   const W=base*(1+q*(bridge?.088:.113)),H=W/ratio;
   const x=mobile?.5-q*(bridge?0:.09):(bridge?.702:.695)-q*(bridge?.008:.067);
   const y=(mobile?(bridge?.188:.232):.43)+q*(mobile?-.017:(bridge?-.025:-.024));
   return {X:w*x-W/2,Y:h*y-H/2,W,H}
 }
 const at=(b,u,v)=>[b.X+b.W*u,b.Y+b.H*v];
 const phrases=[
  [36,51,'A','最近怎么样？|How are you?'],[54,78,'B','嗯，我挺好的。|Yeah, I’m good.'],
  [81,126,'B','出来走走。|Just walking around.'],[132,177,'B','在这儿歇一会儿。|Just resting here.']
 ];
 // Position of each of the hundred points that carry the audio ring into the dial.
 function waveGlyph(j,level){
   const k=Math.floor(j/10),r=j%10;
   return [(k-4.5)*.116,(r-4.5)*(.03+.087*level[k])]
 }
 const maps=window.frameMeasures,cols=maps.w,rows=maps.h;
 function measure(i,f,j=0){
   const record=maps.clips[i], zones=record.zones;
   const frame=Math.max(0,Math.min(zones.length-1,f));
   record.data??=atob(record.bits);
   const [key,u,v,w,h]=zones[frame][j];
   const off=(frame*zones[0].length+j)*cols*rows/2;
   const dot=(x,y)=>{
     const n=x+cols*y,byte=record.data.charCodeAt(off+(n>>1));
     return (n&1?byte&15:byte>>4)/15
   };
   return {u,v,w,h,key,dot}
 }
 function corners([x,y,w,h]){return [[x,y],[x+w,y],[x+w,y+h],[x,y+h]]}
 function render(c,b,{w,h,mobile,q,elapsed,solved,age,beat,quiet,departure=0}){
   const {i,v,frame,X,Y,W,H}=b;
   if(i===1||i===3)return; // The overlays are part of the redacted plates.
   const t=quiet?0:elapsed;
   const min=Math.min(w,h);
   const unit=Math.max(.75,Math.min(2,min/(mobile?434:850)));
   const px=mobile?Math.max(10,min*.0245):Math.max(12,Math.min(25,min*.0205));
   const reveal=quiet?Number(solved):solved?Math.max(ease(.02,1.27,beat),q*.83):q;
   const lock=quiet?1:Math.max(ease(.18,1.08,age),q);
   const point=(u,v)=>at(b,u,v);
   const lerp=([x,y],[u,v],a)=>[mix(x,u,a),mix(y,v,a)];
   const stroke=(points,a=.85,n=1,color=ice)=>{
     if(a<=0)return;
     c.globalAlpha=cl(a);c.lineWidth=unit*n;c.strokeStyle=color;c.beginPath();
     for(const pt of points)c.lineTo(...pt);
     c.stroke()
   };
   const square=([x,y],r=1.2,alpha=.88,color=light)=>{
     const z=r*unit;
     c.fillStyle=color;c.globalAlpha=cl(alpha);c.fillRect(x-z,y-z,2*z,2*z)
   };
   const glow=([x,y],r,alpha=.9,color=blue)=>{
     if(alpha<=0||r<.1)return;
     const g=c.createRadialGradient(x,y,0,x,y,r);
     g.addColorStop(0,light);g.addColorStop(.11,color+'db');g.addColorStop(.43,color+'40');g.addColorStop(1,color+'00');
     c.globalAlpha=cl(alpha);c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
   };
   const frameLine=(quad,alpha=.78,l=.16)=>{
     stroke([...quad,quad[0]],alpha*.44,.86);
     for(const [k,p] of quad.entries()){
       const branch=[lerp(p,quad[(k+3)%4],l),p,lerp(p,quad[(k+1)%4],l)];
       stroke(branch,alpha*.68,3.5,'#031324');stroke(branch,alpha,1.25)
     }
   };
   const lettering=(title,x,y,a=1,side='left')=>{
     c.textAlign=side;c.textBaseline='middle';c.font='600 '+px+'px Manrope,"PingFang SC","Microsoft YaHei","VW SC",sans-serif';
     const tw=c.measureText(title).width;
     x=side==='left'?Math.max(px,x):Math.min(w-px,x);
     c.globalAlpha=.87*a;c.fillStyle='#031123';c.fillRect((side==='left'?x:x-tw)-px*.54,y-px*.81,tw+px*1.08,px*1.62);
     c.fillStyle='#e5f6ff';c.globalAlpha=a;c.fillText(title,x,y)
   };
   const ray=(a,d,alpha,step=0)=>{
     const knee=lerp(a,d,.58);
     if(Math.abs(a[0]-d[0])>Math.abs(a[1]-d[1]))knee[1]=a[1];else knee[0]=a[0];
     stroke([a,knee,d],.85*alpha,.86);
     square(a,1.66,alpha);square(d,1.36,alpha);
     const u=(t*.71+step)%1;
     const p=u<.46?lerp(a,knee,u/.46):lerp(knee,d,(u-.46)/.54);
     glow(p,unit*11,alpha);square(p,1.35,alpha)
   };
   const area=m=>[X+m.u*W,Y+m.v*H,m.w*W,m.h*H];
   // x and y follow the measured pixels. Only opacity and point size respond
   // to the moving read head. Nothing is inferred from behind a redaction.
   function scatter(m,box,a,head,depth=0){
     const [x,y,dx,dy]=box;
     const scale=Math.max(.58,Math.min(1.72,dx/210));
     for(let r=0;r<rows;r++){
       const v=(r+.5)/rows;
       for(let j=0;j<cols;j++){
         const value=m.dot(j,r);if(value<.145)continue;
         const u=(j+.5)/cols;
         const lightness=Math.exp(-Math.abs(u-head)*7.4);
         const tm=.51+.42*lightness+.07*Math.sin(j+3*r+t*3.4);
         const x0=x+u*dx,y0=y+v*dy;
         const dy0=depth*value*(.44+.56*lightness);
         const alpha=a*(.1+.93*value)*tm;
         if(depth&&value>.56&&j%3===0)stroke([[x0,y0],[x0,y0-dy0]],alpha*.47,.71,blue);
         const rad=scale*(.32+.77*value+.29*lightness);
         c.globalAlpha=cl(alpha);
         c.fillStyle=value>.68?light:blue;
         c.beginPath();c.arc(x0,y0-dy0,rad,0,tau);c.fill()
       }
     }
   }
   c.save();c.lineJoin='round';c.lineCap='round';
   if(i===0){
     // Overlay only the bright points on the actual cornea. The reported
     // six characters come from the supplied prop, never from this diagram.
     const m=measure(i,frame),rect=area(m);
     const [x,y,dx,dy]=rect;
     const u=.5-.5*Math.cos(t*2);
     const fade=lock*(.52+.48*reveal);
     scatter(m,rect,fade,u,.032*dy);
     const glint=[x+dx*.348,y+dy*.425,dx*.476,dy*.393];
     frameLine(corners(glint),fade,.189);
     const [l,r]=corners(glint),a=fade*(mobile?.75:1);
     const p=[r[0]+dx*.32,r[1]-dy*.52];
     const labelX=Math.min(w*(mobile?.966:.957)-px*(lang?5.43:4.64),p[0]+.38*dx),labelY=Math.max(h*(mobile?.124:.139),p[1]);
     const end=[labelX-px*.5,labelY+px*.92];
     if(end[0]>r[0]+px*.5&&end[1]<l[1]-px*.35){
       ray(r,end,a);
       stroke([end,[end[0]+px*(lang?5.5:4.7),end[1]]],a);
       lettering(tr('屏幕反光|Reflection'),labelX,labelY,a)
     }
     // Show the mean brightness in each column across the current crop.
     if(!mobile&&reveal>.02){
       const barWidth=Math.min(W*.095,w*.192),left=X+W*(m.u+m.w*.5)-barWidth*.5;
       const floor=h*.626;
       let last;
       for(let j=0;j<cols;j++){
         let intensity=0;
         for(let row=0;row<rows;row++)intensity+=m.dot(j,row)/rows;
         const pos=[left+barWidth*j/(cols-1),floor-Math.min(.059,intensity*.116)*h];
         if(last)stroke([last,pos],reveal*.9,.97);
         stroke([pos,[pos[0],floor+1]],reveal*(.13+Math.exp(-Math.abs(j/cols-u)*12)*.38),1.2);
         if(j%2===0)square(pos,1,reveal*.84);
         last=pos
       }
     }
   }else if(i===2){
     courtyardMatch({c,w,h,mobile,frame,story:b.story,solved,beat,v,px,unit,t,quiet,lock,stroke,frameLine,square,glow,ease,corners,lettering,point});
   }else if(i===4){
     const audio=window.bridgeSignal;
     const bands=(b.filtered?audio.cleanSpectrum:audio.rawSpectrum)[frame],lens=b.lens;
     const zoom=lens[8],spread=point(lens[4],lens[5])[0]-point(lens[0],lens[1])[0];
     const push=ease(1.12,4.5,zoom),split=ease(1.46,2.91,zoom);
     const traces=quiet?1:ease(1.62,3.92,zoom);
     const strength=Array.from({length:10},(_,k)=>Math.max(...bands.slice(3*k,3*k+3)));
     const R=Math.min(mobile?w*.072:w*.041,h*(mobile?.04:.077));
     const anchor=[w*(mobile?.871:.896),h*(mobile?.164:.291)];
     const wide=mobile?w*.91:Math.min(w*.468,h*.897),left=w*(mobile?.5:.708)-wide/2;
     const y=h*(mobile?.264:.534),amp=Math.min(wide*.102,h*(mobile?.039:.081));
     const level=lock*(.64+.36*reveal)*split;
     // One quiet acquisition across the two full figures, then two independent
     // tracks. The multiplier is the actual focal-length ratio of this frame.
     const [xL,yL]=point(lens[0],lens[1]),[xR,yR]=point(lens[4],lens[5]);
     const acquire=(1-split)*(1-ease(.02,.19,departure));
     const gap=Math.max(px*1.1,spread*.53),aTop=Math.min(yL,yR)-gap*1.24;
     if(acquire>.005){
       const trail=spread+gap*2,th=spread*2.5+gap*2.2,tx=xL-gap;
       frameLine(corners([tx,aTop,trail,th]),acquire*.99,.19);
       const scan=ease(0,38,frame-window.filmFrames.bridge.first),sy=aTop+scan*th;
       stroke([[tx,sy],[tx+trail,sy]],acquire*.71,1.15,blue);
       glow([tx+trail,sy],px*.86,.78*acquire);
       square([tx+trail,sy],1.58,acquire)
     }
     if(!b.filtered&&zoom<4.8){
       const z=1-ease(4.38,4.80,zoom),X=xR+gap+px*1.1,Y=aTop+px*.84;
       lettering(zoom.toFixed(1)+'×',X,Y,z);
       for(let j=0;j<15;j++){
         const dx=X+px*(.2*j-.43);
         stroke([[dx,Y+px*1.06],[dx,Y+px*(j%4?.86:.75)]],z*(j<=14*push?.97:.32),1.4)
       }
     }
     const outlines=[];
     for(let j=0;j<2;j++){
       const [x,y0]=point(lens[4*j],lens[4*j+1]);
       const rx=W*lens[4*j+2]+unit,ry=H*lens[4*j+3]+unit;
       const m=Math.max(rx,ry);
       const quad=corners([x-rx,y0-ry,2*rx,2*ry]);
       outlines.push(quad);frameLine(quad,.92*level,.214);
       const bend=lerp(quad[j?2:3],[left+wide*(j?.88:.12),y-amp*.49],.61);
       stroke([quad[j?2:3],bend,[left+wide*(j?.88:.12),y-amp*.49]],level*.57*traces,.88);
       for(let k=0;k<3;k++){
          const p=(t*.61+.333*k)%1;
          c.globalAlpha=level*.63*(1-p);c.strokeStyle=ice;c.lineWidth=unit*.98;c.beginPath();
          c.arc(x,y0,m*(1.17+p*.94),j?-.94:2.22,j?.96:4.08);c.stroke()
       }
     }
     // A and B are exactly the same time span. The four-channel filter
     // supplies the words; visible motion is only a timing check.
     const pass=b.filtered,source=pass?audio.cleanSpectrum:audio.rawSpectrum;
     const edge=pass?'#87e5ff':'#ffbe8c';
     const alphaPanel=traces*(quiet?1:Math.max(.86,lock))*(1-ease(.016,.13,departure));
     const aY=h*(mobile?.303:.596),aH=mobile?Math.min(h*.078,w*.178):Math.min(h*.138,wide*.241);
     const l0=left,l1=l0+wide;
     const tag=pass?tr('B   四通道降噪|B   Filtered · 4 channels'):tr('A   原声|A   Original audio');
     const pair=window.filmFrames.bridge,j=frame-pair.first,progress=j/(pair.count-1);
     const labelW=Math.max(px*5.58,wide*.194),sx=l0+labelW,sw=wide-labelW;
     const h0=aY-.25*aH;
     const compact=mobile&&w<370;
     const labelY=h0-px*1.22;
     const clean=pass&&(solved||window.drawFilm||!v.muted);
     const take=phrases.find(([s,e])=>frame>=s&&frame<e);
     const line=clean&&take?tr(take[3]):pass?tr('人声|Speech'):tr('风噪|Wind');
     const head=sx+progress*sw;
     c.globalAlpha=alphaPanel*.91;c.fillStyle='#031328';
     c.fillRect(l0,h0-2.37*px,wide,aH+px*2.51);
     const shadow=c.createLinearGradient(l0,0,l1,0);shadow.addColorStop(0,edge+'32');shadow.addColorStop(.69,edge+'04');
     c.fillStyle=shadow;c.fillRect(l0,h0-2.37*px,wide,2.34*px);
     const title=(txt,X,Y,color=light,align='left',size=1)=>{
       c.globalAlpha=alphaPanel;c.fillStyle=color;c.textBaseline='middle';c.textAlign=align;
       c.font='600 '+(px*size)+'px Manrope,"VW SC",sans-serif';
       c.fillText(txt,X,Y)
     };
     title(tag,l0+px*.61,labelY,edge,'left',compact?.9:1.03);
     title(line,l1-px*.62,labelY,light,'right',compact?.94:1.11);
     stroke([[l0,h0],[l1,h0]],alphaPanel*.78,1.03,edge);
     const labels=[tr('声谱|Audio'),tr('口型对时|Lip motion')];
     const base=h0+aH*.592;
     for(let i=0;i<2;i++){
       title(labels[i],l0+px*.57,i?base+.205*aH:h0+.306*aH,i?ice:edge,'left',mobile?.88:.925);
     }
     const n=pair.count;
     // Cached strips keep even the 32-bin spectrum off the hot path.
     if(!source.strip){
       const strip=document.createElement('canvas');
       strip.width=n*2;strip.height=64;
       const g=strip.getContext('2d');
       for(let k=0;k<n;k++)for(let m=0;m<32;m++){
         const power=source[k+pair.first][m];
         g.fillStyle=pass?'#75dbff':'#ffb476';g.globalAlpha=Math.pow(power,1.45);
         g.fillRect(k*2,62-2*m,1.95,1.95)
       }
       source.strip=strip
     }
     c.globalAlpha=alphaPanel*.71;c.drawImage(source.strip,sx,h0,sw,base-h0);
     const trace=pass?audio.wave:audio.rawWave;
     let prev;
     for(let m=0;m<n;m++){
       const id=pair.first+m,X=sx+m*sw/(n-1),a=alphaPanel*(m<=j?1:.4);
       const yy=h0+aH*.301;
       const hi=(trace[id*4]+trace[id*4+1])*.114*aH;
       stroke([[X,yy-hi],[X,yy+hi]],a*(pass?.95:.74),Math.max(.74,sw/n/unit*.29),light);
       const p=audio.mouth[id]==null?null:[X,base+aH*(.363-.32*audio.mouth[id])];
       if(p&&prev)stroke([prev,p],a,1.45,ice);
       if(m===j&&p){glow(p,unit*9,a);square(p,1.92,a)}
       prev=p
     }
     stroke([[sx,base],[l1,base]],alphaPanel*.48,.68);
     stroke([[head,h0],[head,h0+aH]],alphaPanel,1.31,light);
     glow([head,h0],px*.77,alphaPanel*.84,edge);
     const mouth=lerp(outlines[1][2],outlines[1][3],.5);
     const k=audio.mouth[frame]||0;
     stroke([mouth,[mouth[0]+px*.63,mouth[1]+px*.41],[mouth[0]+px*2.2,mouth[1]+px*.41]],alphaPanel,1.24,ice);
     glow(mouth,unit*(6+k*23),alphaPanel*(.55+.45*k));
     square(mouth,1.8,alphaPanel);
     frameLine(corners([l0,h0-px*2.37,wide,aH+px*2.51]),alphaPanel*.88,.07);
     b.contact={anchor,radius:R,outlines,mobile,icon:level,strength};
     const alpha=level*(1-ease(.018,.092,departure));
     if(alpha>0){
       const [x,y0]=anchor;
       c.fillStyle='#041325';c.globalAlpha=.91*alpha;c.beginPath();c.arc(x,y0,R,0,tau);c.fill();
       for(let j=0;j<3;j++){
         const a=t*.413+j*tau/3;
         c.beginPath();c.arc(x,y0,R,a,a+tau*.286);c.strokeStyle=ice;c.lineWidth=unit*1.15;c.globalAlpha=alpha;c.stroke()
       }
       for(let j=0;j<100;j++){
         const [dx,dy]=waveGlyph(j,strength);square([x+dx*R,y0+dy*R],Math.max(.75,R*.016),alpha)
       }
       glow(anchor,1.56*R,alpha*.16)
     }
   }
   c.restore()
 }
 return {layout,paint:render,waveGlyph}
})();
