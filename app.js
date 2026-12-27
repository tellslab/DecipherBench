'use strict';
const $ = (s, parent=document)=>parent.querySelector(s);
const $$ = (s, parent=document)=>[...parent.querySelectorAll(s)];
const icon = name=>'<svg aria-hidden="true"><use href="#i-'+name+'"/></svg>';
const use = (el,name)=>$('use',el).setAttribute('href','#i-'+name);
const num = value=>String(value).padStart(2,'0');
const clamp = (n,max=1)=>Math.max(0,Math.min(n,max));
const prefersReduced=matchMedia('(prefers-reduced-motion:reduce)');
const compact=matchMedia('(max-aspect-ratio:11/10) and (min-height:561px)');
let lang=Number(document.documentElement.lang==='en'),sample=-1;
const tr = pair=>pair.split('|')[lang] ?? pair.split('|')[0];
function label(el,text){el.title=tr(text);el.setAttribute('aria-label',el.title)}
const header=$('.topbar'), hero=$('#overview'), links=$$('nav a');
const player=$('.player'), clip=$('video',player), seek=$('input',player);
const cinema=$('#cinema'), film=$('video',cinema), study=$('#study');
const reader=$('#reader');
const gallery=$('#samples');
const motion={user:prefersReduced.matches,dragging:false,hidden:false,blocked:false,quiet:prefersReduced.matches};
const scene=document.documentElement;
const featureFor=n=>spotlights.find(item=>item.n===n);
const mediaSource=(n)=>'media/'+clips[n].name;
const escapeText=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function menu(open){
 header.classList.toggle('open',open);$('#menu').setAttribute('aria-expanded',open);
 use($('#menu'),open?'close':'menu');label($('#menu'),open?'关闭导航|Close menu':'展开导航|Menu')
}
$('#menu').onclick=()=>menu(!header.classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
function updateMotion(){
 motion.blocked=!!$('dialog[open]')||document.hidden;
 motion.quiet=motion.user||motion.blocked;
 scene.classList.toggle('paused',motion.quiet);
 const control=$('#motion');
 use(control,motion.user?'play':'pause');
 label(control,motion.user?'播放动效|Resume motion':'暂停动效|Pause motion');
 if(motion.quiet) $$('video').filter(v=>!v.closest('dialog')).forEach(v=>v.pause());
 document.dispatchEvent(new Event('motionchange'));
}
$('#motion').onclick=()=>{motion.user=!motion.user;updateMotion()};
prefersReduced.addEventListener('change',()=>{motion.user=prefersReduced.matches;updateMotion()});
document.addEventListener('visibilitychange',updateMotion);
new MutationObserver(updateMotion).observe(document.body,{attributes:true,subtree:true,attributeFilter:['open']});
function startAmbient(v,play){
 if(!v||(!v.hasAttribute('src')&&!v.currentSrc))return;
 if(play&&!motion.quiet&&v.dataset.held!=='1'){
   if(v.paused&&!v.dataset.starting){
    v.dataset.starting='1';v.muted=true;
    v.play().catch(()=>{}).finally(()=>delete v.dataset.starting)
   }
 }else if(!v.paused)v.pause()
}
function renderTabs(){
 const tabs=$('.sample-tabs');
 tabs.innerHTML=displayOrder.map(n=>'<button data-id="'+n+'" aria-pressed="'+(n===sample)+'"><img src="'+mediaSource(n)+'.webp" loading="lazy" alt=""><span>'+tr(tasks[n].title)+'</span></button>').join('');
 $$('.sample-tabs button').forEach(btn=>btn.onclick=()=>{
   const i=Number(btn.dataset.id);
   if(sample!==i)loadTask(i);study.scrollTo({top:0,behavior:prefersReduced.matches?'instant':'smooth'});playMedia(clip)
 })
}
function openTask(n,all=false,still=null){
 if(!$('button',$('.sample-tabs')))renderTabs();
 if(!study.open)study.showModal();
 loadTask(n);study.scrollTop=all?study.scrollHeight:0;
 if(all){requestAnimationFrame(()=>study.scrollTop=study.scrollHeight)}
 else if(clips[n].still){$(".aero-split input").focus({preventScroll:true})}
 else if(still!==null){goFrame(still);player.focus({preventScroll:true})}
 else playMedia(clip);
}
study.onclose=()=>clip.pause();
const slider=$('.aero-split input');
slider.oninput=()=>{
  slider.parentElement.style.setProperty('--split',slider.value+'%');
  if(sample===28)window.Inspection?.updatePhoto()
};

function renderTask(){
  const task=tasks[sample],src=clips[sample];
  const evidence=$('.csi-evidence');
  evidence.hidden=src.id!=='router';
  if(evidence.hidden)evidence.open=false;
  $$('.sample-tabs button').forEach((btn,n)=>btn.setAttribute('aria-pressed',+btn.dataset.id===sample));
  $('.brief-tag').textContent=tr(task.title);$('.study-count').textContent=num(displayOrder.indexOf(sample)+1)+' / '+num(displayOrder.length);
  $('.brief h3').textContent=tr(task.ask);

  $('.timestamps').innerHTML=task.stops.map((t,i)=>'<button class="mono"><img alt="" src="media/'+src.name+'-'+i+'.webp"><span>'+t.toFixed(2)+' s</span></button>').join('');
  $$('.timestamps button').forEach((btn,i)=>btn.onclick=()=>{goFrame(frameAt(task.stops[i]));flashFrame()});
  label(clip,task.title);
  player.classList.toggle('portrait',src.aspect<1);
  const featuredItem=featureFor(sample);
  player.hidden=!!src.still;
  $('.aero-inspect').hidden=!src.still;
  $('.timestamps').hidden=!!src.still;
  $('.case-proof').hidden=!featuredItem;
  $('.case-proof').onclick=()=>{if(featuredItem)Inspection.present(featuredItem,src)};
  $('.study-head h2').textContent=featuredItem?tr(featuredItem.credit):sample===13?'X':sample===21?tr('水面仿真|Simulation'):sample===22?'Physical AI':'WATCH OUT | DecipherBench';
  const demo=$('.case-experience');
  demo.hidden=![21,22].includes(sample);
  if(!demo.hidden){
    $('span',demo).textContent=tr(sample===21?'听三段，选一段|Listen and choose':'对照未来 60 秒|Compare the next 60s');
    demo.onclick=()=>{clip.pause();if(sample===21)experiences.listen();else experiences.forecast()}
  }
  $('.open-prompt span').textContent=tr(src.excerpt||sample>=21?'观察问题|Question':'完整题面|Full question');
  window.witness?.bindStudy(sample);
  player.style.setProperty('--poster','url("media/'+src.name+'.webp")');
}
function loadTask(n){
  cancelClipTick();sample=n;clip.pause();

  const src=clips[sample];
  seek.max=src.frames.length-1;
  if(src.still){
    clip.removeAttribute('src');clip.load();slider.value=50;slider.oninput();renderTask();return;
  }
  clip.poster='media/'+src.name+'.webp';
  $('.video-error',player).hidden=true;
  clip.src='media/'+src.name+'.mp4';
  clip.load();
  renderTask();setFrame(0);setRate(1);
}
// FFprobe times and the browser's mediaTime may be rounded in opposite
// directions by a microsecond. Both viewers must choose the same frame.
function frameAt(t,index=sample){
  const times=clips[index].frames;
  let a=0,b=times.length;
  while(a+1<b){const mid=(a+b)>>1;if(times[mid]<=t+.00001)a=mid;else b=mid}
  return a;
}
function goFrame(n){
  const times=clips[sample].frames;
  n=clamp(n,times.length-1);
  clip.pause();
  const offset=times[n]+.001;
  clip.currentTime=offset;
  setFrame(n);
  $$('.timestamps button').forEach((btn,i)=>btn.classList.toggle('frozen',frameAt(tasks[sample].stops[i])===n));
}
function flashFrame(){
  if(!prefersReduced.matches) $('.screen').animate([{opacity:.73},{opacity:1}],{duration:220});
}
function drawProgress(el,n){
  el.value=n;
  el.style.setProperty('--pos',100*n/Math.max(1,Number(el.max))+'%');
}
function setFrame(n){
  const frames=clips[sample].frames;
  drawProgress(seek,n);

  $('.clock',player).textContent='00:'+frames[n].toFixed(2).padStart(5,'0');
  $('.count',player).textContent='F '+String(n+1).padStart(3,'0')+' / '+frames.length;
  $('.prev',player).disabled=n===0;
  $('.next',player).disabled=n===frames.length-1;
}
function syncPlay(v,host){
  if(v===film)return;
  const btn=$('.play',host);
  use(btn,v.ended?'replay':v.paused?'play':'pause');
  label(btn,v.ended?'重新播放|Replay':v.paused?'播放|Play':'暂停|Pause');
  host.classList.toggle('stopped',v.paused);
  if(v===clip){
    const center=$('.center-play');
    center.hidden=!v.paused|| (v.currentTime>.005&&!v.ended);
    use(center,v.ended?'replay':'play');
    label(center,v.ended?'重新播放|Replay':'播放题片|Play clip');
  }
}
async function playMedia(v){
  if(v===clip&&clips[sample]?.still)return;
  try{if(v.ended)v.currentTime=0;await v.play()}
  catch(e){if(e.name!=='AbortError')syncPlay(v,v===clip?player:cinema)}
}
const toggleMedia=v=>v.paused?playMedia(v):v.pause();
function setRate(k){
  clip.playbackRate=k;clip.defaultPlaybackRate=k;$('.rate').textContent=k+'×';
}
const speeds=[1,.5,.25,1.5];
$('.rate').onclick=()=>setRate(speeds[(speeds.indexOf(clip.playbackRate)+1)%speeds.length]);
seek.oninput=()=>goFrame(+seek.value);
$('.prev').onclick=()=>goFrame(+seek.value-1);
$('.next').onclick=()=>goFrame(+seek.value+1);
$('.screen').onclick=()=>{player.focus({preventScroll:true});toggleMedia(clip)};
player.onkeydown=e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();goFrame(+seek.value+(e.key==='ArrowLeft'?-1:1));
  }else if(e.key===' '&&!e.target.closest('button')){
    e.preventDefault();toggleMedia(clip);
  }
};
let videoTick=null;
function cancelClipTick(){
  if(videoTick===null)return;
  if(clip.cancelVideoFrameCallback)clip.cancelVideoFrameCallback(videoTick);
  else cancelAnimationFrame(videoTick);
  videoTick=null
}
function updateVideo(_,presentation){
  videoTick=null;
  if(!study.open||clips[sample]?.still||clip.paused)return;
  // Read the presented image timestamp, particularly at the reader's cut.
  if(!clip.seeking)setFrame(frameAt(presentation?.mediaTime??clip.currentTime));
  videoTick=clip.requestVideoFrameCallback?clip.requestVideoFrameCallback(updateVideo):requestAnimationFrame(updateVideo)
}
clip.onpause=cancelClipTick;
clip.onplaying=()=>{$$('.timestamps button').forEach(b=>b.classList.remove('frozen'));cancelClipTick();updateVideo()};
clip.onseeked=()=>{if(clips[sample]?.still)return;syncPlay(clip,player);setFrame(frameAt(clip.currentTime))};
clip.onloadedmetadata=()=>{if(!clips[sample]?.still)setFrame(frameAt(clip.currentTime))};
new IntersectionObserver(([e])=>{if(!e.isIntersecting)clip.pause()}).observe(player);
for(const [v,host] of [[clip,player]]){
  $('.play',host).onclick=()=>toggleMedia(v);
  for(const event of ['play','pause','ended']) v.addEventListener(event,()=>syncPlay(v,host));
  v.addEventListener('error',()=>{if(!clips[sample]?.still&&v.hasAttribute('src'))$('.video-error',host).hidden=false});
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){clip.pause();film.pause()}});



function read(title,body){
  clip.pause();
  $('#reader-title').textContent=tr(title);
  $('.reader-content').innerHTML=body;
  reader.showModal();reader.scrollTop=0;
}
$('.open-prompt').onclick=()=>read(tasks[sample].title,'<p>'+escapeText(lang?tasks[sample].en:clips[sample].prompt)+'</p>');
$('.open-protocol').onclick=()=>read('视频评测协议|Video evaluation protocol',protocol.map(([title,text])=>'<h3>'+tr(title)+'</h3><p>'+tr(text)+'</p>').join(''));

$('.credits').onclick=()=>read('素材来源|Credits',
 '<p>'+tr('第一案使用拍题专用数字。邻座的屏幕使用同一场景的 4K 原片关键帧。聊天正文、头像、拍摄坐标和人脸已遮挡。桥边片段保留原声，经降噪处理。|The PIN was staged for the test. The phone close-up uses frames from the 4K version of the same scene. Messages, avatars, coordinates and faces are masked. The bridge excerpt uses noise-reduced location sound.')+'</p>'+
 '<div class="source">'+tr('宣传片配乐和音效由 OpenAI Sound 生成并为本片剪辑。|Music and effects by OpenAI Sound, edited for the film.')+'</div>'+
 '<div class="source">Satellite imagery · Esri</div>'+
 '<div class="source">Earth textures © <a target="_blank" rel="noopener noreferrer" href="https://www.solarsystemscope.com/textures/">Solar System Scope</a> · <a target="_blank" rel="noopener noreferrer" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Adapted surface, night lights, clouds, normals and specular maps. NASA Blue Marble data.</div>');
$$('dialog').forEach(d=>{
  $('.close',d).onclick=()=>d.close();
  d.onclick=e=>{if(e.target===d&&(d===cinema||!inside(e,d.getBoundingClientRect())))d.close()};
});
function inside(e,r){return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom}


function watch(){
 clip.pause();cinema.showModal();cinema.focus();
 film.currentTime=0;film.play().catch(()=>{})
}
$$('.watch').forEach(b=>b.onclick=watch);
cinema.onclose=()=>film.pause();
cinema.onkeydown=e=>{
 if(e.target!==cinema)return;
 if(e.key===' '){e.preventDefault();toggleMedia(film)}
 if(['ArrowRight','ArrowLeft'].includes(e.key)&&film.duration)film.currentTime=clamp(film.currentTime+(e.key==='ArrowRight'?5:-5),film.duration)
};
function syncFull(){
  const root=document.fullscreenElement||document.webkitFullscreenElement;
  for(const [btn,section] of [[$('#full'),document.documentElement],[$('.video-full'),player]]){
    const active=root===section||section.classList.contains('enlarged');
    use(btn,active?'fold':'expand');label(btn,active?'退出全屏|Exit full screen':btn.dataset.label);
  }
}
async function full(section){
  const root=document.fullscreenElement||document.webkitFullscreenElement;
  try{
    if(root===section)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
    else if(section.requestFullscreen||section.webkitRequestFullscreen)await (section.requestFullscreen||section.webkitRequestFullscreen).call(section);
    else if(section===player&&clip.webkitEnterFullscreen)clip.webkitEnterFullscreen();
    else throw Error();
  }catch{
    section.classList.toggle('enlarged');
    syncFull();
  }
}
for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,syncFull);
$('#full').onclick=()=>full(document.documentElement);
$('.video-full').onclick=()=>full(player);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){$$('.enlarged').forEach(n=>n.classList.remove('enlarged'));syncFull()}
});

function translate(){
 scene.lang=lang?'en':'zh-CN';
 const filmSource=tr('media/film.mp4?v=23|media/film-en.mp4?v=25');
 $('.film-link').setAttribute('href',filmSource);
 if(film.getAttribute('src')!==filmSource)film.src=filmSource;
 document.title='WATCH OUT | DecipherBench · '+tr('多模态解密基准|Multimodal Decipher Benchmark');
 const line=tr('你的视频，向 AI 透露了什么？|What Do Your Videos Tell AI About You?');
 $('[property="og:title"]').content=document.title;
 $('[property="og:description"]').content=line;
 $('[name="description"]').content=document.title+' · '+line;
 $$('[data-t]').forEach(el=>el.textContent=tr(el.dataset.t));
 $$('.brand-pair').forEach(el=>{
   const partner=$('.hunyuan span',el).textContent;
   el.setAttribute('aria-label','WATCH OUT | DecipherBench · '+partner);
 });
 $$('[data-label]').forEach(el=>label(el,el.dataset.label));
 window.drawTaxonomy();
 if(sample>=0){renderTabs();renderTask();syncPlay(clip,player)}
 syncFull();updateMotion();document.dispatchEvent(new Event('translated'));
}
$('#lang').onclick=()=>{
 // Keep the same point in the wall, localized case section, or method.
 const chapter=$('#privacy'),method=$('#method'),wall=$('.risk-stage');
 const offset=scrollY-chapter.offsetTop,after=scrollY-method.offsetTop;
 const progress=(offset-wall.offsetHeight)/(chapter.offsetHeight-wall.offsetHeight);
 lang=1-lang;translate();
 if(after>=-1)scrollTo({top:method.offsetTop+Math.max(0,after),behavior:'instant'});
 else if(offset>=-1){
   const area=progress>0 ? wall.offsetHeight+progress*(chapter.offsetHeight-wall.offsetHeight) : offset;
   scrollTo({top:chapter.offsetTop+area,behavior:'instant'})
 }
};
translate();
