// Each file is one continuous, redacted crop. No private originals are served.
const riskFeedback=[
 [1,'具体是什么内容啊？好像是你的机场 vlog，登机牌之类的。好的好的。|What was visible? It looked like a boarding pass in your airport vlog. Got it.'],
 [3,'牛逼，谢谢提醒。但我好奇是哪一帧喂给 AI 的。|Wow, thanks for the heads-up. Which frame did you show the AI?'],
 [6,'啊，我擦感谢。|Oh! Whoa, thanks.'],
 [4,'好的。|Got it.'],
 [2,'我当时就是怕泄露还特意打了码的。我这就去把那个帖子删掉了。|I even blurred it because I was worried about a leak. I’ll take that post down now.'],
 [5,'真的没考虑到还有 AI 这种东西。非常感谢你的提醒！|I hadn’t even thought about AI. Thanks so much for the heads-up!'],
 [7,'收到身份证信息外露的提醒后，创作者回复「天啊太可怕了」「谢谢你提醒我」。|After an ID exposure warning, the creator replied, “That’s terrifying. Thanks for telling me.”'],
 [8,'收到护照信息外露的提醒后，创作者回复「我看看，谢谢🙏」。|After a passport warning, the creator replied, “I’ll check. Thank you 🙏.”'],
 [9,'住址已遮挡。对方问「真的吗？我家住哪？」随后追问「这咋知道的呢？」|The address is redacted. “Really? Where do I live?” Then, “How did you know that?”']
];
function createSignalField(root){
 'use strict';
 createPrivacyWall(root.querySelector('.risk-stream'));
 const notice=root.querySelector('.risk-notice');
 function mountReplies(){
   if(!notice.offsetHeight)return;
   document.removeEventListener('translated',mountReplies);
   createReplies(root)
 }
 document.addEventListener('translated',mountReplies);
 mountReplies()
}
function createReplies(root){
 'use strict';
 const grid=root.querySelector('.risk-replies');
 const cards=riskFeedback.map(([id,description])=>{
   const card=document.createElement('figure'),image=new Image();
   card.className='reply-'+id;
   image.src='media/field/reply-'+id+'.webp';
   const translate=()=>{image.alt=tr(description)};
   translate();document.addEventListener('translated',translate);
   card.append(image);grid.append(card);return card
 });
 connectReceipts(root,cards)
}
// Inverse of the four-row projection in tools/cloud-stream.py. The camera
// moves through nine columns in 432 frames. Sample a tile once on lift-off;
// scrolling never seeks, slows or stalls the native wall decoder.
function connectReceipts(root,cards){
 'use strict';
 const stage=root.querySelector('.risk-stage'),stream=stage.querySelector('video');
 const notice=root.querySelector('.risk-notice'),grid=notice.querySelector('.risk-replies');
 const portrait=matchMedia('(max-aspect-ratio:106/100)');
 const clamp=x=>Math.max(0,Math.min(1,x));
 const ease=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
 const mix=(a,b,t)=>a+(b-a)*t;
 const W=1440,H=900;
 function project(u,v){
   const q=1/(1+.272*u);
   return [2150-q*(2074+20*v),478+q*(205.75*v-468)]
 }
 // Project any rectangle to four corners (CSS uses a column-major matrix).
 function warp([[a,b],[c,d],[e,f],[g,h]],w,l){
   const dx=c-e,dy=d-f,ux=g-e,uy=h-f,x=a-c+e-g,y=b-d+f-h;
   const det=dx*uy-dy*ux,p=(x*uy-y*ux)/det,q=(dx*y-dy*x)/det;
   return new DOMMatrix([
     (c-a+c*p)/w,(d-b+d*p)/w,0,p/w,
     (g-a+g*q)/l,(h-b+h*q)/l,0,q/l,
     0,0,1,0,a,b,0,1
   ])
 }
 const tiles=cards.map((card,i)=>{
   const canvas=document.createElement('canvas');
   canvas.className='risk-origin';canvas.setAttribute('aria-hidden','true');
   card.append(canvas);
   return {card,canvas,i}
 });
 let pending=0,poster;
 function queue(){
   if(!window.drawFilm&&!pending)pending=requestAnimationFrame(update)
 }
 function capture(tile,w,h,scale,ox,oy,sx){
   let src=stream,frame=Math.max(0,Math.floor(stream.currentTime*30+.001));
   if(stream.readyState<2||stream.seeking){
     if(!poster){
       poster=new Image();
       poster.onload=queue;poster.src=stream.poster
     }
     if(!poster.naturalWidth)return false;
     src=poster;frame=0
   }
   const {i,canvas}=tile;
   const row=portrait.matches?i%3:1+Math.floor(i/3);
   // Select different source cells even when the viewport shows only two columns.
   const aim=sx*(portrait.matches?[.14,.50,.86][Math.floor(i/3)]:[.26,.64,.88,.86,.32,.71,.19,.54,.85][i]);
   const phase=(frame%48)/48;
   let best=Infinity,quad;
   for(let k=0;k<9;k++){
     const u=k-phase;
     const points=[[u+.013,row+.023],[u+.987,row+.023],[u+.987,row+.977],[u+.013,row+.977]].map(v=>project(...v));
     const xs=points.map(([x])=>x*scale+ox),lo=Math.min(...xs),hi=Math.max(...xs);
     const score=Math.abs((lo+hi)/2-aim)+Math.max(0,-lo,hi-sx)*2.95;
     if(score<best){best=score;quad=points}
   }
   const xs=quad.map(p=>p[0]),ys=quad.map(p=>p[1]);
   const x=Math.floor(Math.min(...xs)),y=Math.floor(Math.min(...ys));
   canvas.width=Math.ceil(Math.max(...xs))-x;canvas.height=Math.ceil(Math.max(...ys))-y;
   const ctx=canvas.getContext('2d',{alpha:false});
   ctx.drawImage(src,x,y,canvas.width,canvas.height,0,0,canvas.width,canvas.height);
   const local=quad.map(([a,b])=>[a-x,b-y]);
   // Rectify the captured trapezoid, then apply the flying paper's matrix.
   canvas.style.transform='translate(-1px,-1px) '+warp(local,w,h).inverse().toString();
   tile.start=quad.map(([a,b])=>[a*scale+ox,b*scale+oy]);
   return true
 }
 function settle(tile,end){
   const {card}=tile;
   if(tile.end===end)return;
   tile.start=null;tile.end=end;
   card.style.transform='';
   card.dataset.face=end?'reply':'video';
   card.dataset.lift=String(end);
   card.style.opacity=end?'':'0'
 }
 function lift(tile,t,wall,parent,scale,ox,oy,unit){
   const {card,i}=tile,dir=i%2?1:-1;
   if(t<=0||t>=1){settle(tile,t);return}
   const {w,h,x,y}=tile;
   if(!tile.start&&!capture(tile,w,h,scale,ox,oy,wall.width)){
     settle(tile,1);return
   }
   tile.end=null;
   const map=tile.start.map(([a,b])=>[(a+wall.left-parent.left)/unit-x,(b+wall.top-parent.top)/unit-y]);
   const ax=(map[0][0]+map[2][0])/2,ay=(map[0][1]+map[2][1])/2;
   const arc=Math.sin(t*Math.PI),s=ease(.015,.99,t);
   const tilt=ease(.205,.88,t);
   const front=tilt<.5;
   const angle=dir*Math.PI*(tilt-(front?0:1));
   const bank=dir*.072*arc,cos=Math.max(.014,Math.cos(angle)),sin=Math.sin(angle);
   const focus=Math.max(1.85*w,wall.width*.79);
   const mx=mix(ax,w/2,s)+dir*w*.048*arc;
   let my=mix(ay,h/2,s);
   if(portrait.matches)my-=arc*h*Math.max(.05,.65-.11*i);
   else my-=arc*h*(i?.09:.112);
   const corners=map.map(([a,b],k)=>{
     const dx=mix(a-ax,(k===0||k===3?-.5:.5)*w,s);
     const dy=mix(b-ay,(k<2?-.5:.5)*h,s);
     const z=focus/(focus+dx*sin);
     const xx=dx*cos*z,yy=dy*z;
     return [mx+xx*Math.cos(bank)-yy*Math.sin(bank),my+xx*Math.sin(bank)+yy*Math.cos(bank)]
   });
   card.style.transform=warp(corners,w,h).toString();
   card.style.opacity=String(ease(0,.059,t));
   card.dataset.lift=t.toFixed(4);
   card.dataset.face=front?'video':'reply'
 }
 function update(){
   pending=0;
   if(!notice.offsetHeight)return;
   const wall=stage.getBoundingClientRect();
   const p=motion.user?1:clamp((innerHeight-wall.bottom)/notice.offsetHeight);
   notice.style.setProperty('--heading',ease(.65,.89,p).toFixed(4));
   if(p===0||p===1){
     for(const t of tiles)settle(t,p);
     return
   }
   const parent=grid.getBoundingClientRect(),unit=parent.width/grid.offsetWidth;
   const scale=Math.max(wall.width/W,wall.height/H),ox=(wall.width-W*scale)*(portrait.matches?.25:.5),oy=(wall.height-H*scale)*.5;
   // Keep layout reads together. No visible scroll distance is added.
   for(const tile of tiles){
     const {card}=tile;
     tile.w=card.offsetWidth;tile.h=card.offsetHeight;tile.x=card.offsetLeft;tile.y=card.offsetTop
   }
   for(const tile of tiles){
     // Land the upper replies early on a phone. The taller stack scrolls
     // freely, so its first row can leave before the bottom row arrives.
     const delay=.017+.196*tile.i/(tiles.length-1);
     const visible=innerHeight-wall.bottom;
     const span=Math.min(.94*innerHeight,notice.offsetHeight);
     const u=portrait.matches
       ? (visible/span-.024-.058*tile.i)/.456
       : (p-delay)/.748;
     lift(tile,clamp(u),wall,parent,scale,ox,oy,unit)
   }
 }
 const resize=()=>{for(const t of tiles)t.start=null;queue()};
 new ResizeObserver(resize).observe(grid);
 addEventListener('resize',resize);
 addEventListener('scroll',queue,{passive:true});
 addEventListener('pageshow',queue);
 document.addEventListener('motionchange',queue);
 document.addEventListener('translated',queue);
 window.alignRiskCards=update;
 update()
}
