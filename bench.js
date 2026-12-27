// The dial uses aggregate model scores. A lit point means
// one count, never a model-to-item match (the snapshot contains no such matrix).
window.watchBoard=(()=>{
 'use strict';
 if(['#leaderboard','#abilities','#privacy','#method'].includes(location.hash)&&document.readyState!=='complete'){
   const html=document.documentElement;
   html.setAttribute('data-board-entry','');
   // A reload can restore a pixel offset from a different language.
   const anchor=location.hash;
   const reload=performance.getEntriesByType('navigation')[0]?.type==='reload';
   if(reload)history.scrollRestoration='manual';
   addEventListener('load',()=>requestAnimationFrame(()=>{
     if(reload){
       history.scrollRestoration='auto';
       if(location.hash===anchor&&!document.querySelector('dialog[open]')){
         document.querySelector(anchor)?.scrollIntoView({behavior:'instant'})
       }
     }
     html.removeAttribute('data-board-entry')
   }),{once:true})
 }
 const data=window.watchBench, models=data.leaderboard;
 const root=$('.lb-camera'), el=s=>$(s,root);
 const rank=el('#lb-scores'),optics=el('.lb-optics');
 const count=el('.lb-main'),name=el('.lb-label'),sources=el('.lb-sources');
 const total=data.question_count, m=data.model_count;
 const ease=(a,b,x)=>{const v=clamp((x-a)/(b-a));return v*v*(3-2*v)};
 const mix=(a,b,k)=>a+(b-a)*k;
 const esc=escapeText;
 const percentLimit=Math.min(100,Math.ceil(10*models[0].accuracy)*10);
 let selected=-1,focus=-1,locked=-1;
 let current=total,goal=total,rows=[],past=-1,dirty=true;
 const wake=()=>{dirty=true;document.dispatchEvent(new Event('observeframe'))};
 function refresh(force=false){
   const i=focus<0?locked:focus;
   if(!force&&selected===i)return;
   selected=i;
   const item=models[selected];
   rows.forEach((row,j)=>{
     row.classList.toggle('inspected',i===j);
     $('button',row).setAttribute('aria-pressed',String(locked===j))
   });
   goal=item?.correct??total;
   name.textContent=item?tr('答对 / |correct / ')+total:tr('评测题目|questions');
   count.textContent=String(goal);
   root.toggleAttribute('data-model',!!item);
   sources.innerHTML=item?
     '<span class="lb-model">'+esc(item.model)+'</span><strong>'+item.display_accuracy+'</strong>':
     '<span><b>'+m+'</b>'+tr('个参评模型|models tested')+'</span>';
   if(motion.user)current=goal;
   wake()
 }
 function choose(i){
   locked=i;focus=-1;refresh(true)
 }
 function populate(){
   const date=el('time');
   date.dateTime=data.snapshot;date.textContent=data.snapshot.replaceAll('-','.');
   const modelHeading=tr('模型|Model'), right=tr('答对|Correct');
   const countHeading='<th scope="col" aria-label="'+right+'" title="'+right+'"><span>'+right+'</span><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 9l4 4 8-9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" fill="none"/></svg></th>';
   const ruler=Array.from({length:6},(_,k)=>'<i>'+Math.round(percentLimit*k/5)+'</i>').join('');
   const accuracy=tr('正确率|Accuracy');
   const tokens=tr('平均 Token|Avg tokens'),perQuestion=tr('/ 题|/ question');
   const perMillion=tr('/ 百万 Token|/ 1M tokens');
   $('thead',rank).innerHTML='<tr><th scope="col">#</th><th scope="col">'+modelHeading+' · '+m+'</th>'+
     '<th class="lb-range" aria-hidden="true"><div>'+ruler+'</div></th>'+countHeading+
     '<th scope="col" aria-label="'+accuracy+'"><span>'+accuracy+'</span><span class="lb-short" aria-hidden="true">'+tr('正确率|Acc.')+'</span></th>'+
     '<th scope="col" class="lb-tokens">'+tokens+' <span>'+perQuestion+'</span></th>'+
     '<th scope="col" class="lb-yield">'+right+' <span>'+perMillion+'</span></th></tr>';
   $('tbody',rank).innerHTML=models.map((r,i)=>{
     const lead=r.rank<=3?' class="podium"':'',tie=r.tied?' data-tie="'+(models[i-1]?.rank===r.rank?'end':'start')+'"':'';
     const model=esc(r.model),max=10000*r.accuracy/percentLimit;
     return '<tr'+lead+tie+' style="--length:'+max+'%"><td>'+(r.tied?'<span class="lb-equal">=</span>':'')+num(r.rank)+'</td>'+
       '<th scope="row"><button type="button" aria-pressed="false">'+model+'</button></th>'+
       '<td class="lb-range" aria-hidden="true"><div class="lb-track"><b></b></div></td>'+
       '<td class="lb-good">'+r.correct+'</td><td class="lb-rate">'+r.display_accuracy+'</td>'+
       '<td class="lb-tokens">'+esc(r.avg_tokens_display??'—')+'</td>'+
       '<td class="lb-yield">'+esc(r.correct_per_million_display??'—')+'</td></tr>'
   }).join('');
   rows=$$('tbody tr',rank);
   rows.forEach((row,i)=>{
     row.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&focus!==i){focus=i;refresh()}});
     row.addEventListener('click',()=>choose(locked===i?-1:i));
     row.addEventListener('keydown',e=>{
       if(e.key==='Escape'){choose(-1);return}
       if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
       e.preventDefault();e.stopPropagation();
       const next=e.key==='Home'?0:e.key==='End'?m-1:(i+(e.key==='ArrowDown'?1:-1)+m)%m;
       $('button',rows[next]).focus();choose(next)
     });
   });
   rank.onpointerleave=()=>{focus=-1;refresh()};
   refresh(true)
 }
 el('.lb-rules').onclick=()=>read('计分规则|Scoring',protocol.slice(0,2).map(([q,a])=>'<h3>'+tr(q)+'</h3><p>'+tr(a)+'</p>').join(''));
 document.addEventListener('translated',populate);
 populate();
 // Each question contributes one point. The coprime step spreads the lit
 // points across the eight orbits without repeating a count.
 const grid=el('.lb-grid');
 const g=optics.getContext('2d'),scope=el('.lb-focus'),readout=el('.lb-readout'),TAU=2*Math.PI;
 const points=[],bands=8,steps=bands*(bands-1)/2;
 const extra=Math.min(2,Math.floor(total/steps)),base=total-extra*steps;
 const gcd=(a,b)=>b?gcd(b,a%b):a;
 let stride=Math.max(1,Math.round(total*.381966));
 while(gcd(total,stride)!==1)stride++;
 for(let band=0;band<bands;band++){
   const n=Math.floor(base/bands)+extra*band+Number(band<base%bands);
   for(let k=0;k<n;k++){
     const id=points.length;
     points.push({a:k/n*TAU+band*.271,band,id,u:id*stride%total})
   }
 }
 const spark=document.createElement('canvas');spark.width=spark.height=72;
 const sg=spark.getContext('2d'),shine=sg.createRadialGradient(36,36,0,36,36,36);
 ['#fff','#97d8ffcc','#3296ff4c','#258dff1a','#1260ed00'].forEach((s,i)=>shine.addColorStop([0,.11,.28,.57,1][i],s));
 sg.fillStyle=shine;sg.fillRect(0,0,72,72);
 let w,h,cx,cy,r,dp,t=0,last=-1,pointer=0;
 let lanes=[],laneRows,arrival=-1,spotlight=false;
 // Measure real tracks and columns once per layout. The film and website
 // use different type sizes, but share the same score endpoints.
 function measureLanes(box){
   const shift=parseFloat(root.style.getPropertyValue('--lb-shift'))||0;
   lanes=rows.map((row,i)=>{
     const track=$('.lb-track',row).getBoundingClientRect(),bounds=row.getBoundingClientRect();
     const tokens=$('.lb-tokens',row).getBoundingClientRect();
     const left=bounds.left-box.left,x=track.left-box.left;
     return {left,right:bounds.right-box.left,y:track.top-box.top+track.height/2-shift,
       height:bounds.height,x,end:x+track.width*models[i].accuracy*100/percentLimit,
       tokens:tokens.width?tokens.left-box.left:bounds.right-box.left}
   });
   laneRows=rows
 }
 function resize(){
   // A rotated device can resize the view while the headings recede.
   // Measure the unprojected dial so its number still sits at its centre.
   const projection=grid.style.transform;
   if(projection)grid.style.transform='';
   const box=root.getBoundingClientRect(),target=scope.getBoundingClientRect();
   measureLanes(box);
   if(projection)grid.style.transform=projection;
   w=box.width;h=box.height;
   cx=target.left-box.left+target.width*.5;cy=target.top-box.top+target.height*.5;
   r=Math.min(target.width,target.height)*.438;
   dp=Math.min(2,devicePixelRatio,Math.sqrt(2760000/(w*h)));
   const width=Math.round(w*dp),height=Math.round(h*dp);
   if(optics.width!==width||optics.height!==height){optics.width=width;optics.height=height}
   dirty=true
 }
 new ResizeObserver(resize).observe(scope);
 function dash(x,y,z,a,ratio=1){
   g.globalAlpha=clamp(a);g.drawImage(spark,x-z,y-z*ratio,2*z,2*z*ratio)
 }
 function stroke(ink,lw,a){g.lineWidth=lw;g.strokeStyle=ink;g.globalAlpha=clamp(a);g.stroke()}
 function arc(rad,color,width,a,from=0,to=TAU){
   g.beginPath();g.arc(cx,cy,rad,from,to);stroke(color,width,a)
 }
 function loc(a,band,pulse){
    const u=a+t*(.026+.004*band)*(band%2?-1:1),rx=r*(.664+.033*band);
    const tilt=.23*Math.cos(t*.44+band*.21)+pointer;
    const v=rx*(1+.031*Math.sin(u*4+band*1.04+t*.76)+Math.sin(u*2-t*.4+band)*.028);
    const z=Math.cos(u+band*.8+t*.26),y=v*Math.sin(u);
    return [cx+v*Math.cos(u)+y*tilt*.12,cy+y*(.979-Math.abs(tilt)*.07)+r*z*.066+Math.sin(3*u+t*.7)*pulse,z,u]
 }
 // The audio ring travels on a shallow arc. On a phone both ends are
 // near the upper-right corner, so its path passes through the centre first.
 function carriage(p,source){
   if(!source||p>=.64)return {x:cx,y:cy,s:1,tilt:0,opening:1,rad:r};
   const u=ease(.074,.64,p),swing=Math.sin(Math.PI*u);
   const v=Math.min(h,innerHeight),size=Math.min(v,w);
   const [ox,oy]=source.anchor,turn=cx>w*.5;
   const x=mix(ox,cx,u)-(turn?.315:.032)*w*swing;
   const y=mix(oy,cy,u)+(turn?.245:.023)*v*swing;
   const rad=mix(source.radius,r,u)+swing*size*(turn?.178:.112);
   return {x,y,rad,s:rad/r,tilt:(turn?-.06:.105)*swing,opening:1-.155*swing}
 }
 function projected(lens,x,y){
   x=(x-cx)*lens.s;y=(y-cy)*lens.s;
   return [lens.x+x+y*lens.tilt,lens.y+y*lens.opening-.32*x*lens.tilt]
 }
 // Trace a clockwise edge, starting at the upper-left. The eight bands
 // keep their winding while the corners round off. No random point resets.
 function contour(box,u){
   const n=(u-Math.floor(u))*4,k=Math.floor(n),a=box[k],b=box[(k+1)%4];
   return [mix(a[0],b[0],n-k),mix(a[1],b[1],n-k)]
 }
 function bend(box,angle,side,amount,X,Y){
   const pt=contour(box,angle/TAU+.375),wave=Math.sin(amount*Math.PI);
   const dx=X-pt[0],dy=Y-pt[1],lift=wave*side*.19;
   return [pt[0]+dx*amount-dy*lift,pt[1]+dy*amount+dx*lift]
 }
 function drawTraces(p,lens,source){
   const a=ease(.012,.092,p)*(1-ease(.36,.57,p));
   if(a<.001)return;
   const unit=clamp(Math.min(w,innerHeight)/830,1.7)+.08;
   const weight=Math.max(.86,unit);
   const glow=Math.sin(ease(.025,.546,p)*Math.PI);
   // The two traces lift off the two tracked speakers, meet the moving
   // aperture and disappear into its rotating tick marks.
   g.save();g.globalCompositeOperation='lighter';
   for(let j=0;j<2;j++){
     const sign=j?1:-1,box=source.outlines[j];
     for(let strand=0;strand<6;strand++){
       const lag=strand*.012+j*.028;
       const amount=ease(.075+lag,.404+lag,p);
       const offset=(strand-2.5)*.023*Math.sin(amount*Math.PI);
       const radius=r*((j?.948:.734)+offset);
       const opacity=a*(strand===0?.97:glow*(.4-.044*strand));
       const sample=u=>{
         const ang=(u-.375)*TAU;
         const [xx,yy]=projected(lens,cx+Math.cos(ang)*radius,cy+Math.sin(ang)*radius);
         return bend(box,ang,sign,amount,xx,yy)
       };
       g.beginPath();
       for(let n=0;n<=100;n++)g.lineTo(...sample(n/100));
       stroke(strand?'#559ef0':'#a8dfff',strand?.64:weight*1.14,opacity);
       if(strand)continue;
       for(let k=0;k<4;k++){
         const [sx,sy]=sample(k/4);
         dash(sx,sy,weight*19,opacity*(1-amount));
         const u=t*.116+k/4+amount*sign*.14;
         const [x0,y0]=sample(u),spread=weight*(12+glow*10);
         dash(x0,y0,spread,opacity*.95);
         dash(x0,y0,spread*1.54,opacity*.67,.052)
       }
     }
   }
   g.restore()
 }
 function drawCarrier(p,lens,source){
   const {x,y,rad}=lens;
   const a=ease(.012,.092,p)*(1-ease(.36,.57,p));
   if(a<.001)return;
   const weight=Math.max(.86,clamp(Math.min(w,innerHeight)/830,1.7)+.08);
   const glow=Math.sin(ease(.025,.546,p)*Math.PI);
   const glyph=a*(.45+.55*source.icon);
   // Continue the three short arcs and the signal bars from the footage.
   g.save();
   g.translate(x,y);
   g.transform(1,-.32*lens.tilt,lens.tilt,lens.opening,0,0);
   g.globalAlpha=glyph*.953*(1-ease(.21,.409,p));
   g.fillStyle='#041325';g.beginPath();g.arc(0,0,rad,0,TAU);g.fill();
   g.globalCompositeOperation='lighter';
   const edge=g.createRadialGradient(0,0,rad*.42,0,0,rad*1.16);
   edge.addColorStop(0,'#0e47940b');edge.addColorStop(.73,'#217be65d');
   edge.addColorStop(.784,'#4dadff9d');edge.addColorStop(1,'#228aff00');
   g.globalAlpha=glyph*glow;g.fillStyle=edge;g.fillRect(-rad*1.2,-rad*1.2,rad*2.4,rad*2.4);
   const open=ease(.138,.465,p);
   for(let j=0;j<3;j++){
     const angle=t*.413+j*TAU/3+open*.53;
     g.beginPath();g.arc(0,0,rad,angle,angle+TAU*(.286+.04*open));
     stroke('#b5e5ff',1.15*weight,glyph);
     dash(Math.cos(angle)*rad,Math.sin(angle)*rad,rad*.15,a*glow*.94)
   }
   for(let j=0;j<100;j++){
     const head=j<50,k=head?j/50:(j-50)/49;
     const angle=head?TAU*k:Math.PI*(1+k);
     const u=ease(.13+.043*k,.432+.027*k,p);
     const target=angle+(head?1:-1)*.48*u+(head?0:Math.PI*(k-.5)*u);
     const rx=rad*mix(head?.26:.554,head?.515:.58,u);
     const ry=rad*mix(head?.26:.423,head?.515:.58,u);
     const [dx,dy]=recordReports.waveGlyph(j,source.strength);
     const X=mix(dx*rad,rx*Math.cos(target),u),Y=mix(dy*rad,ry*Math.sin(target),u);
     const point=Math.max(1.42,weight*1.85);
     g.fillStyle='#e7f7ff';g.globalAlpha=glyph*(1-.24*open);
     g.fillRect(X-point*.5,Y-point*.5,point,point)
   }
   g.restore();
 }
 function drawDial(phase,opacity,source,lens){
   if(source&&phase<.57)drawTraces(phase,lens,source);
   const airy=ease(.239,.579,phase)*opacity,A=r/165,k=Math.max(.7,A);
   g.save();g.translate(lens.x,lens.y);
   g.transform(lens.s,-.32*lens.tilt*lens.s,lens.tilt*lens.s,lens.s*lens.opening,0,0);
   g.translate(-cx,-cy);
   const size=1.36*r;
   g.globalCompositeOperation='lighter';
   if(airy>.001){
     const cloud=g.createRadialGradient(cx,cy,r*.24,cx,cy,size);
     [[0,'#1f77f413'],[.34,'#0c5acc22'],[.47,'#267ad433'],[.72,'#1c5fe808'],[1,'#003e9c00']].forEach(([p,v])=>cloud.addColorStop(p,v));
     g.globalAlpha=airy;g.fillStyle=cloud;g.fillRect(cx-size,cy-size,2*size,2*size);
     const head=t*.3-.5*Math.PI;
     arc(r*1.023,'#539fed',.7,.45*airy);
     arc(r*.549,'#9edbff',.84,.31*airy);
     arc(r*.515,'#439ef4',1,.27*airy);
     const amount=current/total;
     const start=-Math.PI*.5;
     for(let i=0;i<180;i++){
       const u=start+TAU*i/180,lw=i%15===0?1.35:.89;
       const on=i/180<amount,rad=i%15===0?1.107:i%5===0?1.073:1.048;
       const x=Math.cos(u)*r,y=Math.sin(u)*r;
       g.beginPath();g.moveTo(cx+x*1.014,cy+y*1.014);g.lineTo(cx+x*rad,cy+y*rad);
       stroke(on?'#acdeff':'#377ae2',lw,(on?.83:.16)*airy)
     }
     arc(r*.984,'#4386d0',2*k,.26*airy);
     arc(r*.984,'#a9e4ff',1.7*k,.9*airy,start,start+TAU*amount);
     for(let j=0;j<24;j++){
       const dir=j%2?1:-1,u=head*dir+j*2.399;
       arc(r*(.539+j%3*.019),'#96cffe',j%4===0?1.36:.62,(.17+.17*Math.sin(t*.7+j))*airy,u,u+.15+(j%5)*.26)
     }
     // Contours fold over the optical axis as the viewer moves.
     for(let j=0;j<21;j++){
       g.beginPath();
       for(let n=0;n<=124;n++){
         const a=n*TAU/124,base=.77+.074*Math.sin(4*a-t*.65+j*.062)+.092*Math.cos(3*a+t*.29+j*.078);
         const v=r*(base+(j-10)*.0062),xx=v*Math.cos(a),yy=v*Math.sin(a);
         g.lineTo(cx+xx+yy*pointer*.22,cy+yy);
       }
       stroke(j%4===0?'#9addff':'#3b96ff',k*(j%4===0?.96:.62),(.095+.05*Math.cos(j*.57+t))*airy);
     }
     for(let j=0;j<3;j++){
       const u=head+j*TAU/3,X=cx+r*.984*Math.cos(u),Y=cy+r*.984*Math.sin(u);
       arc(r*.984,'#d5f6ff',1.95*k,.8*airy,u-.23,u);
       dash(X,Y,r*.14,.98*airy);dash(X,Y,r*.3,.62*airy,.044)
     }
   }
   g.restore();
   g.globalCompositeOperation='lighter';
   const arriving=source&&phase<.68;
   for(const {a,band,id,u} of points){
      const [X,Y,z,angle]=loc(a,band,r*.024);
      const [destX,destY]=projected(lens,X,Y);
      const lag=(band>>1)*.024+.038*(u/total);
      const d=arriving?ease(.038+lag,.47+lag,phase):1;
      const alpha=arriving?ease(.016+.29*lag,.159+lag,phase):1;
      if(!alpha)continue;
      let x=destX,y=destY;
      const side=band%2?1:-1;
      const hot=clamp(current-u),twinkle=.72+.28*Math.sin(t*1.86+a*7+id);
      const bright=opacity*twinkle*alpha*(.12+.88*hot);
      const rad=k*(1+.41*z)*(.94+.25*Math.cos(3*a+t*.66));
      if(d<1){
        const box=source.outlines[band%2];
        [x,y]=bend(box,angle,side,d,destX,destY);
        if(id%3===0&&d>.018){
          const shift=.043*Math.sin(Math.PI*d);
          const tail=bend(box,angle,side,Math.max(0,d-shift),destX,destY);
          g.beginPath();g.moveTo(x,y);g.lineTo(...tail);
          stroke('#87d1ff',.77,bright*shift*15)
        }
      }
      if(hot&&rad>.96)dash(x,y,rad*7.2,bright*.65);
      g.globalAlpha=clamp(bright*(1+.28*z));g.fillStyle=z<0?'#67baff':'#cdf0ff';
      g.beginPath();g.arc(x,y,rad,0,TAU);g.fill()
   }
   g.globalAlpha=1;g.globalCompositeOperation='source-over';
   if(source&&phase<.57)drawCarrier(phase,lens,source)
 }
 // The optical dial sends a pulse to each row. End the pulse at the
 // measured score, leaving the text unobstructed as it travels.
 function pulse(lane,i,age,film,offset){
   if(age<0||age>1.32)return;
   const {left,x,end,height}=lane,y=lane.y+offset;
   const small=left<cx+r,scale=Math.max(.7,height/54);
   const launch=small?0:.43;
   const travel=ease(launch,launch+(film?.51:.32),age);
   const intensity=ease(.0,.12,age)*(1-ease(.76,1.32,age));
   if(!small&&age<.84){
     const angle=Math.atan2(y-cy,left-cx)*.74;
     const ax=cx+r*.92*Math.cos(angle),ay=cy+r*.92*Math.sin(angle);
     const bx=left-7*scale,dx=bx-ax;
     const at=u=>[ax+dx*(u+.19*Math.sin(TAU*u)/TAU),mix(ay,y,u*u*(3-2*u))];
     const head=clamp(age/launch),tail=clamp((age-.4)/launch);
     const power=intensity*(1-ease(.39,.82,age));
     g.beginPath();
     for(let j=0;j<=24;j++)g.lineTo(...at(mix(tail,head,j/24)));
     stroke('#67beff',scale*1.25,.61*power);
     for(let j=0;j<10;j++){
       const u=head-j*.042;
       if(u<tail)break;
       const [xx,yy]=at(u);
       dash(xx,yy+(j?Math.sin(i*8+j*24)*scale*3:0),scale*(j?5:17),power*(1-j*.095));
     }
     dash(bx,y,scale*33,power*ease(.31,.43,age));
   }
   if(age>=launch-.05){
     const front=mix(x,end,travel);
     // A very short trailing light leaves a precise, stable bar behind it.
     const strength=intensity*(1-ease(launch+.45,launch+.81,age));
     dash(front,y,scale*(small?7:23),strength);
     if(!small){
       dash(front,y,scale*46,strength*.88,.081);
       const flash=ease(.24,.51,age)*(1-ease(.59,1.2,age));
       const glow=g.createLinearGradient(left,0,lane.right,0);
       glow.addColorStop(0,'#127bff');glow.addColorStop(.4,'#0d54be');glow.addColorStop(1,'#072b63');
       g.globalAlpha=flash*.21;g.fillStyle=glow;g.fillRect(left,y-height*.48,lane.right-left,height*.96)
     }
   }
 }
 // The edit switches from the size of the test to the top model's result.
 // Drive the count and ring from the movie time, including random seeks.
 function hero(seconds){
   const lead=models[0],phase=ease(47.52,48.16,seconds),active=phase>=.5;
   if(active!==spotlight){
     spotlight=active;
     root.toggleAttribute('data-leader',active);
     count.textContent=active?lead.display_accuracy:String(total);
     name.textContent=active?tr('最高正确率|Top accuracy'):tr('评测题目|questions');
     sources.innerHTML=active?'<strong>'+esc(lead.model)+'</strong>':
       '<span><b>'+m+'</b>'+tr('个参评模型|models tested')+'</span>'
   }
   current=mix(total,lead.correct,ease(47.53,48.55,seconds));
   const dir=phase-(active?1:0);
   root.style.setProperty('--lb-focus',ease(47.05,47.82,seconds).toFixed(4));
   if(seconds>=47.5){
     const move='translateY('+(-dir*r*.27)+'px) scale('+(1-Math.abs(dir)*.45)+')';
     readout.style.transform=sources.style.transform=move;
     readout.style.opacity=sources.style.opacity=String(Math.abs(dir*2)-1<0?1-Math.abs(dir*2):0)
   }
 }
 function scores(seconds,film,panel){
   if(seconds<0||seconds>5.32||panel<.01)return;
   g.save();g.globalCompositeOperation='lighter';
   lanes.forEach((lane,i)=>pulse(lane,i,seconds-i*(film?.064:.032),film,19*(1-panel)));
   if(film){
     const first=lanes[0],bottom=lanes[m-1],v=window.stamp;
     const power=ease(47.07,47.49,v)*(1-ease(50.43,50.84,v));
     const end=-Math.PI*.5+TAU*current/total;
     // Follow the active arc down to 180 of 413, then let it breathe.
     if(power>0){
       const x=cx+r*.984*Math.cos(end),y=cy+r*.984*Math.sin(end);
       const k=power*(.86+.14*Math.cos(5*v));
       arc(r*.984,'#60bcff',r*.045,.24*power,-Math.PI*.5,end);
       dash(x,y,r*.24,k);dash(x,y,r*.4,k,.075);
       dash(first.end,first.y,first.height*.49,k);
       dash(first.end,first.y,first.height*1.25,k*.85,.048);
       const ring=ease(47.59,48.51,v);
       if(ring>0&&ring<1)arc(r*(.6+.68*ring),'#70bdff',1.7,.84*Math.sin(Math.PI*ring));
     }
     // A sweep across the usage metrics follows the accuracy highlight.
     const scan=ease(48.1,49.92,v);
     if(scan>0&&scan<1&&first.tokens<first.right){
       const gap=first.height,lo=first.y-gap*.5,hi=bottom.y+gap*.5;
       const y=mix(lo-gap,hi+gap,scan),width=first.right-first.tokens;
       const light=g.createLinearGradient(0,y-2.4*gap,0,y+.35*gap);
       light.addColorStop(0,'#327dff00');light.addColorStop(.87,'#267eed');light.addColorStop(1,'#56cbff00');
       g.fillStyle=light;g.globalAlpha=.33*Math.sin(Math.PI*scan);
       g.fillRect(first.tokens,lo,width,hi-lo);
       if(y>lo&&y<hi){
         g.beginPath();g.moveTo(first.tokens,y);g.lineTo(first.right,y);
         stroke('#83e6ff',1.55,.64*Math.sin(Math.PI*scan));
         dash(first.right,y,gap*.57,.98);dash(first.tokens,y,gap*.37,.75)
       }
     }
   }
   g.restore()
 }
 let cached=[],unfolding=false;
 // Carry a single resolved frame of the dial under the live
 // wireframe. The card outlines pick up its radius and centre exactly.
 function depart(exit){
   const moving=exit>0;
   if(!moving&&!unfolding)return;
   unfolding=moving;
   const slide=ease(0,.323,exit);
   grid.style.opacity=moving?(1-ease(.017,.323,exit)).toFixed(4):'';
   grid.style.transform=moving?'translate3d(0,'+(-12*slide)+'px,0) scale('+(1-.024*slide)+')':'';
   optics.style.opacity=moving?(1-ease(.092,.395,exit)).toFixed(4):''
 }
 function update(clock,dt,progress,exit,source,fx){
   if(!w||!r)resize();
   if(!w||!r)return;
   const quiet=motion.user;
   const leaving=exit>0&&!quiet,wasLeaving=unfolding;
   depart(leaving?exit:0);
   if(!dirty&&progress===past&&!quiet&&(leaving||!wasLeaving&&clock-last<.031))return;
   dirty=false;last=clock;past=progress;
   t=quiet?0:clock;pointer=quiet?0:(fx-.5)*.39;
   current=quiet?goal:mix(current,goal,1-Math.exp(-dt*9));
   if(Math.abs(current-goal)<.05)current=goal;
   const enter=quiet?1:progress;
   const film=!quiet&&!!window.drawFilm&&Number.isFinite(window.stamp);
   if(laneRows!==rows)measureLanes(root.getBoundingClientRect());
   if(quiet||enter<.6)arrival=-1;
   else if(arrival<0)arrival=clock;
   const seconds=film?window.stamp-45.84:arrival<0?-1:clock-arrival;
   // The plate is fully dark before names appear. All stagger and bar lengths
   // follow one camera coordinate, including when the viewer scrolls back.
   const lens=carriage(enter,source);
   const panel=ease(.489,.724,enter);
   const transform=lens.s!==1?'translate3d('+(lens.x-cx)+'px,'+(lens.y-cy)+'px,0) scale('+mix(1,lens.s,.79)+')':'';
   if(readout.style.transform!==transform)readout.style.transform=transform;
   root.style.setProperty('--lb-count',ease(.372,.544,enter).toFixed(4));
   root.style.setProperty('--lb-copy',ease(.514,.696,enter).toFixed(4));
   root.style.setProperty('--lb-grid',panel.toFixed(4));
   root.style.setProperty('--lb-bg',ease(.046,.349,enter).toFixed(4));
   root.style.setProperty('--lb-shift',((1-panel)*19).toFixed(2)+'px');
   if(film)hero(window.stamp);
   if(cached[0]!==enter||cached[1]!==rows||film){
     root.dataset.arrival=enter.toFixed(4);
     rows.forEach((row,i)=>{
       const delay=.158*i/(m-1);
       row.style.setProperty('--lb-row',ease(.491+delay,.654+delay,enter).toFixed(5));
       const age=seconds-i*.064;
       const run=film?ease(.43,.94,age):ease(.496+delay,.789+delay,enter);
       row.style.setProperty('--lb-run',run.toFixed(5))
     });
     cached=[enter,rows]
   }
   g.setTransform(dp,0,0,dp,0,0);g.clearRect(0,0,w,h);
   if(enter>0)drawDial(enter,1,source,lens);
   if(!quiet&&!leaving)scores(seconds,film,panel)
 }
 function geometry(){return {cx,cy,r,height:h}}
 return {update,choose,geometry,resize};
})();
