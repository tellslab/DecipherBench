// WATCH OUT | DecipherBench · The trails share the camera clock. No listeners or timers of their own.
function createMatrixRain(ctx) {
  'use strict';
  const letters='010101001101+/\\*<>[]{}=:;.~#|$%?7ZKHWMNAER5X3V89';
  const sheet=document.createElement('canvas'),cell=32;
  sheet.width=cell*letters.length;sheet.height=cell*3;
  function sprites(){
    const pen=sheet.getContext('2d');
    pen.clearRect(0,0,sheet.width,sheet.height);
    pen.font='bold 26px Plex,monospace';pen.textAlign='center';pen.textBaseline='middle';
    ['#236bd0','#5bb6ff','#d8f3ff'].forEach((color,row)=>{
      pen.fillStyle=color;pen.shadowColor='#347fff';pen.shadowBlur=row===2?7:0;
      for(let k=0;k<letters.length;k++)pen.fillText(letters[k],cell*(k+.5),cell*(row+.5));
    });
  }
  sprites();document.fonts.ready.then(sprites);
  let seed=13;
  function rand(){seed=seed*16807%2147483647;return seed/2147483647}
  const streams=Array.from({length:200},(_,i)=>({
    // A low-discrepancy sequence keeps both the far and near fields even.
    x:((i+1)*.618034+rand()*.009)%1,
    depth:.55+rand()*.67,phase:rand(),speed:3+rand()*7,weight:.32+rand()*.68,
    n:8+Math.floor(rand()*22),pattern:Array.from({length:64},()=>Math.floor(rand()*letters.length))
  }));
  const smooth=(a,b,v)=>{const p=clamp((v-a)/(b-a));return p*p*(3-2*p)};
  return function draw(time,w,h,orbit,landing,mx,my,atlas){
    const open=1-smooth(.04,.25,orbit),end=smooth(-.79,-.04,landing);
    const active=Math.max(open,end*.65);
    const casual=atlas*.09+.058*(1-smooth(.16,.36,orbit));
    const pull=smooth(.03,.57,orbit)*(1-smooth(.58,.9,orbit));
    const portrait=w/h<1.1;
    const count=Math.min(streams.length,Math.ceil(w/(portrait?7.8:10.4)));
    const font=Math.min(19,Math.max(12,Math.min(h,w)*.0175));
    const t=motion.user?0:time;
    ctx.save();ctx.globalCompositeOperation='screen';
    for(let j=0;j<count;j++){
      const s=streams[j],dx=s.x-.5,edge=Math.abs(dx)*2;
      if(active<.003&&edge<.88)continue;
      const step=font*s.depth,rows=h/step,cycle=rows+s.n+7;
      const z=s.phase*cycle+t*s.speed*s.depth+(my-.5)*s.depth*2;
      const head=z%cycle-3,base=Math.floor(head);
      const origin=w*s.x+(mx-.5)*17*(s.depth-.75);
      const factor=active*(.62+.38*smooth(.43,1,edge))+casual*smooth(.88,1,edge);
      const side=smooth(portrait?.74:.76,1,edge);
      for(let i=0;i<s.n;i++){
        const y=(base-i)*step,ny=y/h;
        if(ny<-.02||ny>1.03)continue;
        // The middle is left clear for the nameplate, the title and the controls.
        const sky=1-smooth(.10,portrait?.28:.36,ny);
        const mask=.015+.97*Math.max(sky*(.47+.53*smooth(.08,.79,edge)),side);
        const a=mask*s.weight*factor*Math.pow(1-i/s.n,1.45);
        if(a<.014)continue;
        const blink=(Math.floor(t*4)+i+j*13)%19===0;
        const k=s.pattern[(Math.floor(z)-i+64+(blink?3:0))&63];
        const bright=i===0&&s.depth>.8;
        const row=bright?2:i<3||blink?1:0;
        const fold=pull*(.12+ny*.67),size=step*1.26*(1-fold*.35);
        const x=origin-w*dx*fold;
        const py=y+h*fold*(.54-ny);
        ctx.globalAlpha=Math.min(.89,a*(bright?1.15:row?.89:.72));
        ctx.drawImage(sheet,k*cell,row*cell,cell,cell,x-size*.5,py,size,size);
      }
    }
    ctx.restore();
  };
}
