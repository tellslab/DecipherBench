/* WATCH OUT | DecipherBench */
(() => {
  'use strict';

  const taxonomy = [
    ['光影透视|Optical Side-Channels', [
      ['反射还原|Reflection analysis', '镜面微弱反光还原|Reconstruct faint specular reflections', '漫反射光影反推|Infer scenes from diffuse reflections'],
      ['遮蔽穿透|Partial concealment', '半透明与折射还原|Reconstruct through translucency and refraction', '光学虚化漏边穿透|Read edge details left by optical blur'],
      ['投影反推|Inverse projection', '阴影轮廓与几何反推|Infer silhouettes and geometry from shadows', '倒影与他机视角转换|Translate between reflected and camera views']
    ]],
    ['微动解码|Micro-Motion & Vibration', [
      ['肢体微动|Subtle body motion', '遮挡人体录入与密码破译|Infer obscured inputs and passcodes from movement', '间接操控与空轨解码|Decode indirect controls and midair gestures'],
      ['静音唇语|Silent speech', '无声口型与言语转写|Transcribe silent lip movements', '多人发声微动归属|Identify speakers by subtle motion'],
      ['表面微振|Surface vibration', '物体与液面微振还原|Recover signals from vibrating solids and liquids', '受力形变与机械联动反推|Infer deformation and mechanical coupling']
    ]],
    ['声学破译|Acoustic Deciphering', [
      ['操作声响|Interaction sounds', '按键与输入声破译|Interpret keystrokes and input sounds', '行为与流程声学还原|Reconstruct actions and sequences from sound'],
      ['物理声学|Physical acoustics', '材质与不可见内容辨识|Identify materials and hidden contents', '声学物理量反推|Estimate physical quantities from sound'],
      ['受扰语音|Degraded speech', '强噪与远场语音还原|Recover speech in noise and at a distance', '多源重叠声源归属|Attribute overlapping sounds to their sources']
    ]],
    ['时空追踪|Spatiotemporal Tracking & Dynamics', [
      ['时空对齐|Time alignment', '多路与删段录像同步|Synchronize multiple feeds and edited footage', '变速与缺失时段反推|Infer speed changes and missing intervals'],
      ['遮挡追踪|Occlusion tracking', '跨遮挡身份与动线追踪|Track identities and paths through occlusion', '换手洗牌与交接追踪|Trace hand switches, shuffles and transfers'],
      ['轨迹推演|Trajectory inference', '断帧缺失过程重建|Reconstruct motion across missing frames', '截断物理结果推演|Predict outcomes beyond the final frame']
    ]],
    ['残迹复原|Traces & Structural Reconstruction', [
      ['事后残留|Residual evidence', '表面印记与使用残留反推|Infer prior use from marks and residue', '现场静态痕迹还原|Reconstruct events from static traces'],
      ['残片拼合|Fragment assembly', '撕碎与折剪结构复原|Restore torn, folded and cut structures', '刚性遮盖与残片拼接|Reassemble fragments around rigid occluders'],
      ['拓扑层序|Topology and order', '遮挡连接与端口对应|Infer hidden connections and port mappings', '穿插叠放与解构层序|Resolve interleaving, stacking and removal order']
    ]],
    ['规则辨伪|Rules, Constraints & Counter-Deception', [
      ['隐蔽暗号|Covert signals', '隐蔽载波约定破译|Decode conventions in hidden carriers', '干扰语境暗语解析|Interpret coded language amid distractions'],
      ['逻辑规则|Logical rules', '已知约束排除推演|Eliminate possibilities under known constraints', '未知规律逆向归纳|Infer unknown rules from observations'],
      ['误导识破|Misdirection', '手法与错觉障眼法识破|Identify sleight of hand and optical illusions', '矛盾线索与假前提证伪|Expose contradictions and false premises']
    ]]
  ];

  const count = [taxonomy.length, taxonomy.reduce((n, b) => n + b[1].length, 0),
    taxonomy.flatMap(b => b[1]).reduce((n, row) => n + row.length - 1, 0)];
  const labels = ['大类|Domains', '小类|Subdomains', '细分能力|Skills'];
  const pad = n => String(n).padStart(2, '0');
  // Each diagram is an orthographic drawing in the same 160 × 90 view.
  // No GSAP timeline or timer. Film and browser sample the same scene clock.
  const root=document.getElementById('abilities');
  const {sin,cos,PI}=Math, TAU=2*PI;
  const cap=x=>Math.max(0,Math.min(1,x));
  const step=(a,b,x)=>{const u=cap((x-a)/(b-a));return u*u*(3-2*u)};
  const line='#97caff', ice='#d8eeff', blue='#469afa', rule='#42668f';
  const fade=(a,b,u)=>a+(b-a)*u;
  const mix=(a,b,u)=>[fade(a[0],b[0],u),fade(a[1],b[1],u)];
  function instrument(canvas,id){
    const g=canvas.getContext('2d');
    const ink=(points,color=line,lw=1,alpha=1,area=null)=>{
      g.globalAlpha=alpha;g.beginPath();
      for(const [x,y] of points)g.lineTo(x,y);
      if(area){g.closePath();g.fillStyle=area;g.fill()}
      if(lw){g.strokeStyle=color;g.lineWidth=lw;g.stroke()}
      g.globalAlpha=1
    };
    function glass(a,b){
      const f=g.createLinearGradient(...a,...b);
      f.addColorStop(0,'#b7e1ff65');f.addColorStop(.3,'#72bbff21');
      f.addColorStop(.67,'#4778ab05');f.addColorStop(1,'#5eadff5c');
      return f
    }
    const guide=(a,b,alpha=.74)=>{
      g.setLineDash([3,4]);ink([a,b],line,.88,alpha);g.setLineDash([])
    };
    function dot(p,r=2,a=1,color=ice){
      g.globalAlpha=a;g.fillStyle=color;
      g.beginPath();g.arc(...p,r,0,TAU);g.fill();g.globalAlpha=1
    }
    const flare=(p,r=1.85)=>{
      const [x,y]=p,grad=g.createRadialGradient(x,y,.01,x,y,r*6);
      grad.addColorStop(0,'#ddfaffdb');grad.addColorStop(.23,'#5cbfff85');grad.addColorStop(1,'#288dff00');
      dot(p,r*6,1,grad);dot(p,r,1,'#fff')
    };
    const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/(n-1),i));
    function prism(t){
      const a=.62*sin(.89*t)+.24, tilt=.25+.06*cos(t*.95);
      const project=(x,y,z)=>{
        const d=z*cos(a)-x*sin(a);
        return [80+x*cos(a)+z*sin(a),y+tilt*d]
      };
      const f=z=>[project(0,10,z),project(45,77,z),project(-45,77,z)];
      const a1=f(-20),a2=f(20);
      guide([21,14],[86,57]);guide([117,19],[76,56]);
      ink(a1,line,1.28,.9,glass(a1[0],a1[1]));
      const inRay=project(-20,41,0),outRay=project(18,39,0);
      for(let j=0;j<3;j++){
        const k=(j+1)%3;
        ink([a1[j],a1[k],a2[k],a2[j]],line,1,.81,glass(a1[k],a2[j]))
      }
      ink(a2,ice,1.14,.81,glass(a2[1],a2[0]));
      const start=[6,57+sin(t*.82)*5],end=[156,52+9*sin(t*.82)];
      ink([start,inRay,outRay,end],ice,1.28,1);
      ink([outRay,end,[156,end[1]+11]],blue,0,.58,glass(outRay,end));
      for(let j=0;j<5;j++)ink([outRay,[156,end[1]+j*2.4]],j%2?blue:line,.83,.97-j*.115);
      const u=(t*.44)%1;
      flare(u<.36?mix(start,inRay,u/.36):u<.63?mix(inRay,outRay,(u-.36)/.27):mix(outRay,end,(u-.63)/.37));
      dot(inRay,1.37);dot(outRay,1.37)
    }
    function vibration(t){
      // Two crossing waves. Each cross-section shares the same height field.
      const phase=t*2.28, a=.33*sin(t*.73);
      const at=(u,v)=>{
        const x=(u-.5)*133,z=(v-.5)*58;
        const y=sin(3.6*PI*u+.78*v+phase)*14+cos(1.7*TAU*v+.98*u-phase*.67)*7;
        return [80+x*cos(a)+z*sin(a),45+.46*(z*cos(a)-x*sin(a))+y*sin(PI*u)]
      };
      for(let j=0;j<29;j++)ink(seq(21,v=>at(j/28,v)),blue,.72,.56);
      for(let j=0;j<17;j++){
        const hot=j===Math.floor(8+7*sin(t*1.8));
        ink(seq(48,u=>at(u,j/16)),hot?ice:j%3?line:blue,hot?1.33:.89,.65+.32*j/16)
      }
      const v=(.52+.43*sin(t*1.8));
      flare(at(.51+.36*sin(t*.84),v),1.4)
    }
    function acoustic(t){
      const sample=u=>sin(83*u+t*6.8)*.5+sin(37*u-t*5.1)*.46+sin(159*u+t*8.7)*.16;
      const amp=u=>Math.pow(Math.max(0,sin(PI*u)),1.3)*(27+7*cos(17*u+t*3));
      guide([3,45],[97,45],.45);
      for(let k=0;k<=6;k++)ink(seq(138,u=>[4+91*u,45+sample(u+k*.0058)*amp(u)*(1-k*.087)]),k?line:ice,k?1:1.47,k?.23:1);
      const peaks=[.37,.84,.46,.91,.63,.39,.48,.25,.38,.13];
      ink([[102,72],[157,72]],rule);
      for(let j=0;j<peaks.length;j++){
        const level=peaks[j]*(.77+.16*sin(t*4.55+j*3.1)+.22*sin(t*6.1+j))+.03;
        const x=104+j*5.5;
        ink([[x,72],[x,72-57*level]],blue,2,.85);
        ink([[x,72],[x,72-35*level]],line,2,.97);
        dot([x,68-57*level],.92)
      }
    }
    function trajectory(t){
      const path=u=>[8+143*u,78-245*u*(1-u)];
      guide([5,16.75],[155,16.75]);ink([[8,78],[151,78]],rule,.95,.79);
      for(let j=1;j<12;j++){
        const p=path(j/12);
        ink([p,[p[0],78]],line,.93,.46)
      }
      ink(seq(36,path),ice,1.2,.95);
      const cursor=(t*.39)%1;
      const left=59+5*cos(t*.89),right=left+39;
      const shape=[[left,6],[right,6],[right,78],[left,78]];
      ink(shape,line,1,.83,glass(shape[0],[right,16]));
      g.setLineDash([3,3]);ink(seq(20,x=>path((left-8+x*39)/143)),ice,1.26,.94);g.setLineDash([]);
      for(let j=0;j<8;j++)dot(path(Math.max(0,cursor-j*.014)),1.86-j*.14,.8-j*.095);
      flare(path(cursor),2.27)
    }
    function fragments(t){
      const v=[[3,6],[31,6],[28,27],[17,37],[3,32],[42,6],[66,6],[66,23],[44,39],[36,27],[3,43],[16,47],[26,38],[38,47],[25,69],[3,69],[47,48],[66,33],[66,69],[35,69]];
      const pieces=[[0,1,2,3,4],[5,6,7,8,9],[10,11,12,13,14,15],[16,17,18,19]];
      const k=step(.02,.45,(t*.233)%1)*(1-step(.66,.92,(t*.233)%1));
      guide([1,17],[155,17]);guide([1,71],[155,71]);guide([8,3],[8,84]);guide([149,3],[149,84]);
      const dest=[[3,6],[35,6],[31,31],[19,42],[3,37],[35,6],[66,6],[66,31],[43,41],[31,31],[3,37],[19,42],[31,31],[43,41],[30,69],[3,69],[43,41],[66,31],[66,69],[30,69]];
      for(const [i,ix] of pieces.entries()){
        const u=step(i*.085,.68+i*.085,k);
        const shape=ix.map(n=>[87+dest[n][0]*.91,9+dest[n][1]*.91]);
        ink(shape,line,.86,.32,glass(shape[1],shape[3]));
        const start=ix.map(n=>[v[n][0]+4,6+v[n][1]]);
        ink(start,line,.86,.32,glass(start[1],start[3]));
        const points=start.map((p,j)=>{const q=mix(p,shape[j],u);q[1]+=(i<2?-1:1)*9*sin(PI*u);return q});
        ink(points,ice,1.1,.92,glass(points[0],points[2]));
        dot(points[0],1.28)
      }
    }
    function logic(t){
      const u=(t*.241)%1, good=step(.56,.71,u)*(1-step(.87,1,u));
      const x=22,y=11,side=23;
      for(let k=0;k<4;k++){
        ink([[x+side*k,y],[x+side*k,y+side*3]],line,1,.54);
        ink([[x,y+side*k],[x+side*3,y+side*k]],line,1,.54)
      }
      for(let j=0;j<3;j++){
        const yy=y+(j+.5)*side;
        ink([[x-10,yy],[x+3*side+9,yy]],j===1?ice:rule,j===1?1+good:.7,j===1?.64+good*.33:.56-good*.33);
        for(let i=0;i<3;i++){
          const xx=x+(i+.5)*side;
          const bad=(j===0&&i===1)||(j===2&&i===2);
          const a=bad?step(.17+j*.08,.26+j*.08,u)*(1-step(.54,.65,u)):0;
          dot([xx,yy],2.19,(1-a)*(j===1?1:.79-.55*good));
          if(a>0)for(const d of [-1,1])ink([[xx-6,yy-d*6],[xx+6,yy+d*6]],'#ff594c',2,a)
        }
      }
      const r=[[111,30],[141,30],[141,61],[111,61]];
      ink(r,line,1,.83,glass(r[0],r[1]));
      if(good>.01){
        ink([[117,45],[123,52],[136,37]],ice,2.4,good);
        flare([x+(89*good),45.5],1.89)
      }else flare([x+73*((u*2.9)%1),y+side*(.5+Math.floor(u*5)%3)],1.36)
    }
    const draw=[prism,vibration,acoustic,trajectory,fragments,logic][id];
    let pixel=0;
    return {
      size(width){
        pixel=Math.min(3,Math.max(1.28,width/160*(devicePixelRatio||1)*1.36));
        canvas.width=Math.round(160*pixel);canvas.height=Math.round(90*pixel)
      },
      draw(t){
        g.setTransform(pixel,0,0,pixel,0,0);g.clearRect(0,0,161,91);
        g.lineJoin='round';g.lineCap='round';draw(t)
      }
    }
  }
  let devices=[],tiles=[],timer=-1,arrival=1;
  const short=['Optics','Micro-motion','Acoustics','Space & time','Trace recovery','Logic & deception'];
  const terms=[
    ['Reflections','Obscured views','Projection'],
    ['Body motion','Lip movements','Vibrations'],
    ['Action sounds','Physical acoustics','Noisy speech'],
    ['Synchronization','Occlusion','Trajectory'],
    ['Residue','Fragments','Layer order'],
    ['Coded signals','Logic','Misdirection']
  ];
  const detail=[
    ['Faint mirror reflections','Diffuse light and shadows','Refraction and translucency','Detail at the edges of blur','Silhouettes and shadow geometry','Reflected and alternate views'],
    ['Hidden input and passcodes','Indirect control and gestures','Transcribing silent speech','Matching motion to speakers','Surface and liquid vibrations','Deformation and linked motion'],
    ['Keys and other inputs','Actions and their sequence','Materials and hidden contents','Physical properties from sound','Distant speech in noise','Attributing overlapping voices'],
    ['Edited and multi-camera clips','Speed changes and missing time','Hidden identities and paths','Hand-offs and shuffles','Motion between missing frames','Outcomes beyond the cut'],
    ['Surface marks and past use','Events from static traces','Torn, folded and cut shapes','Covered and scattered pieces','Hidden links and endpoints','Stacking and removal order'],
    ['Agreed signals in hidden carriers','Code words in noisy contexts','Elimination by known rules','Inferring unknown rules','Sleight of hand and illusions','Contradictions and false premises']
  ];
  let plane,title,ruler,sweep,head,geometry;
  // Record destination coordinates once per layout. No scroll-time geometry
  // reads, even when the English or single-column version runs several screens.
  function size(){
    if(!plane)return;
    for(const tile of tiles)tile.style.transform='';
    const stage=plane.getBoundingClientRect();
    const rect=el=>{
      const {x,y,width,height}=el.getBoundingClientRect();
      return [x-stage.x,y-stage.y,width,height]
    };
    geometry={height:stage.height,tiles:tiles.map(rect),ruler:rect(ruler),viewport:innerHeight};
    const widths=tiles.map(tile=>tile.querySelector('canvas').clientWidth);
    devices.forEach((device,i)=>device.size(widths[i]));
    timer=-1
  }
  function enter(v){
    if(arrival===v)return;
    arrival=v;
    // Keep the labels on one layer per card. An inherited variable on the
    // grid used to invalidate all 36 entries on every frame of the transition.
    const alpha=(node,x)=>{node.style.opacity=x===1?'':x.toFixed(4)};
    alpha(plane,step(.125,.425,v));
    alpha(title,step(.161,.435,v));
    alpha(ruler,step(.148,.403,v));
    tiles.forEach((tile,i)=>{
      alpha(tile,step(.303+.025*i,.664+.054*i,v));
      if(v===1||v===0)tile.style.transform=''
    });
  }
  function place(i,dx,dy,scale){
    const tile=tiles[i],transform=scale<.99998?
      'translate3d('+dx+'px,'+dy+'px,0) scale('+scale+')':'';
    if(tile.style.transform!==transform)tile.style.transform=transform
  }
  function frame(t,force=false){
    const fixed=motion.user;
    if(!force&&!fixed&&t>=timer&&t-timer<.032&&timer!==-1)return;
    timer=t;
    for(const [i,device] of devices.entries()){
      if(!force&&arrival<1&&(arrival<=.297+.025*i||geometry.tiles[i][1]>=geometry.viewport))continue;
      device.draw(fixed?3.2:t)
    }
    const cursor=fixed?0:(t*.147)%1;
    sweep.style.transform='scaleX('+cursor+')';
    head.style.transform='translate3d('+(cursor*geometry.ruler[2])+'px,0,0)'
  }
  const bounds=el=>{
    const {x,y,width,height}=el.getBoundingClientRect();
    return [x,y,width,height]
  };
  const expanded=new Set([0]);
  function disclosures(){
    tiles.forEach((tile,i)=>{
      const rows=Array.from(tile.querySelectorAll('.vx-row'));
      const button=document.createElement('button');
      button.type='button';
      button.className='vx-toggle';
      button.setAttribute('aria-labelledby','vx-domain-'+i);
      button.setAttribute('aria-controls',rows.map((row,j)=>row.id='vx-row-'+i+'-'+j).join(' '));
      button.setAttribute('aria-expanded',String(expanded.has(i)));
      button.onclick=()=>{
        if(expanded.has(i))expanded.delete(i);else expanded.add(i);
        button.setAttribute('aria-expanded',String(expanded.has(i)));
        size();
        document.dispatchEvent(new Event('observeframe'))
      };
      tile.querySelector('header').append(button)
    })
  }
  window.drawTaxonomy=()=>{
    root.classList.add('vx-map');
    root.setAttribute('aria-labelledby','vx-title');
    root.innerHTML='<div class="vx-plane"><div class="vx-head"><h2 id="vx-title">'+tr('能力图谱|Capability map')+'</h2>'+
      (lang?'':'<span class="vx-word" lang="en">CAPABILITY TAXONOMY</span>')+
      '<div class="vx-totals">'+count.map((n,i)=>'<span><b>'+pad(n)+'</b>'+tr(labels[i])+'</span>').join('')+'</div></div>'+
      '<div class="vx-ruler" aria-hidden="true"><i></i><b></b></div>'+
      '<div class="vx-cards">'+taxonomy.map(([label,rows],i)=>{
        const no=pad(i+1);
        return '<article class="vx-card" aria-labelledby="vx-domain-'+i+'">'+
         '<header><span>'+no+'</span><h3 id="vx-domain-'+i+'" aria-label="'+tr(label)+'">'+(lang?short[i]:tr(label))+'</h3>'+
         '<canvas width="160" height="90" aria-hidden="true"></canvas></header>'+
         rows.map(([name,...skills],j)=>
           '<div class="vx-row"><h4><span>'+no+'.'+(j+1)+'</span>'+(lang?terms[i][j]:tr(name))+'</h4>'+
           '<ul>'+skills.map((item,k)=>'<li>'+(lang?detail[i][2*j+k]:tr(item))+'</li>').join('')+'</ul></div>').join('')+'</article>'
      }).join('')+'</div></div>';
    plane=root.querySelector('.vx-plane');
    title=plane.querySelector('.vx-head');ruler=plane.querySelector('.vx-ruler');
    sweep=ruler.querySelector('i');head=ruler.querySelector('b');
    tiles=Array.from(root.querySelectorAll('.vx-card'));
    devices=Array.from(root.querySelectorAll('canvas'),instrument);
    disclosures();
    size();const phase=arrival;arrival=-1;enter(phase);frame(0,true)
  };
  window.observatory={size,frame,enter,place,progress:()=>arrival,
    boxes:()=>tiles.map(bounds),
    geometry:()=>geometry,
    anchors:()=>tiles.map(tile=>{const [x,y,w,h]=bounds(tile.querySelector('canvas'));return [x+w*.5,y+h*.5]})};
})();
