// Case 01 reuses the same released take, shot tracking and recorded GT as the showcase.
(()=>{
 'use strict';
 const root=$('#principle'),local=s=>$(s,root);
 const video=local('video'),toggle=local('.principle-toggle'),slider=local('input');
 const item=cyberCases.find(c=>c.key==='reflection'), frames=clips[item.src].frames;
 const centers=window.corneaShot.centers, fps=30;
 const zoom=local('canvas').getContext('2d'),box=local('.pr-focus g');
 local('.pr-gt b').textContent=item.result;
 const steps=[
   {frame:3,title:'看实拍画面|Watch the footage',
    clue:'镜头只拍到双眼，手机始终在画面外。|The camera sees the eyes. The phone stays out of frame.',
    read:'看画面右侧的眼睛，瞳孔下方有一小片亮光。|Look for a patch of light low in the eye on the right.',
    result:'片长|Duration',value:'4.00 s'},
   {frame:41,title:'放大眼中倒影|Look closer',
    clue:'角膜表面像一面曲镜，映出画面外的光。|The cornea acts like a curved mirror.',
    read:'放大框内的画面，能看见亮斑的轮廓。|The close-up reveals the shape of the reflection.',
    result:'取景框|Crop',value:'360 × 154 px'},
   {frame:64,title:'对照前后帧|Compare the frames',
    clue:'左下是第一帧，右下跟随实拍回放。|The first frame stays on the left. The right follows the clip.',
    read:'对照两帧，亮斑的形状和亮度都在变化。|Watch the patch change in shape and brightness.',
    result:'当前帧|Frame'},
   {frame:105,title:'核对拍摄答案|Check the ground truth',
    clue:'拍摄时输入了六位测试码，题表记录了答案。|The recording log gives the six digits entered during filming.',
    read:'亮度变化本身无法验证每一位数字。|Brightness alone cannot confirm individual digits.',
    result:'答案|GT',value:item.result}
 ];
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
       $('.pr-result b',b).textContent=steps[i].value||'';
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
   if(step===2)$('.pr-result b',buttons[2]).textContent=count;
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
     const parts=$$('.pr-detail>span',b);
     [tr('线索|Clue'),tr(s.clue),tr('观察|Detail'),tr(s.read)].forEach((text,i)=>parts[i].textContent=text);
     $('.pr-result span',b).textContent=tr(s.result)
   });
   draw(playhead(),true);playback()
 }
 function select(frame){
   held=true;video.pause();
   if(!video.readyState)video.load();
   video.currentTime=(frame+.1)/fps;
   draw(frame,true)
 }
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
