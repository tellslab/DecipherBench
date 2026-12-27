// Case 01. Cue points refer to the supplied illustration, never the case footage.
(()=>{
 'use strict';
 const root=$('#principle'), local=s=>$(s,root);
 const video=local('video'), toggle=local('.principle-toggle');
 const steps=[
   {frame:16,title:'定位反光帧|Spot the reflection',
    clue:'手机在镜头外，眼中却闪过一道弧光。|The phone is out of frame. A glint appears in the eye.',
    read:'放大这道弧光，能看见屏幕的轮廓。|The glint reveals the outline of a screen.',
    result:'反光帧|Frame',value:'00:02.4',top:'原始反光|Reflection',tag:'00:02.4',bottom:'弧面反光|Curved surface',mark:'8×'},
   {frame:118,title:'展开曲面倒影|Flatten the image',
    clue:'角膜有弧度，屏幕的边缘也随之弯曲。|The curve of the cornea bends the screen’s edges.',
    read:'将倒影铺平，四处光斑落在不同的按键上。|Four bright spots now fall on different keys.',
    result:'键盘布局|Keypad',value:'3 × 4',top:'曲面展开|Flat view',tag:'3 × 4',bottom:'倒置键盘|Inverted keys',mark:'4 处光斑|4 spots'},
   {frame:180,title:'对照光点与按键声|Match light to sound',
    clue:'四次按键声，在波形上留下四个峰。|Four taps leave four peaks in the waveform.',
    read:'同一时刻亮起的光点，显示按键的先后顺序。|The flashes at each peak show the tap order.',
    result:'已对齐|Matched',top:'按键轨迹|Tap sequence',bottom:'同步光点|Flashes'},
   {frame:233,title:'保护输入隐私|Keep your PIN private',
    clue:'即使屏幕没入镜，倒影也可能暴露部分数字。|The reflection can expose part of a PIN.',
    read:'输入密码前，先关掉摄像头。|Pause your camera before entering a PIN.',
    result:'测试码|Test PIN',value:'4 ∗ 9 ∗',top:'测试结果|Test PIN',tag:'已遮挡|Masked',bottom:'输入前暂停摄像头|Pause the camera',mark:''}
 ];
 const taps=[144,158,174,186], times=['00:02.8','00:03.5','00:04.3','00:04.9'];
 const boundaries=[0,64,130,198,266], fps=20;
 const rail=local('.pr-steps'), track=local('.pr-track'), ticks=$$('.pr-meter i',root);
 const buttons=steps.map((s,i)=>{
   const b=document.createElement('button');
   b.type='button';b.dataset.step=i+1;
   b.innerHTML='<span class="pr-step-title"><small>STEP '+num(i+1)+'</small><strong></strong></span>'+
     '<span class="pr-detail"><span></span><span></span><span></span><span></span><span class="pr-result"><span></span><b></b></span></span>';
   b.onclick=()=>select(s.frame);
   rail.append(b);
   return b
 });
 // Stylized keyframes and tap peaks on the illustration’s 2.4–5.4 s scale.
 const points=taps.map(f=>((f-136)/2+.5)/31);
 const strip=local('.pr-strip');
 for(let i=0;i<31;i++){
   const tile=document.createElement('i');
   if(points.some(x=>Math.floor(x*31)===i))tile.className='pr-hit';
   strip.append(tile)
 }
 let lines='';
 for(let i=0;i<500;i++){
   const x=(i+.5)/500;
   const peak=Math.max(...points.map(p=>Math.exp(-Math.abs(x-p)*160)));
   const amp=(.43+.57*Math.abs(Math.sin(i*7.3)*Math.cos(i*1.7)))*4+20*peak;
   lines+='M'+(2*i+1)+' '+(24-amp).toFixed(1)+'v'+(amp*2).toFixed(1)
 }
 local('.pr-wave').innerHTML='<path d="'+lines+'"/>';
 const markers=points.map((x,i)=>{
   const b=document.createElement('button');b.type='button';
   b.style.left=(x*100)+'%';b.innerHTML='<span>'+times[i]+'</span>';
   b.onclick=()=>select(taps[i]+2);track.append(b);return b
 });
 let current=-1,hit=-1,visible=false,held=false,raf=0;
 function draw(force=false){
   const frame=Math.floor(video.currentTime*fps+.001);
   const step=steps.findIndex((_,i)=>frame<boundaries[i+1]||i===steps.length-1);
   const count=step===2?taps.filter(f=>f<=frame).length:0;
   const s=steps[step];
   if(force||step!==current){
     current=step;
     buttons.forEach((b,j)=>{
       b.setAttribute('aria-pressed',String(j===step));
       $('.pr-detail',b).hidden=j!==step;
       ticks[j].style.setProperty('--fill',j<step?1:0)
     });
     local('.pr-count').textContent=num(step+1)+' / 04';
     local('.pr-top b').textContent=tr(s.top);
     local('.pr-bottom b').textContent=tr(s.bottom);
     local('.pr-bottom span').textContent=tr(s.mark||'');
     hit=-1
   }
   if(count!==hit){
     hit=count;
     markers.forEach((m,j)=>m.classList.toggle('pr-current',count===j+1));
     const sequence=count+' / 4';
     local('.pr-top span').textContent=step===2?(times[count-1]||'00:02.4'):tr(s.tag);
     if(step===2)local('.pr-bottom span').textContent=sequence;
     $('.pr-result b',buttons[step]).textContent=s.value||sequence
   }
   ticks[step].style.setProperty('--fill',clamp((frame-boundaries[step])/(boundaries[step+1]-boundaries[step])).toFixed(3))
 }
 function playback(){
   use(toggle,video.paused?'play':'pause');
   label(toggle,video.paused?'播放示意动画|Play simulation':'暂停示意动画|Pause simulation');
   cancelAnimationFrame(raf);
   function loop(){
     draw();
     if(!video.paused)raf=requestAnimationFrame(loop)
   }
   loop()
 }
 function translatePanel(){
   buttons.forEach((b,j)=>{
     const s=steps[j];
     $('strong',b).textContent=tr(s.title);
     const parts=$$('.pr-detail>span',b);
     [tr('线索|Clue'),tr(s.clue),tr('推演|Insight'),tr(s.read)].forEach((text,i)=>parts[i].textContent=text);
     $('.pr-result span',b).textContent=tr(s.result);
     label(markers[j],tr('查看按键时刻 |Inspect tap at ')+times[j])
   });
   draw(true);playback()
 }
 function select(frame){
   held=true;video.pause();
   if(!video.readyState)video.load();
   video.currentTime=(frame+.1)/fps;
   playback()
 }
 function sync(){
   if(visible&&!held&&!motion.quiet)video.play().catch(playback);
   else video.pause()
 }
 toggle.onclick=()=>{
   held=!video.paused;
   if(!held&&motion.user&&!motion.blocked)video.play().catch(playback);
   else sync()
 };
 video.defaultPlaybackRate=video.playbackRate=.78;
 video.addEventListener('play',playback);
 video.addEventListener('pause',playback);
 video.addEventListener('seeked',()=>draw());
 document.addEventListener('translated',translatePanel);
 document.addEventListener('motionchange',sync);
 translatePanel();
 new IntersectionObserver(([entry])=>{
   visible=entry.intersectionRatio>=.32;
   sync()
 },{threshold:[0,.32]}).observe(root)
})();
