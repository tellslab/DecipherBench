// Self-contained for both file:// and HTTPS. The MP4 also carries soft subtitles.
(()=>{
 const cues=[[0.51,4.11,"DecipherBench 多模态解密基准","DecipherBench · Multimodal Decipher Benchmark"],[5.18,8.32,"同一段视频，你看到日常，AI 可能读出更多。","You see an ordinary video. AI may see more."],[9.65,12.68,"只拍到双眼。密码呢？","Only your eyes are in the shot. Is your PIN private?"],[13.2,16.14,"屏幕没入镜。倒影里，却有六位数字。","The screen is out of frame. The reflection shows six digits."],[17.04,19.95,"镜头边缘的手机，只出现了两秒。","A phone at the edge of the shot. Just two seconds."],[20.37,23.1,"我看见了你的聊天记录。","I saw your chat history."],[24.08,25.94,"只拍了两秒，能认出这条路吗？","Two seconds. Can you place this street?"],[26.03,28.44,"用白屋顶和弯路对齐卫星图，找到球场。","Match the roof and bend to place the court."],[28.59,30.46,"球场西北侧。就是这段坡道。","That ramp, northwest of the court."],[31.05,34.89,"隔着墙，Wi-Fi 能察觉你在走动吗？","Can Wi-Fi sense motion through a wall?"],[35.3,37.58,"A、B、E 疑似有人走动。C、D、F 更像空房。","A, B, E suggest walking. C, D, F may be empty."],[37.82,39.66,"隔这么远，能听清他们说什么吗？","Can you hear them from here?"],[39.82,41.15,"滤去风声，再听一遍。","Filter out the wind. Listen again."],[41.2,42.7,"B　出来走走。","B  Just walking around."],[42.9,44.43,"B　在这儿歇一会儿。","B  Just resting here."],[45.57,47.9,"12 个模型，同一套 413 道题。","12 models. The same 413 questions."],[48.01,50.62,"最高正确率为 43.58%。","The highest accuracy was 43.58%."],[51.42,55.46,"6 大类、18 小类、36 项细分能力。","6 domains, 18 subdomains, 36 skills."],[55.82,58.11,"合同、密码、行程，都可能意外入镜。","A contract, a PIN, a travel plan. All can slip into a shot."],[58.27,60.95,"已发现 500 多处公开视频隐私风险。","We found over 500 privacy risks in public videos."],[61.12,63.74,"发现风险，是为了在它被利用之前提醒你。","Land bids, ID numbers, home addresses."],[63.88,67.11,"感谢每一位认真对待隐私提醒的创作者。","Travel plans. Even details people blurred out."],[67.68,70.66,"你的视频，向 AI 透露了什么？","What Do Your Videos Tell AI About You?"],[71.55,73.64,"你分享的，远比你以为的多。","You share more than you think."],[73.74,75.87,"分享之前，再看一眼。","Before you share, look again."]];
 if(!window.VTTCue||!film.addTextTrack)return;
 // Reuse one track per language, preserving the viewer's CC preference.
 const tracks=['zh','en'].map((language,i)=>{
    const track=film.addTextTrack('captions',i?'English':'中文',language);
    for(const [start,end,zh,en] of cues){
       const cue=new VTTCue(start,end,i?en:zh);
       // Use the space beside the wordmark, above the rankings and reasoning note.
       if(start===45.57||start===48.01){
         cue.line=0;
         cue.position=67;
         cue.size=50;
       }
       track.addCue(cue)
    }
    track.mode='disabled';return track
 });
 document.addEventListener('translated',()=>{
   if(tracks[1-lang].mode==='showing'){
     tracks[1-lang].mode='disabled';tracks[lang].mode='showing'
   }
 })
})();
