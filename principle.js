// Case 01 reuses the same released take, shot tracking and recorded GT as the showcase.
(()=>{
 'use strict';
 const root=$('#principle'),local=s=>$(s,root);
 const video=local('video'),toggle=local('.principle-toggle'),slider=local('input');
 const item=cyberCases.find(c=>c.key==='reflection'), frames=clips[item.src].frames;
 const centers=window.corneaShot.centers, fps=30;
 const zoom=local('canvas').getContext('2d'),box=local('.pr-focus g');
 const steps=[
   {frame:3,title:'手机没入镜，光进来了|Light reaches the camera',
    detail:'画面右侧的眼睛里有一小块亮斑。屏幕的光在角膜上反射，摄像头拍下了这道倒影。|The phone stays off camera. Its light reflects off the cornea and appears as a small patch in the eye on the right.'},
   {frame:56,title:'亮度相同，位置不同|Same total, different shapes',
    detail:'第 1 帧和第 57 帧的亮斑位置不同。把各处的亮度加起来，两帧都得到 628。曲线只保留了总数。|The light shifts between frames 1 and 57. Both maps sum to 628. The curve keeps only that total.'},
   {frame:75,title:'AI 还需要分辨什么？|What must AI distinguish?',
    detail:'AI 需要从倒影里分辨不同按键的视觉反馈，才能按顺序提出六位候选。一个波峰只说明反光变亮了。|AI would need to tell the keys apart from their visual feedback and infer their order. A peak just means the reflection got brighter.'},
   {frame:105,title:'六位数字从哪来？|Where did the digits come from?',
    detail:'第一题揭晓的数字直接取自拍摄题表。这是评分用的标准答案（GT）。这道展示题没有可核验的模型独立作答记录。|Case 01 displays the test PIN from the recording log. This is the grading key. We have no independent model answer to verify for this case.'}
 ];
 const rail=local('.pr-steps'),track=local('.pr-track'),ticks=$$('.pr-meter i',root);
 const buttons=steps.map((s,i)=>{
   const b=document.createElement('button');
   b.type='button';b.dataset.step=i+1;
   b.innerHTML='<span class="pr-step-title"><small>STEP '+num(i+1)+'</small><strong></strong></span>'+
     '<span class="pr-detail"><span class="pr-copy"></span><span class="pr-example"></span></span>';
   b.onclick=()=>select(s.frame);
   rail.append(b);
   return b
 });
 // Use the existing per-frame highlight measurements from tools/measure-shots.py.
 // They describe the photographed light only. The test PIN comes from the case record.
 const {w,h,clips:measures}=window.frameMeasures, packed=atob(measures[item.src].bits);
 const stride=w*h/2;
 const brightness=frames.map((_,i)=>{
   let total=0;
   for(let p=i*stride;p<(i+1)*stride;p++){
     const b=packed.charCodeAt(p);
     total+=(b>>4)+(b&15)
   }
   return total
 });
 const low=Math.min(...brightness),span=Math.max(...brightness)-low||1;
 const line=brightness.map((n,i)=>i+','+(36-32*(n-low)/span).toFixed(2)).join(' ');
 local('.pr-wave').innerHTML='<polygon points="0,40 '+line+' 119,40"/><polyline points="'+line+'"/>';
 // These two views have identical sums in the published 4-bit map.
 // The maps retain spatial information that cannot be seen in the line.
 const pair=[0,56],heightOf=i=>36-32*(brightness[i]-low)/span;
 const guide=document.createElementNS('http://www.w3.org/2000/svg','line');
 guide.setAttribute('x1',0);guide.setAttribute('x2',pair[1]);
 guide.setAttribute('y1',heightOf(0));guide.setAttribute('y2',heightOf(pair[1]));
 local('.pr-wave').append(guide);
 for(const [j,i] of pair.entries()){
   const dot=document.createElement('span');
   dot.className='pr-guide';
   dot.style.left=100*i/(frames.length-1)+'%';
   dot.style.top=(5+heightOf(i)*90/40)+'%';
   dot.textContent=j?'B':'A';
   dot.setAttribute('aria-hidden','true');
   local('.pr-plot').append(dot)
 }
 function renderMap(canvas,f){
   canvas.width=w;canvas.height=h;
   const c=canvas.getContext('2d');
   for(let j=0;j<w*h;j++){
     const byte=packed.charCodeAt(f*stride+(j>>1));
     const v=(j%2?byte&15:byte>>4)/15;
     c.fillStyle='rgb('+(9+210*v*v)+','+(23+221*v)+','+(43+212*Math.sqrt(v))+')';
     c.fillRect(j%w,Math.floor(j/w),1,1)
   }
 }
 function explain(){
   const example=i=>$('.pr-example',buttons[i]);
   const icons=[
     '<rect x="6" y="1" width="12" height="22" rx="2"/><path d="M10 20h4"/>',
     '<path d="M1 12Q12-3 23 12Q12 27 1 12Z"/><circle cx="12" cy="12" r="4"/>',
     '<path d="M2 7h5l2-3h6l2 3h5v13H2Z"/><circle cx="12" cy="13" r="4"/>'
   ];
   example(0).innerHTML=['屏幕|Screen','角膜|Cornea','镜头|Camera'].map((label,i)=>
     '<span><svg aria-hidden="true" viewBox="0 0 24 24">'+icons[i]+'</svg>'+tr(label)+'</span>').join('<i aria-hidden="true"></i>');
   example(1).innerHTML=pair.map((f,j)=>
     '<span><canvas aria-hidden="true"></canvas><span><small>'+(j?'B':'A')+' · '+tr('第 '+(f+1)+' 帧|Frame '+(f+1))+'</small><b>'+brightness[f]+'</b></span></span>'
   ).join('<i>=</i>');
   $$('canvas',example(1)).forEach((canvas,i)=>renderMap(canvas,pair[i]));
   const cells=digits=>'<span class="pr-digits">'+Array.from(digits,d=>'<b>'+d+'</b>').join('')+'</span>';
   example(2).innerHTML='<span>'+tr('待判断的六位数|Digits to infer')+'</span>'+cells('??????');
   example(3).innerHTML='<span>'+tr('拍摄答案 · GT|Recorded GT')+'</span>'+cells(item.result)
 }
 let current=-1,last=-1,visible=false,held=false,raf=0;
 function draw(frame,force=false){
   const f=clamp(frame,frames.length-1);
   if(f===last&&!force)return;
   last=f;
   const step=Math.floor(f/fps);
   if(step!==current||force){
     current=step;
     buttons.forEach((b,i)=>{
       b.setAttribute('aria-pressed',String(i===step));
       $('.pr-detail',b).hidden=i!==step;
       ticks[i].style.setProperty('--fill',i<step?1:0)
     });
     local('.pr-count').textContent=num(step+1)+' / 04';
     root.dataset.phase=step+1
   }
   const time='00:0'+frames[f].toFixed(3);
   const count=String(f+1).padStart(3,'0')+' / '+frames.length;
   ticks[step].style.setProperty('--fill',(f%fps+1)/fps);
   local('.pr-frame').textContent=count;
   local('.pr-now span').textContent=time;
   slider.value=f;
   slider.setAttribute('aria-valuetext',count+' · '+time);
   track.style.setProperty('--pos',(100*f/(frames.length-1))+'%');
   const x=Math.round(centers[f][2]*1920),y=Math.round(centers[f][3]*1080);
   box.setAttribute('transform','translate('+x+' '+y+')');
   if(video.readyState>=2&&!video.seeking){
     zoom.drawImage(video,x-180,y-77,360,154,0,0,360,154)
   }
 }
 function playhead(){return Math.floor(video.currentTime*fps+.0001)}
 function playback(){
   use(toggle,video.paused?'play':'pause');
   label(toggle,video.paused?'播放实拍片段|Play footage':'暂停实拍片段|Pause footage');
   cancelAnimationFrame(raf);
   function loop(){
     if(!video.seeking)draw(playhead());
     if(!video.paused)raf=requestAnimationFrame(loop)
   }
   loop()
 }
 function translatePanel(){
   buttons.forEach((b,j)=>{
     const s=steps[j];
     $('strong',b).textContent=tr(s.title);
     $('.pr-copy',b).textContent=tr(s.detail)
   });
   explain();
   draw(playhead(),true);playback()
 }
 function select(frame){
   held=true;video.pause();
   if(!video.readyState)video.load();
   video.currentTime=(frame+.1)/fps;
   draw(frame,true)
 }
 local('.pr-compare').onclick=()=>select(pair[1]);
 slider.oninput=()=>select(+slider.value);
 video.addEventListener('loadeddata',()=>draw(playhead(),true));
 video.addEventListener('seeked',()=>draw(playhead(),true));
 function sync(){
   if(visible&&!held&&!motion.quiet)video.play().catch(playback);
   else video.pause()
 }
 toggle.onclick=()=>{
   held=!video.paused;
   if(!held&&motion.user&&!motion.blocked)video.play().catch(playback);
   else sync()
 };
 video.defaultPlaybackRate=video.playbackRate=.25;
 video.addEventListener('play',playback);
 video.addEventListener('pause',playback);
 document.addEventListener('translated',translatePanel);
 document.addEventListener('motionchange',sync);
 translatePanel();
 new IntersectionObserver(([entry])=>{
   visible=entry.intersectionRatio>=.32;
   sync()
 },{threshold:[0,.32]}).observe(root)
})();
