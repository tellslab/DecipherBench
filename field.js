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
 createCaseFrames(root.querySelector('#field-notes'));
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
   image.src='media/field/reply-'+id+'.webp'+(id===9?'?v=2':'');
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

// The five diagrams are schematic. They never use original frames or identifying data.
function createCaseFrames(section){
 'use strict';
 const art=section.querySelector('.case-art');
 const rows=[...section.querySelectorAll('button')];
 const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
 const use=id=>'<use href="#note-'+id+'"/>';
 function tower(x,y,w,h){
   const a=w*.43,d=w*.31;
   const grille=repeat(Math.floor(h/9)-1,i=>{
     const v=-8-9*i;
     return `M0 ${v}l${-w} ${-d}M0 ${v}l${a} ${-d}`;
   });
   return `<g transform="translate(${x} ${y})">
     <path d="M0 0l${-w} ${-d}v${-h}l${w} ${d}z" fill="url(#note-wall)"/>
     <path d="M0 0l${a} ${-d}v${-h}l${-a} ${d}z" fill="#083360"/>
     <path d="M0 ${-h}l${-w} ${-d} ${a} ${-d} ${w} ${d}z" fill="#82dfff" fill-opacity=".76"/>
     <path d="${grille}" stroke="#9bdeff" stroke-width="1" opacity=".8"/>
     <path d="M${-w*.67} ${-d*.67}v${-h} M${-w*.32} ${-d*.32}v${-h}" opacity=".62"/>
     </g>`
 }
 const plots=`<path d="M26 176l194 77 194-70-194-77z" fill="#087bbd" fill-opacity=".24" stroke-dasharray="4 4"/>
    <path d="M26 183l194 78 194-72M76 203l185-72M81 155l194 79M174 236l189-73M154 130l192 76" opacity=".68"/>
    <path d="M114 181l104-39 109 40-104 40z" fill="#33b0fe" fill-opacity=".55" stroke="#dffcff" stroke-width="2.8"/>
    ${tower(144,176,43,49)}${tower(283,177,57,78)}${tower(218,193,68,120)}${tower(312,204,36,39)}
    <path d="M75 89h39l25 26m158-4 28-34h53M102 215H58l-21 21" stroke-dasharray="3 3"/>
    <g fill="#dcfaff"><circle cx="75" cy="89" r="3"/><circle cx="378" cy="77" r="3"/><circle cx="37" cy="236" r="3"/></g>`;
 const identity=`<rect x="69" y="61" width="247" height="153" rx="10" fill="#0f5487"/>
    <rect x="96" y="81" width="257" height="155" rx="10" fill="url(#note-wall)" stroke-width="2.5"/>
    <path d="M96 108h257M96 199h257" opacity=".7"/>
    <circle cx="156" cy="143" r="18" fill="#8ddaff"/>
    <path d="M120 184q5-27 36-27t36 27z" fill="#8ddaff"/>
    <path d="M213 131h109m-109 19h77m-77 21h55" stroke-width="6"/>
    <path d="M112 95h62m9 0h17" stroke-width="5"/>
    <path d="M114 219h223" stroke-width="13" stroke-dasharray="3 5 2 6 4 3"/>
    <circle cx="313" cy="173" r="28" fill="#064477" stroke="#e5fcff"/>
    <path d="M285 173h56m-50-16h45m-45 32h45m-23-44c-19 14-19 43 0 56 19-13 19-42 0-56" stroke="#d8f5ff"/>`;
 const location=`<path d="M43 168l160-61 193 61-150 87z" fill="url(#note-wall)"/>
    <path d="M77 155l202 80m-157-97 197 74m-144-92 115 38 54-8M110 197l158-70M170 224l167-75m-80 95-38-24 129-59" stroke-width="3" opacity=".75"/>
    <ellipse cx="220" cy="187" rx="70" ry="27" stroke-dasharray="5 4"/>
    <ellipse cx="220" cy="187" rx="37" ry="13" fill="#76d8ff" fill-opacity=".3"/>
    <path d="M220 187C205 162 169 132 169 101a51 51 0 1 1 102 0c0 31-36 61-51 86Z" fill="url(#note-pin)" stroke-width="2.8" stroke="#e5feff"/>
    <circle cx="220" cy="101" r="19" fill="#092e62" stroke="#f0feff" stroke-width="3"/>`;
 const flight=`<path d="M74 78h292q12 0 12 12v45a13 13 0 0 0 0 26v45q0 12-12 12H74q-12 0-12-12v-45a13 13 0 0 0 0-26V90q0-12 12-12Z" fill="url(#note-wall)" stroke-width="2.6"/>
    <path d="M298 79v139" stroke-width="2.8" stroke-dasharray="6 6"/>
    <path d="M322 108v83m8-83v83m10-83v83m14-83v83" stroke-width="5"/>
    <path d="M335 108v83m13-83v83M87 106h48m70 0h60M87 192h84m49 0h45" stroke-width="2"/>
    <path d="M94 153q92-61 170 0" stroke-dasharray="3 6"/>
    <circle cx="94" cy="153" r="5"/><circle cx="264" cy="153" r="5"/>
    <path transform="translate(178 133) rotate(-28)" fill="#deffff" d="M47 0Q45-5 34-5H12L-8-37H-18L-9-5H-31L-39-16H-45L-41 0-45 16H-39L-31 5H-9L-18 37H-8L12 5H34Q45 5 47 0Z"/>`;
 const mask=`<rect x="82" y="61" width="276" height="170" rx="4" fill="url(#note-wall)" stroke-width="2"/>
    <path d="M108 87h119M108 117h221m-221 25h162m-162 27h221m-221 26h190" stroke-width="5" opacity=".85"/>
    <path d="M100 117h155m-71 52h158" stroke="#06172e" stroke-width="19"/>
    ${repeat(48,i=>`<rect x="${144+(i%12)*12}" y="${119+Math.floor(i/12)*13}" width="12" height="13" stroke="none" fill="#81daff" opacity="${.18+.71*(Math.sin(i*77)+1)/2}"/>`)}
    <path d="M157 104h-26v26m145-26h26v26m-145 57h-26v-26m145 26h26v-26" stroke="#f0ffff" stroke-width="3"/>`;
 const scenes=[plots,identity,location,flight,mask];
 art.innerHTML=`<svg viewBox="0 0 620 490" fill="none" focusable="false">
   <defs>
     <linearGradient id="note-wall" x2=".5" y2="1"><stop stop-color="#217dc4"/><stop offset="1" stop-color="#062654"/></linearGradient>
     <linearGradient id="note-pin" x2=".4" y2="1"><stop stop-color="#c8f5ff"/><stop offset="1" stop-color="#208ff1"/></linearGradient>
     <linearGradient id="note-glass" x1="0" x2="1" y2=".8"><stop stop-color="#328fe2" stop-opacity=".65"/><stop offset=".33" stop-color="#063b7d" stop-opacity=".88"/><stop offset=".68" stop-color="#071c40" stop-opacity=".95"/><stop offset="1" stop-color="#1477cb" stop-opacity=".54"/></linearGradient>
     <linearGradient id="note-sheen" x2=".91" y2=".25"><stop stop-color="#66c2ff" stop-opacity=".05"/><stop offset=".42" stop-color="#66c2ff" stop-opacity=".07"/><stop offset=".422" stop-color="#b3e8ff" stop-opacity=".18"/><stop offset=".6" stop-color="#6ac9ff" stop-opacity="0"/></linearGradient>
     <linearGradient id="note-edge" x2=".8" y2="1"><stop stop-color="#9be4ff"/><stop offset=".25" stop-color="#428df8"/><stop offset=".53" stop-color="#defbff"/><stop offset="1" stop-color="#53c6ff"/></linearGradient>
     <linearGradient id="note-scan"><stop stop-color="#5acfef" stop-opacity="0"/><stop offset="1" stop-color="#7cdcff" stop-opacity=".42"/></linearGradient>
     <pattern id="note-grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" stroke="#83c7ff" stroke-width=".7" opacity=".35"/></pattern>
     <g id="note-reel">
       <rect width="440" height="294" fill="url(#note-glass)" stroke="url(#note-edge)" stroke-width="2"/>
       <path d="M0 26h440M0 268h440" stroke="#85dcff" opacity=".7"/>
       <path d="M10 13h420M10 281h420" stroke="#b2edff" opacity=".74" stroke-width="10" stroke-dasharray="12 12"/>
       <rect width="440" height="242" y="26" fill="url(#note-grid)"/>
     </g>
     <clipPath id="note-crop"><rect width="440" height="242" y="26"/></clipPath>
   </defs>
   <g stroke="#4697e2" opacity=".4" stroke-dasharray="2 6">
     <path d="M9 67h587M28 456h580M53 30v443m514-443v443"/>
     <circle cx="308" cy="248" r="228"/>
   </g>
   <g transform="matrix(1 -.15 0 1 25 87)" opacity=".34">${use('reel')}</g>
   <g transform="matrix(1 -.15 0 1 61 115)" opacity=".55">${use('reel')}</g>
   <g transform="matrix(1 -.15 0 1 97 143)" opacity=".75">${use('reel')}</g>
   <g transform="matrix(1 -.15 0 1 133 171)">
     <g class="case-film">
       ${use('reel')}
       <g clip-path="url(#note-crop)">
         ${scenes.map((scene,i)=>`<g class="case-scene" data-selected="${i===0}" stroke="#b3ecff" stroke-width="1.65" stroke-linejoin="round">${scene}<text x="23" y="64" fill="#ceeeff" stroke="none" font-family="Plex,monospace" font-size="18">0${i+1}</text></g>`).join('')}
         <rect y="26" width="440" height="242" fill="url(#note-sheen)"/>
         <g class="case-scan"><rect x="-110" width="110" height="294" fill="url(#note-scan)"/><path d="M0 0v294" stroke="#d5fbff" stroke-width="2"/></g>
       </g>
       <path d="M-1 32V0h36M405 0h35v32M-1 262v32h36m370 0h35v-32" stroke="#dafbff" stroke-width="3"/>
       <path d="M410 47v18m-9-9h18M21 238h18m-9-9v18M410 229v18m-9-9h18" stroke="#ace6ff" stroke-width="1.6"/>
     </g>
   </g>
 </svg>`;
 const scenesInFilm=art.querySelectorAll('.case-scene');
 let active=0,timer,visible=false,held=false;
 function cycle(){
   clearTimeout(timer);
   if(!visible||motion.quiet||held)return;
   timer=setTimeout(()=>select((active+1)%rows.length),4800)
 }
 function select(i){
   rows[active].setAttribute('aria-pressed','false');
   scenesInFilm[active].dataset.selected='false';
   active=i;
   rows[i].setAttribute('aria-pressed','true');
   scenesInFilm[i].dataset.selected='true';
   cycle()
 }
 rows.forEach((row,i)=>{
   row.addEventListener('pointerenter',event=>{
     if(event.pointerType==='mouse'&&!motion.quiet){held=true;select(i)}
   });
   row.addEventListener('focus',()=>{held=true;select(i)});
   row.addEventListener('click',()=>{held=true;select(i)})
 });
 const list=section.querySelector('ol');
 function release(){
   held=list.contains(document.activeElement);
   cycle()
 }
 list.addEventListener('pointerleave',release);
 list.addEventListener('focusout',()=>queueMicrotask(release));
 new IntersectionObserver(entries=>{
   visible=entries.at(-1).isIntersecting;
   section.classList.toggle('in-view',visible);
   cycle()
 }).observe(section);
 document.addEventListener('motionchange',cycle);
}
