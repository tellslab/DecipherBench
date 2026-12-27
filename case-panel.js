// Bind each note to the exact redacted cut shown on the stage.
(()=>{
 const modal=$('#case-panel'),video=$('video',modal);
 function setRow(selector,value){
   const row=$(selector,modal);
   row.hidden=row.previousElementSibling.hidden=!value;
   row.textContent=value||''
 }
 $('.open-notes').onclick=()=>{
   const index=cyberCases.findIndex(item=>item.key===$('.exposure-stage').dataset.key);
   if(index<0)return;
   const item=cyberCases[index],note=window.caseNotes[item.key];
   const path=exposures.sourcePath(item);
   $('.case-number',modal).textContent=num(index+1);
   $('#case-name').textContent=tr(item.name);
   $('.take-link',modal).href=path+'.mp4';
   $('.take-text',modal).textContent=tr(note.attachment);
   $('.case-question',modal).textContent=tr(note.prompt);
   setRow('.case-answer',note.answer&&tr(note.answer)+(item.key==='reflection'?'  '+item.result:''));
   setRow('.case-reply',note.reply&&tr(note.reply));
   video.poster=path+'.webp';
   video.src=path+'.mp4';
   video.setAttribute('aria-label',tr(item.name));
   modal.showModal();
   modal.scrollTop=0
 };
 modal.addEventListener('close',()=>{
   video.pause();
   video.removeAttribute('src');
   video.load()
 })
})();
