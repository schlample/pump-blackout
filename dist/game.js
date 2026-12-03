'use strict';
const W=1200,H=675, floor={x:49,y:108,w:1102,h:522}, pump={x:431,y:259,w:294,h:148}, crates=[{x:199,y:204,w:73,h:53},{x:945,y:467,w:58,h:60}], blocks=[pump,...crates];
const cmd={x:753,y:340}, gate={x:600,y:111}, doors=[{x:61,y:267},{x:1139,y:267}], duration=90;
const guns=[{name:'脉冲手枪',mag:12,res:Infinity,gap:.22,load:.88,n:1,spread:.024,damage:25,range:900,color:'#84fbfa'},{name:'散射枪',mag:5,res:30,gap:.65,load:1.16,n:7,spread:.44,damage:14,range:340,color:'#ffd279'}];
const types=[{r:11,hp:25,speed:76,hit:9,color:'#7cd8a7'},{r:15,hp:47,speed:126,hit:15,color:'#ffac62'},{r:24,hp:180,speed:51,hit:23,color:'#cadce3'}];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y), rand=(lo,hi)=>lo+Math.random()*(hi-lo), tau=Math.PI*2;
const geometry=()=>sector==="dock"?dock.blocks:blocks;
const blocked=(x,y,r)=>x-r<floor.x||x+r>floor.x+floor.w||y-r<floor.y||y+r>floor.y+floor.h||geometry().some(b=>Math.hypot(x-clamp(x,b.x,b.x+b.w),y-clamp(y,b.y,b.y+b.h))<r);
function move(obj,dx,dy,r=obj.r){if(!blocked(obj.x+dx,obj.y,r))obj.x+=dx;if(!blocked(obj.x,obj.y+dy,r))obj.y+=dy}
function clear(a,b,r){const d=dist(a,b),n=Math.ceil(d/19);for(let i=1;i<n;i++)if(blocked(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,r))return false;return true}
const route=[{x:385,y:213},{x:771,y:213},{x:771,y:453},{x:385,y:453},{x:156,y:163},{x:320,y:163},{x:156,y:301},{x:320,y:301},{x:900,y:422},{x:1051,y:422},{x:1051,y:571},{x:900,y:571}];
function routeTo(a,b){if(clear(a,b,a.r+2))return b;if(sector==="dock"){const forced=dockPath(a,b);if(forced&&clear(a,forced,a.r+2))return forced}let best=b,cost=Infinity;for(const p of sector==="dock"?dock.route:route){const da=dist(a,p),db=dist(b,p);if(da<19||!clear(a,p,a.r+2))continue;const n=da+db+(clear(p,b,a.r+2)?0:250);if(n<cost){best=p;cost=n}}return best}
let s, mode='menu', audio, muted=false, prev=0;const key=new Set(), ptr={x:750,y:340,down:false,inside:false};
function newState(){return {p:{x:600,y:543,r:15,hp:100,a:-Math.PI/2,inv:0,flash:0},ammo:guns.map(g=>({in:g.mag,res:g.res})),gun:0,cool:0,reload:0,phase:'ready',time:0,elapsed:0,kills:0,spawn:0,surges:0,awake:false,pending:[],shake:0,enemies:[],traces:[],dust:[],scars:[],drops:[{x:141,y:535,k:'hp'},{x:1060,y:535,k:'ammo'}]}}
const dock={
 locker:{x:273,y:514}, relay:{x:770,y:177}, gate:{x:1040,y:110},
 fence:{x:552,y:107,w:18,h:370}, storage:[
  {x:225,y:238,w:171,h:68}, {x:810,y:330,w:154,h:78}, {x:984,y:477,w:87,h:66},
  {x:110,y:326,w:65,h:68}
 ],
 route:[{x:509,y:526},{x:611,y:526},{x:775,y:279},{x:1000,y:289},{x:1009,y:443},{x:779,y:451},{x:197,y:204},{x:418,y:200},{x:429,y:332},{x:205,y:336}]
};
dock.blocks=[dock.fence,...dock.storage];
let sector='pump',menuSelection='dock';
function dockSetup(state){
 Object.assign(state.p,{x:115,y:550,a:0});
 state.armed=false;state.phase='locker';state.drops=[{x:406,y:393,k:'hp'},{x:1102,y:396,k:'hp'}];
 state.dockWake=false;state.dockYard=false;
 // These individuals exist behind the mesh before the player engages.
 const pack=[[653,272],[684,319],[665,365],[735,284],[727,357],[735,418]];
 for(const [x,y] of pack)state.enemies.push(dockCreature(0,x,y,true));
 return state;
}
function dockCreature(t,x,y,idle=false){
 const cf=types[t];
 return {x,y,t,...cf,r:cf.r,a:rand(-3,3),spark:0,kx:0,ky:0,target:null,path:0,born:idle?0:.3,idle,speed:cf.speed*rand(.88,1.11)};
}
function dockInteract(){
 if(!s.armed&&dist(s.p,dock.locker)<61){
  s.armed=true;s.phase='yard';emit('pickup');return;
 }
 if(s.phase==='yard'&&dist(s.p,dock.relay)<66){
  s.phase='relay';s.doorClock=4.5;emit('door');
  queueCluster({x:1121,y:236},5,.55,.22,1.4);
  queueCluster({x:630,y:131},3,1.6,.13,1.2);
  return;
 }
 if(s.phase==='exit'&&dist(s.p,dock.gate)<60){emit('door');overlay('won')}
}
function dockDirector(dt){
 const p=s.p;
 if(s.armed&&!s.dockWake&&(p.x>493||s.p.flash>0)){
  s.dockWake=true;
  for(const e of s.enemies){e.idle=false;e.path=0}
 }
 if(!s.dockYard&&p.x>624){
  s.dockYard=true;
  queueCluster({x:955,y:191},4,.5,.05,1.44);
  queueCluster({x:1123,y:441},3,1.1,.06,1.25);
 }
 if(s.phase==='relay'&&(s.doorClock-=dt)<=0){s.phase='exit';emit('door')}
 s.pending=s.pending.filter(job=>{if(job.time>s.elapsed)return true;spawnOne(job);return false});
}
function dockPath(a,b){
 // Route the far-side creatures around the only gap before chasing directly.
 if(a.x>=dock.fence.x+dock.fence.w&&b.x<dock.fence.x&&a.y<507)return {x:612,y:531};
 if(a.x>=dock.fence.x&&b.x<dock.fence.x&&b.y<500)return {x:505,y:532};
 if(a.x<dock.fence.x&&b.x>dock.fence.x+dock.fence.w&&a.y<504)return {x:503,y:531};
 if(a.x<dock.fence.x+dock.fence.w&&b.x>dock.fence.x+dock.fence.w&&b.y<500)return {x:612,y:531};
}

let noiseBuffer;
function noiseHit(kind,t){
 if(!['pulse','scatter','hit','hurt','door'].includes(kind))return;
 if(!noiseBuffer){noiseBuffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*.32),audio.sampleRate);const d=noiseBuffer.getChannelData(0);for(let k=0;k<d.length;k++)d[k]=Math.random()*2-1}
 const long=kind==='scatter'||kind==='door',src=audio.createBufferSource(),f=audio.createBiquadFilter(),gain=audio.createGain(),len=long?.24:.10;src.buffer=noiseBuffer;f.type='lowpass';f.frequency.setValueAtTime(kind==='hit'?3900:(long?3000:5000),t);f.frequency.exponentialRampToValueAtTime(long?220:430,t+len);gain.gain.setValueAtTime(kind==='scatter'?.3:kind==='pulse'?.15:.11,t);gain.gain.exponentialRampToValueAtTime(.0001,t+len);src.connect(f).connect(gain).connect(audio.destination);src.start(t);src.stop(t+len);
}
function emit(kind){
 if(muted||!audio||audio.state!=='running')return; const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();
 const tone={pulse:[210,54,.11,.11,'triangle'],scatter:[95,28,.20,.20,'sawtooth'],hit:[130,67,.06,.055,'square'],hurt:[57,32,.24,.16,'sawtooth'],door:[260,500,.38,.09,'triangle'],reload:[460,190,.08,.07,'triangle'],pickup:[320,660,.14,.09,'sine']}[kind];
 o.type=tone[4];o.frequency.setValueAtTime(tone[0],t);o.frequency.exponentialRampToValueAtTime(tone[1],t+tone[2]);g.gain.setValueAtTime(tone[3],t);g.gain.exponentialRampToValueAtTime(.0001,t+tone[2]);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+tone[2]);noiseHit(kind,t);
}
const $=id=>document.getElementById(id);
const canvas=$('game'), c=canvas.getContext('2d'), screen=$('overlay');
const ui=Object.fromEntries(['hud','hurt','hp','bar','kills','objective','sub','gun','ammo','prompt','touch','eyebrow','title','brief','go','extra','area','pause','mute'].map(k=>[k,$(k)]));
function overlay(next){
 mode=next;key.clear();ptr.down=false;screen.hidden=next==='play';screen.dataset.state=next;ui.hud.hidden=next==='menu';ui.touch.hidden=next!=='play';ui.prompt.hidden=true;ui.pause.textContent=next==='pause'?'继续':'暂停';ui.pause.disabled=!['play','pause'].includes(next);
 ui.area.textContent=sector==='dock'?' / 第一节 · 卸货区':' / 主泵房';ui.extra.hidden=!(next==='menu'||next==='dead'||next==='won');ui.extra.textContent=next==='menu'?'直接试玩主泵房':'返回选关';
 const labels={menu:['设施 07 / 第一节','地底断电','卸货区停电。先去橙灯下取装备，再穿过装卸场，给北侧维修门通电。','进入第一节 · 卸货区'],pause:['暂时安全','游戏暂停','继续行动，场景已冻结。','继续'],dead:['通讯中断','撤离失败','击倒 '+s.kills+' 只 · 行动 '+Math.floor(s.elapsed)+' 秒',sector==='dock'?'重开卸货区':'重开主泵房'],won:['信号已恢复',sector==='dock'?'第一节通过':'撤离成功','击倒 '+s.kills+' 只 · 行动 '+Math.floor(s.elapsed)+' 秒','再来一局']};
 if(labels[next]) [ui.eyebrow.textContent,ui.title.textContent,ui.brief.textContent,ui.go.textContent]=labels[next];
 if(next!=='play'&&next!=='menu')ui.go.focus({preventScroll:true});if(next==='play')ui.go.blur();
}
function start(kind='pump'){sector=kind;try{const AC=window.AudioContext||window.webkitAudioContext;if(AC){audio??=new AC();audio.resume().catch(()=>{})}}catch{}s=newState();if(sector==='dock')dockSetup(s);stage();overlay('play');hud()}
function pause(){if(mode==='play')overlay('pause');else if(mode==='pause')overlay('play')}
function handle(k){
 if(k==='Escape'){pause();return}if(mode!=='play')return;
 if(sector==='pump'&&['Digit1','Digit2','KeyQ'].includes(k)){const next=k==='KeyQ'?1-s.gun:Number(k.at(-1))-1;if(next!==s.gun){s.gun=next;s.reload=0;s.cool=Math.max(s.cool,.14);emit('reload')}}
 if(k==='KeyR'&&(sector==='pump'||s.armed))reload();
 if(k==='KeyE'){
  if(sector==='dock'){dockInteract();return}
  if(s.phase==='ready'&&dist(s.p,cmd)<66){s.phase='hold';s.spawn=rand(.85,1.8);emit('door')}
  else if(s.phase==='exit'&&dist(s.p,gate)<62){emit('door');overlay('won')}
 }
}
function reload(){const a=s.ammo[s.gun],g=guns[s.gun];if(s.reload<=0&&a.in<g.mag&&a.res>0){s.reload=g.load;emit('reload')}}
function bits(x,y,color,n=5,vel=105){for(let i=0;i<n;i++)if(s.dust.length<250){const a=rand(0,tau),v=rand(16,vel),life=rand(.13,.38);s.dust.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life,max:life,color})}}
function shoot(){
 if(sector==='dock'&&!s.armed)return;
 const g=guns[s.gun],a=s.ammo[s.gun],p=s.p;if(s.cool>0||s.reload>0)return;if(!a.in){reload();return}
 a.in--;s.cool=g.gap;p.flash=.08;s.shake=s.gun?3.6:1.45;emit(s.gun?'scatter':'pulse');
 let got=false;for(let j=0;j<g.n;j++){
  const angle=p.a+(g.n>1?g.spread*(j/(g.n-1)-.5):0)+rand(-.013,.013),dx=Math.cos(angle),dy=Math.sin(angle);
  let x=p.x,y=p.y;for(let i=12;i<g.range;i+=7){x=p.x+dx*i;y=p.y+dy*i;if(blocked(x,y,1)){if(j%2===0)bits(x,y,'#b6d5cb',2,64);break}
   const e=s.enemies.find(e=>e.hp>0&&Math.hypot(x-e.x,y-e.y)<e.r+1);
   if(e){e.hp-=g.damage;e.spark=.10;e.kx+=dx*(s.gun?48:42);e.ky+=dy*(s.gun?48:42);got=true;bits(x,y,e.t===2?'#f7c987':'#87f2bc',3);break}
  }
  s.traces.push({x1:p.x+dx*18,y1:p.y+dy*18,x,y,life:.085,color:g.color});
 }if(got)emit('hit');
}
// Unannounced surges, not alternating formations. All times are private simulation state.
const breaches=[
 {x:70,y:247},{x:1130,y:288},{x:100,y:150},{x:1095,y:154},
 {x:103,y:594},{x:1110,y:587},{x:382,y:124},{x:868,y:125}
];
const cap=82;
function offBeam(o,p=s.p){
 const a=Math.atan2(o.y-p.y,o.x-p.x)-p.a;
 return dist(o,p)>320||Math.cos(a)<.81;
}
function pickBreach(exclude=[]){
 const far=breaches.filter(o=>!exclude.includes(o)&&dist(o,s.p)>166);
 const hidden=far.filter(o=>offBeam(o));const pool=hidden.length?hidden:far;
 return pool.length?pool[Math.floor(rand(0,pool.length))]:null;
}
function queueCluster(site,count,delay,pressure,spill=.98){
 if(!site)return;
 for(let i=0;i<count;i++){
  const roll=Math.random(),t=pressure>.28&&roll<.095+pressure*.12?2:pressure>.12&&roll<.39+pressure*.17?1:0;
  const spread=i===0?0:Math.pow(Math.random(),1.8)*spill;
  s.pending.push({time:s.elapsed+delay+spread,site,t});
 }
}
function spawnOne({site,t}){
 if(s.enemies.length>=cap)return;
 const cf=types[t];let point;
 for(let i=0;i<18;i++){
  const pos={x:clamp(site.x+rand(-33,34),floor.x+cf.r+2,floor.x+floor.w-cf.r-2),y:clamp(site.y+rand(-45,45),floor.y+cf.r+2,floor.y+floor.h-cf.r-2)};
  if(blocked(pos.x,pos.y,cf.r)||dist(pos,s.p)<118)continue;
  point=pos;if(!s.enemies.some(other=>dist(pos,other)<(cf.r+other.r)*.64))break;
 }
 if(!point)return;
 const {x,y}=point;s.enemies.push({x,y,t,...cf,a:rand(-Math.PI,Math.PI),spark:0,kx:0,ky:0,target:null,path:rand(.02,.16),born:.28+rand(0,.17),speed:cf.speed*rand(.84,1.18)});
}
function director(dt){
 if(!s.awake&&s.phase==='ready'&&dist(s.p,{x:600,y:543})>105){
  s.awake=true;
  queueCluster(pickBreach(),5,.35,0,1.32);
 }
 if(s.phase==='hold'){
  s.time+=dt;s.spawn-=dt;
  if(s.spawn<=0){
   const pressure=clamp(s.time/duration,0,1);
   const lead=pickBreach(),big=s.surges===0||Math.random()<.44+pressure*.32;
   queueCluster(lead,Math.round(rand(big?10:3,big?18:8)+pressure*5),0,pressure,big?1.05:1.9);
   if(big){
    const flank=pickBreach([lead]);
    queueCluster(flank,Math.round(rand(4,10)+pressure*5),rand(.24,1.65),pressure,1.35);
   }
   if(pressure>.56&&Math.random()<.28)queueCluster(pickBreach([lead]),Math.round(rand(3,7)),rand(1.1,2.5),pressure);
   ++s.surges;s.spawn=big?rand(7,11.2):rand(3.4,6.8);
  }
  if(s.time>=duration){s.phase='exit';s.pending.length=0;emit('door')}
 }
 s.pending=s.pending.filter(job=>{if(job.time>s.elapsed)return true;spawnOne(job);return false});
}

function step(dt){
 if(mode!=='play')return;const p=s.p;s.elapsed+=dt;p.inv=Math.max(0,p.inv-dt);p.flash=Math.max(0,p.flash-dt);s.cool=Math.max(0,s.cool-dt);s.shake=Math.max(0,s.shake-30*dt);
 const mx=+key.has('KeyD')-+key.has('KeyA'),my=+key.has('KeyS')-+key.has('KeyW'),l=Math.hypot(mx,my);if(l)move(p,mx/l*222*dt,my/l*222*dt);
 if(ptr.inside||ptr.down)p.a=Math.atan2(ptr.y-p.y,ptr.x-p.x);
 if(s.reload>0){s.reload-=dt;if(s.reload<=0){const a=s.ammo[s.gun],load=Math.min(guns[s.gun].mag-a.in,a.res);a.in+=load;a.res-=load;emit('reload')}}
 if(ptr.down)shoot();
 if(sector==='dock')dockDirector(dt);else director(dt);
 for(const e of s.enemies){
  if(e.hp<=0||e.idle)continue;e.spark=Math.max(0,e.spark-dt);e.born-=dt;e.path-=dt;
  let goal=p;if(e.t===1&&p.y>440&&dist(e,p)>180){goal={x:clamp(p.x+(e.x<p.x?-63:63),83,1117),y:clamp(p.y-35,140,597)}}
  if(e.path<0){e.target=routeTo(e,goal);e.path=rand(.15,.32)}
  const a=Math.atan2((e.target||goal).y-e.y,(e.target||goal).x-e.x);e.a=a;
  let vx=Math.cos(a)*e.speed,vy=Math.sin(a)*e.speed;
  for(const other of s.enemies){if(e===other||other.hp<=0)continue;const dx=e.x-other.x,dy=e.y-other.y,dd=Math.hypot(dx,dy),r=(e.r+other.r)*.83;if(dd>0&&dd<r){vx+=dx/dd*(r-dd)*5;vy+=dy/dd*(r-dd)*5}}
  move(e,(vx+e.kx)*dt,(vy+e.ky)*dt);e.kx*=Math.pow(.013,dt);e.ky*=Math.pow(.013,dt);
  if(e.born<=0&&dist(e,p)<e.r+p.r+2&&p.inv<=0){p.hp=Math.max(0,p.hp-e.hit);p.inv=.69;s.shake=5;emit('hurt');if(!p.hp){overlay('dead');break}}
 }
 for(const e of s.enemies)if(e.hp<=0){s.kills++;s.scars.push({x:e.x,y:e.y,r:e.r,a:e.a,t:e.t});if(s.scars.length>130)s.scars.shift();bits(e.x,e.y,e.color,8,130);if(sector==='pump'&&s.kills%16===0)s.drops.push({x:e.x,y:e.y,k:s.kills%32===0?'hp':'ammo'})}
 s.enemies=s.enemies.filter(e=>e.hp>0);s.drops=s.drops.filter(d=>{if(dist(d,p)>26)return true;if(d.k==='hp'){if(p.hp===100)return true;p.hp=Math.min(100,p.hp+28)}else{s.ammo[1].res+=10}emit('pickup');return false});
 s.traces=s.traces.filter(b=>(b.life-=dt)>0);s.dust=s.dust.filter(b=>{b.x+=b.vx*dt;b.y+=b.vy*dt;return (b.life-=dt)>0});
}
function rect(ctx,x,y,w,h,fill){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h)}
function ellipse(ctx,x,y,rx,ry,color,angle=0){ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,tau);ctx.fillStyle=color;ctx.fill()}
function stroke(ctx,pts,color,w=1){ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()}
const bg=document.createElement('canvas');bg.width=W;bg.height=H;const b=bg.getContext('2d');
function seeded(n){return ((Math.sin(n*91.173)*17241.46)%1+1)%1}
function stripes(ctx,x,y,w,h){
 ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();rect(ctx,x,y,w,h,'#1c2527');for(let i=-h;i<w;i+=24)stroke(ctx,[[x+i,y+h],[x+i+h,y]],'#a37c40',10);ctx.restore();
}
const wetSpots=[[127,393,92,27],[312,283,118,35],[347,513,142,45],[516,438,84,24],[702,543,157,42],[925,218,154,50],[962,398,104,33],[1077,567,59,28],[638,175,81,30],[486,593,98,20],[202,587,56,21]];
function grime(ctx,x,y,rx,ry,alpha){
 ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);const g=ctx.createRadialGradient(0,0,.04,0,0,1);g.addColorStop(0,alpha);g.addColorStop(1,'#0000');rect(ctx,-1,-1,2,2,g);ctx.restore();
}
function polygon(ctx,pts,color){ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill()}
function wetPath(ctx,x,y,rx,ry,seed){
 ctx.beginPath();for(let i=0;i<29;i++){const a=i/29*tau,f=.65+.32*seeded(seed+i*17)+.12*Math.sin(i*.9);const px=x+Math.cos(a)*rx*f,py=y+Math.sin(a)*ry*f;i?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.closePath();
}
function weatherFloor(){
 b.save();b.beginPath();b.rect(floor.x,floor.y,floor.w,floor.h);b.clip();
 for(let i=0;i<90;i++){
  const x=45+seeded(i*9+5)*1110,y=106+seeded(i*7+8)*527;
  grime(b,x,y,32+seeded(i*13+7)*112,9+seeded(i*3+42)*48,i%3===0?'#77523940':i%3===1?'#0b171b9e':'#b6b09a29');
 }
 for(let i=0;i<16900;i++){
  const x=49+seeded(i*2+222)*1102,y=108+seeded(i*2+901)*522;
  rect(b,x,y,.5+seeded(i+39)*2.3,.5+seeded(i+10),i%6===0?'#b9b29c29':i%2?'#02131740':'#b9c7c222');
 }
 for(let i=0;i<39;i++){
  let x=60+seeded(i*11+2)*1070,y=120+seeded(i*11+3)*497;const path=[[x,y]];
  for(let j=0;j<5;j++){x+=4+seeded(i*44+j)*17;y+=(seeded(i*9+j+101)-.46)*27;path.push([x,y])}
  stroke(b,path,'#0f1517a9',1.3);stroke(b,path.map(([px,py])=>[px,py+1.4]),'#88958d30',.8);
  const [px,py]=path[2];stroke(b,[[px,py],[px+8,py-8],[px+20,py-14]],'#111b1cb0',.9);
 }
 wetSpots.forEach(([x,y,rx,ry],i)=>{
  b.save();wetPath(b,x,y,rx,ry,i*33+2);b.fillStyle='#080f18a9';b.fill();b.lineWidth=1;b.strokeStyle='#6d9c972b';b.stroke();b.clip();
  grime(b,x-rx*.27,y-ry*.18,rx,ry*.98,i%3===0?'#635d3a8a':'#406b707b');
  for(let n=0;n<45;n++){const m=i*100+n*3,xx=x-rx+seeded(m+17)*rx*2,yy=y-ry+seeded(m+29)*ry*2;stroke(b,[[xx,yy],[xx+2+seeded(m+81)*22,yy+.3]],n%5===0?'#c6d5ae47':'#67a2ab25',.6+seeded(m+7)*1.15)}
  b.restore();
 });
 for(const [x,y,a] of [[343,565,0],[836,561,0],[797,156,Math.PI],[580,472,0]]){
  b.save();b.translate(x,y);b.rotate(a);
  stroke(b,[[-19,0],[17,0],[8,-8]],'#b69a5e79',4);stroke(b,[[17,0],[8,8]],'#b69a5e79',4);
  for(let i=0;i<15;i++)rect(b,-20+seeded(i*17+x)*39,-9+seeded(i*23+y)*18,3,1.5,'#2b2e2d');
  b.restore();
 }
 // Broken pieces in shallow corners; ground dressing only, no invisible blockers.
 for(const [x,y] of [[116,156],[289,246],[90,566],[1008,522],[1122,608],[114,317],[679,126],[510,608]]){
  for(let j=0;j<14;j++){const n=x+y+j*7,xx=x+(seeded(n)-.5)*60,yy=y+(seeded(n+12)-.5)*43,l=2+seeded(n+23)*8;
    polygon(b,[[xx-2,yy+2],[xx+l+2,yy+5],[xx+l+4,yy-2]],'#0b1519a0');
    polygon(b,[[xx,yy],[xx+l,yy+2],[xx+l-2,yy-3],[xx+1,yy-5]],j%4===0?'#755e46':'#465253');
  }
 }
 for(const r of [pump,...crates]){grime(b,r.x+r.w*.5,r.y+r.h+9,r.w*.66,40,'#0b161ccf');grime(b,r.x+r.w*.93,r.y+r.h*.52,65,r.h*.75,'#0d1517b0');}
 b.restore();
}
function pipe(ctx,pts,r){
 stroke(ctx,pts.map(([x,y])=>[x+4,y+6]),'#02080cda',r+9);
 stroke(ctx,pts,'#1b292a',r+4);stroke(ctx,pts,'#47595a',r);
 stroke(ctx,pts.map(([x,y])=>[x-2,y-3]),'#72827f',r*.47);
 stroke(ctx,pts.map(([x,y])=>[x-3,y-5]),'#88948d66',2.4);
}
function frameDressing(){
 b.save();b.lineJoin='round';
 pipe(b,[[0,65],[160,65],[200,89],[387,89]],18);
 pipe(b,[[1200,56],[1012,56],[977,88],[851,88]],25);
 pipe(b,[[20,430],[20,612],[67,658],[295,658]],17);
 pipe(b,[[1180,430],[1180,616],[1138,652],[929,652]],23);
 for(const [x,y] of [[79,65],[153,65],[294,89],[340,89],[1076,56],[1033,56],[902,88],[131,658],[226,658],[1026,652],[1102,652]]){
  rect(b,x-3,y-14,7,28,'#1f2a2c');rect(b,x-2,y-13,3,25,'#68736d');rect(b,x+4,y+3,8,5,'#8a543c66');
 }
 for(const [x,y] of [[205,94],[971,97],[1121,602],[92,622]]){
  grime(b,x,y,61,32,'#8d46194d');
 }
 for(const [x,y,s] of [[120,85,0],[1082,88,1],[259,609,1],[955,130,0]]){
  b.beginPath();b.moveTo(x-33,y-12);b.bezierCurveTo(x-27,y+23,x+17,y+20,x+33,y-2);b.strokeStyle=s?'#080f128b':'#0a141be0';b.lineWidth=2.8;b.stroke();
 }
 b.restore();
}
function ageHardware(){
 for(const {x,y,w,h} of [pump,...crates]){
  b.save();b.beginPath();b.rect(x,y,w,h);b.clip();
  for(let i=0;i<530;i++){
   const xx=x+seeded(i*5+x)*w,yy=y+seeded(i*7+y)*h;
   rect(b,xx,yy,1+seeded(i*11+31)*6,.4+seeded(i*13+4)*1.4,i%5===0?'#d5b1974b':i%2===0?'#a4673c58':'#0d1d2480');
  }
  for(let i=0;i<11;i++){const xx=x+seeded(i*13+x)*w,yy=y+seeded(i*19+43)*h;grime(b,xx,yy,16+seeded(i+7)*33,4+seeded(i+11)*20,i%2?'#3d200981':'#bf75413b')}
  for(let i=0;i<9;i++)ellipse(b,x+8+i*(w-16)/8,y+h-6,2,1.6,'#a7a79a');
  b.restore();
 }
}
const shade=document.createElement('canvas');shade.width=W;shade.height=H;const sh=shade.getContext('2d');
function lightPlate(){
 const v=sh.createRadialGradient(645,365,210,604,350,690);v.addColorStop(0,'#060a1014');v.addColorStop(.6,'#0a10172e');v.addColorStop(1,'#03060bc7');rect(sh,0,0,W,H,v);
 grime(sh,233,142,184,112,'#c573343e');grime(sh,918,146,264,145,'#6bb4c13b');grime(sh,818,558,217,104,'#58869836');
 grime(sh,431,369,190,176,'#0b111d3c');grime(sh,100,385,164,210,'#1717193b');
}
function ambient(){
 const t=s.elapsed;
 c.drawImage(shade,0,0);
 const f=.68+.28*Math.sin(t*.83)+.04*Math.sin(t*19);
 c.save();c.globalAlpha=.47+.41*f;
 glow(202,118,151,'#f4a04d2f');glow(945,123,133,'#8fddff2d');glow(793,585,127,'#88adc21d');c.restore();
 for(const [i,[x,y,rx,ry]] of wetSpots.entries()){
  const f=.18+.12*Math.sin(t*1.7+i),xx=x-rx*.37+Math.sin(t*.68+i)*5;
  c.globalAlpha=f;stroke(c,[[xx,y-ry*.11],[xx+rx*.23,y-ry*.11]],i%3===0?'#f9ae75':'#a3e0dc',1);
 }c.globalAlpha=1;
 for(let i=0;i<17;i++){
  const n=i*11,x=(seeded(n+2)*1120+t*(4+seeded(n+1)*9))%1120+39,y=119+seeded(n+79)*440+Math.sin(t*.56+i)*7;
  c.globalAlpha=.11+.07*Math.sin(t+i*2);ellipse(c,x,y,1.2,.8,'#b5ceca');
 }c.globalAlpha=1;
}

const art=Object.create(null);
const atlas=typeof WINDOW_ART==='object'?WINDOW_ART:null;
function loadArt(){
 if(typeof Image!=='function')return;let pending=0;
 for(const file of ['floor','mobs','pumpbank']){
  const img=new Image();++pending;
  const done=()=>{if(!--pending){stage();if(mode!=='play')render()}};
  img.onload=()=>{art[file]=img;done()};img.onerror=done;
  img.src=atlas?.[file]?.url??file+'.webp';
 }
}
function atlasCell(n){
 const img=art.mobs;if(!img)return null;const cell=atlas?.mobs?.cells?.[n];
 if(cell)return cell;
 const w=Math.floor(img.width/2),h=Math.floor(img.height/2);
 return [n%2*w,Math.floor(n/2)*h,w,h];
}
function unitSprite(n,x,y,face,max,stretch=1,flash=0){
 const image=art.mobs,src=atlasCell(n);if(!src)return false;
 const [sx,sy,rawW,sh]=src,sw=n===0&&sector==='dock'&&!s.armed?Math.round(rawW*.77):rawW,scale=max/Math.max(rawW,sh),w=sw*scale,h=sh*scale*stretch;
 c.save();c.translate(x,y);c.rotate(face);
 if(flash>0)c.filter='brightness(1.5)';
 c.drawImage(image,sx,sy,sw,sh,-w*(n===0?.46:.49),-h/2,w,h);
 c.restore();return true;
}
function castBeam(ctx,p){
 const maxRange=428,relative=a=>Math.atan2(Math.sin(a-p.a),Math.cos(a-p.a));
 const offsets=Array.from({length:35},(_,i)=>-.68+i*1.36/34);
 const opaque=sector==='dock'?dock.storage:blocks;
 for(const box of opaque)for(const x of [box.x,box.x+box.w])for(const y of [box.y,box.y+box.h]){
  const a=relative(Math.atan2(y-p.y,x-p.x));if(Math.abs(a)<.675)offsets.push(a-.0003,a+.0003);
 }
 offsets.sort((a,b)=>a-b);ctx.beginPath();ctx.moveTo(p.x,p.y);
 for(const a of offsets){
  const theta=p.a+a,dx=Math.cos(theta),dy=Math.sin(theta);let r=maxRange;
  for(const q of opaque){
   const ax=Math.abs(dx)<1e-7?1e-7:dx,ay=Math.abs(dy)<1e-7?1e-7:dy;
   const l=(q.x-p.x)/ax,h=(q.x+q.w-p.x)/ax,b=(q.y-p.y)/ay,t=(q.y+q.h-p.y)/ay;
   const near=Math.max(Math.min(l,h),Math.min(b,t)),far=Math.min(Math.max(l,h),Math.max(b,t));
   // Keep the struck surface readable; space behind it stays in shadow.
   if(far>=near&&near>0)r=Math.min(r,Math.max(near,Math.min(far,near+20)));
  }
  ctx.lineTo(p.x+dx*r,p.y+dy*r);
 }
 ctx.closePath();ctx.clip();
}

function dockCargo(q,i){
 const {x,y,w,h}=q;grime(b,x+w*.57,y+h,w*.69,h*.56,'#000c');
 rect(b,x,y,w,h,'#252521');rect(b,x+3,y+3,w-6,h-6,i===1?'#55574e':'#565248');
 for(let xx=x+7;xx<x+w-5;xx+=9){
  rect(b,xx,y+5,3,h-10,i===1?'#767467':'#81705a');rect(b,xx+3,y+6,2,h-12,'#262d2c');
 }
 for(let n=0;n<500;n++){
  const j=n*13+x*29,xx=x+3+seeded(j+11)*(w-8),yy=y+3+seeded(j+73)*(h-8);
  rect(b,xx,yy,.8+seeded(j+17)*5,.7+seeded(j+29)*1.3,n%3?'#292e2c60':'#ab8e6d70');
 }
 for(const xx of [x+8,x+w-11]){rect(b,xx,y+4,4,h-9,'#625d4f');ellipse(b,xx+2,y+7,1.4,1.6,'#c2a384')}
 stroke(b,[[x+2,y+h-3],[x+w-2,y+h-3]],'#171c1c',3);
 if(i===1||i===0){stripes(b,x+w-45,y+7,37,5);rect(b,x+w-59,y+h-16,18,7,'#b5ad8e6e')}
}
function stageDock(){
 b.clearRect(0,0,W,H);rect(b,0,0,W,H,'#131b20');rect(b,24,61,1152,589,'#333633');rect(b,42,99,1116,541,'#202523');
 if(art.floor)b.drawImage(art.floor,0,0,art.floor.width,art.floor.height,floor.x,floor.y,floor.w,floor.h);
 else for(let y=108;y<628;y+=40)for(let x=50;x<1150;x+=82){const k=seeded(x+83*y);rect(b,x,y,80,39,k>.55?'#59544b':'#474540')}
 rect(b,floor.x,floor.y,floor.w,floor.h,'#17212932');
 b.save();b.beginPath();b.rect(floor.x,floor.y,floor.w,floor.h);b.clip();
 for(const [x,y,rx,ry] of [[92,351,123,181],[561,408,121,218],[755,403,236,136],[1050,601,163,60],[337,601,260,43],[1058,248,133,108]])grime(b,x,y,rx,ry,'#0d1418a3');
 for(const x of [642,962]){stroke(b,[[x,560],[x+105,560],[x+130,535]],'#cdc0a24a',4);stripes(b,x,575,95,4);}
 for(const [x,y,dir] of [[353,518,1],[461,532,1],[663,524,1],[720,459,-1],[749,309,-1],[810,185,1]]){
   if(dir===1){stroke(b,[[x-18,y],[x+15,y],[x+4,y-7]],'#c29f6159',3);stroke(b,[[x+15,y],[x+4,y+7]],'#c29f6159',3)}
   else{stroke(b,[[x,y+17],[x,y-16],[x-8,y-6]],'#c29f6159',3);stroke(b,[[x,y-16],[x+8,y-6]],'#c29f6159',3)}
 }
 for(let j=0;j<170;j++){
  const seed=j*61,x=76+seeded(seed+8)*1030,y=148+seeded(seed+19)*445;
  if((x>500&&x<595)||y>574||y<164){polygon(b,[[x-1,y],[x+5*seeded(seed+77),y-3],[x+11*seeded(seed+31),y+2]],j%4?'#262929b0':'#655744a0')}
 }
 for(const [x,y] of [[424,142],[695,598],[1091,531]]){
  grime(b,x,y,82,21,'#19303973');stroke(b,[[x-25,y+1],[x+3,y],[x+22,y+2]],'#8a9a8b4c',1);
 }
 b.restore();
 for(const [i,q] of dock.storage.entries())dockCargo(q,i);
 frameDressing();
 const {x,y,h}=dock.fence;stripes(b,x-8,y+3,35,h-4);
 rect(b,x+4,y,12,h,'#242d2e');rect(b,x+9,y,3,h,'#4a5451');
 for(let yy=y+10;yy<y+h;yy+=68){rect(b,x-6,yy,30,9,'#252b27');ellipse(b,x+9,yy+4,2.5,2,'#939684')}
 for(const [xx,yy] of [[x+9,y+h],[x+31,y+h+10],[x-12,y+h+6]]){rect(b,xx-3,yy-10,6,24,'#9e7947');rect(b,xx-3,yy-4,6,5,'#514632')}
 rect(b,49,630,1102,12,'#14191a');stripes(b,487,617,150,7);
 rect(b,59,635,119,9,'#524939');b.font='700 19px ui-monospace';b.fillStyle='#b9aa7270';
 b.fillText('A-07',165,561);b.fillText('B-08',863,545);
 sh.clearRect(0,0,W,H);lightPlate();
}
function drawMesh(){
 const f=dock.fence;
 c.save();c.globalAlpha=.53;
 for(let y=f.y+4;y<f.y+f.h;y+=7)stroke(c,[[f.x+1,y],[f.x+16,Math.min(f.y+f.h,y+13)]],'#687674',.45);
 c.restore();
}
function drawDockPoints(){
 const locked=s.phase!=='exit',g=dock.gate,m=dock.relay,i=dock.locker;
 rect(c,g.x-67,74,134,39,'#0c1214');
 for(let j=0;j<8&&locked;j++)rect(c,g.x-61,76+j*4.5,122,2.7,'#4c5552');
 stripes(c,g.x-64,108,128,5);label(g.x,142,locked?'维修门':'维修门已解锁',locked?'#bac0ac':'#9de6c3');
 if(!s.armed){grime(c,i.x,i.y,70,41,'#e99d554d');rect(c,i.x-17,i.y-12,34,23,'#202a2b');rect(c,i.x-14,i.y-9,28,15,'#536163');rect(c,i.x-12,i.y-8,9,3,'#ffbc72');stroke(c,[[i.x-9,i.y+2],[i.x+10,i.y+2]],'#91e4ed',3)}
 const reset=s.phase==='relay'||s.phase==='exit';
 rect(c,m.x-12,m.y-15,24,28,'#142327');rect(c,m.x-8,m.y-11,16,10,reset?'#79c9ac':'#c89256');rect(c,m.x-8,m.y+3,4,5,'#556059');
 if(s.phase==='relay'){ring(m.x,m.y,18+2*Math.sin(s.elapsed*8),'#87ebba80');bitsDockIndicator(m)}
}
function bitsDockIndicator(m){for(let j=0;j<3;j++)if((s.elapsed*8+j*3)%5<1.8)ellipse(c,m.x-4+4*j,m.y+7,1.25,1.25,'#b9dcc2')}
function dockLights(){
 const i=dock.locker,g=dock.gate,m=dock.relay;
 lightCut(139,539,118,.36);lightCut(480,525,85,.18);lightCut(708,317,81,.16);
 if(!s.armed)lightCut(i.x,i.y,64,.59);
 if(s.armed)lightCut(m.x,m.y,58,.37);
 if(s.phase==='exit')lightCut(g.x,g.y+16,93,.64);
}
function dockHud(p){
 const state={
 locker:['取走手枪','沿左侧橙灯找到装备箱 · E 拾取'],
 yard:['给维修门通电','从铁网南端绕行，找装卸场北侧的配电箱'],
 relay:['维修门通电中','留在装卸场或找掩护，门开后就能走'],
 exit:['穿过维修门','从右上方撤离 · 不用清场']
 }[s.phase];
 [ui.objective.textContent,ui.sub.textContent]=state;
 if(!s.armed){ui.gun.textContent='未装备';ui.ammo.textContent='—'}
 if(!s.armed&&dist(p,dock.locker)<61)return 'E  拿起脉冲手枪';
 if(s.phase==='yard'&&dist(p,dock.relay)<66)return 'E  启动维修门供电';
 if(s.phase==='exit'&&dist(p,dock.gate)<60)return 'E  通过维修门';
 return null;
}

function stage(){
 if(sector==='dock'){stageDock();return}
 rect(b,0,0,W,H,'#0b151a');rect(b,21,48,1158,606,'#293b41');rect(b,34,100,1132,540,'#14272c');
 if(art.floor){b.drawImage(art.floor,floor.x,floor.y,floor.w,floor.h);rect(b,floor.x,floor.y,floor.w,floor.h,"#13252c25")}
 else for(let j=0;j<8;j++)for(let i=0;i<17;i++){
  const x=50+i*64.7,y=108+j*65.25,v=40+Math.floor(seeded(i+17*j)*12);
  rect(b,x,y,63.8,64.3,'rgb('+v+','+(v+8)+','+(v+9)+')');stroke(b,[[x,y+63],[x+63,y+63]],'#1a272b');
  for(let k=0;k<12;k++){const n=i*31+j*112+k*47;rect(b,x+seeded(n)*60,y+seeded(n+1)*61,1+seeded(n+2)*4,1,'#c4dcd312')}
 }
 for(const x of [27,1152]){rect(b,x,110,22,520,'#102d32');for(let y=130;y<628;y+=17){stroke(b,[[x,y],[x+21,y]],'#42737a66');stroke(b,[[x,y+3],[x+21,y+3]],'#1a4047')}}
 rect(b,49,630,1102,13,'#16282e');stripes(b,96,620,1008,6);stripes(b,92,112,448,5);stripes(b,660,112,445,5);
 for(const x of [70,1130]){stroke(b,[[x,125],[x,214]],'#657b7d',3);stroke(b,[[x,316],[x,610]],'#657b7d',3)}
 for(let y=120;y<634;y+=24){for(const x of [32,1168])ellipse(b,x,y,2,2,'#678287')}
 for(let x=80;x<1140;x+=95){rect(b,x,62,58,33,'#1e3037');rect(b,x+5,69,47,4,'#5e7b7f');rect(b,x,96,58,3,'#0e1c24')}
 for(const x of [323,883]){const grad=b.createRadialGradient(x,114,1,x,114,108);grad.addColorStop(0,'#b5eeff24');grad.addColorStop(1,'#b5eeff00');rect(b,x-108,8,216,216,grad);rect(b,x-26,103,52,4,'#b5eef2')}
 if(!art.floor)weatherFloor();
 else {grime(b,564,414,222,63,"#11151abc");grime(b,235,246,85,38,"#101418ac");grime(b,970,516,82,37,"#101418ac");stripes(b,96,620,1008,6)}
 for(const crate of crates){rect(b,crate.x-3,crate.y+4,crate.w+9,crate.h+6,'#0006');rect(b,crate.x,crate.y,crate.w,crate.h,'#202b2c');rect(b,crate.x+3,crate.y+3,crate.w-6,crate.h-7,'#545951');stroke(b,[[crate.x+5,crate.y+8],[crate.x+crate.w-6,crate.y+8]],'#989780',2);stripes(b,crate.x+6,crate.y+crate.h-13,crate.w-12,5)}
 rect(b,pump.x-8,pump.y+5,pump.w+19,pump.h+13,'#05090eb0');rect(b,pump.x,pump.y,pump.w,pump.h,'#192529');rect(b,pump.x+5,pump.y+5,pump.w-10,pump.h-10,'#47585c');rect(b,pump.x+14,pump.y+14,pump.w-28,pump.h-26,'#293e46');stripes(b,pump.x+7,pump.y+pump.h-12,pump.w-14,6);
 for(let i=0;i<3;i++){
  const x=pump.x+56+i*90,y=pump.y+60;rect(b,x-24,y+14,48,62,'#14232b');rect(b,x-15,y+18,30,60,'#53727a');rect(b,x-11,y+18,7,60,'#749198');rect(b,x-24,y+54,48,9,'#253d46');
  ellipse(b,x,y,33,35,'#14222b');ellipse(b,x,y-4,31,32,'#607a80');ellipse(b,x,y-5,25,27,'#2d4854');ellipse(b,x-3,y-8,16,17,'#44636c');
  stroke(b,[[x-18,y-13],[x-9,y-25],[x+8,y-27]],'#8da1a1',2);for(let k=-3;k<=3;k++)rect(b,x+k*6,y-7,3,13,'#1d3440');
  ellipse(b,x+19,y+8,3,3,'#78dec7');
 }
 ageHardware();
 if(art.pumpbank){const im=art.pumpbank,src=atlas?.pumpbank?.bounds??[0,0,im.width,im.height];rect(b,pump.x+2,pump.y+2,pump.w-4,pump.h-4,'#162024');b.drawImage(im,...src,pump.x,pump.y,pump.w,pump.h)}
 frameDressing();lightPlate();
 for(const d of doors){rect(b,d.x-22,d.y-57,44,114,'#0a1216');stripes(b,d.x-17,d.y-60,34,8);stripes(b,d.x-17,d.y+51,34,8);rect(b,d.x-13,d.y-42,26,85,'#15252a');for(let y=d.y-37;y<d.y+39;y+=9)stroke(b,[[d.x-11,y],[d.x+11,y]],'#203b43')}
}
function label(x,y,t,color='#c4dadd'){c.font='700 13px system-ui';c.textAlign='center';c.fillStyle=color;c.fillText(t,x,y)}
function ring(x,y,r,color,width=2){c.beginPath();c.arc(x,y,r,0,tau);c.lineWidth=width;c.strokeStyle=color;c.stroke()}
function glow(x,y,r,color){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#0000');rect(c,x-r,y-r,r*2,r*2,g)}
function enemy(e){
 if(art.mobs){const n=[36,49,62][e.t],stride=Math.sin(s.elapsed*(e.t===1?19:13)+e.x*.026);ellipse(c,e.x+1,e.y+5,e.r+3,e.r*.69,"#0008");unitSprite(e.t+1,e.x,e.y,e.a+stride*.045,n,1+stride*.075,e.spark);return}
 c.save();c.translate(e.x,e.y);c.rotate(e.a);const f=e.spark>0?'#fce7c5':e.color;
 ellipse(c,-1,4,e.r+3,e.r*.82,'#0008');
 const count=e.t===0?3:2, len=e.t===0?10:e.t===1?16:11;
 for(let i=0;i<count;i++){for(const side of [-1,1]){const x=(i-(count-1)/2)*e.r*.72, o=Math.sin(s.elapsed*(e.t===1?22:14)+i*2+side)*3;
  stroke(c,[[x,side*e.r*.4],[x-4+o,side*(len+e.r*.32)],[x+(e.t===1?7:3)+o,side*(len+e.r*.59)]],e.t===2?'#71878a':'#192b2b',e.t===2?7:3.5);ellipse(c,x-4+o,side*(len+e.r*.32),2.4,2.4,e.t===2?'#a0afb1':f);}}
 ellipse(c,-1,0,e.r*.9,e.r*(e.t===1?.47:.71),e.t===2?'#52666a':'#294844');
 ellipse(c,e.r*.35,0,e.r*.55,e.r*.42,f);
 if(e.t===2){stroke(c,[[-13,-13],[5,-19],[17,-11],[21,0],[17,11],[5,19],[-13,13]],'#c5d2ce',3);stroke(c,[[16,-8],[21,-6],[21,6],[16,8]],'#f7ac59',2);}
 else if(e.t===1)stroke(c,[[7,-5],[15,0],[7,5]],'#602e1b',2);
 else for(let i=0;i<3;i++)ellipse(c,-7+i*5,0,1.7,1.7,f);
 c.restore();
}
function actor(p){
 if(art.mobs){const moving=key.has('KeyW')||key.has('KeyA')||key.has('KeyS')||key.has('KeyD'),sway=moving?Math.sin(s.elapsed*21):0;ellipse(c,p.x+1,p.y+4,14,10,"#000a");unitSprite(0,p.x-Math.cos(p.a)*p.flash*24,p.y+sway*1.4,p.a+sway*.025,43+(s.gun?2:0),1+sway*.032,p.inv>.58?1:0);if(p.flash>0){const x=p.x+Math.cos(p.a)*25,y=p.y+Math.sin(p.a)*25;glow(x,y,s.gun?57:40,s.gun?"#ffbb6bb5":"#aafbffb0");ellipse(c,x,y,s.gun?11:7,2.8,"#fff3cd",p.a)}return}
 c.save();c.translate(p.x,p.y);c.rotate(p.a);
 ellipse(c,-1,5,16,14,'#000a');ellipse(c,-4,0,11,12,'#27363d');ellipse(c,1,9,6,4,'#f29952');ellipse(c,1,-9,6,4,'#c66f39');
 rect(c,-12,-8,8,16,'#344b55');rect(c,-12,-3,2,6,'#62fbd3');ellipse(c,2,0,6.8,6.8,'#141e26');ellipse(c,4,-1,4,5,'#d4b09e');stroke(c,[[10,6],[17,3]],'#71828a',4);
 rect(c,10,-2,s.gun?23:14,s.gun?6:4,s.gun?'#e8a354':'#a9cbd3');rect(c,s.gun?28:20,-1,4,3,'#7ffbea');
 if(p.flash>0){glow(s.gun?35:26,0,44,s.gun?'#ffd488b0':'#9bfdffc0');ellipse(c,s.gun?36:27,0,s.gun?13:8,4,'#fff8d4')}
 c.restore();
}
// Composite light as a cutout in a separate darkness layer. The HUD never sits under it.
const fog=document.createElement('canvas');fog.width=W;fog.height=H;const fogCtx=fog.getContext('2d');
const beam=document.createElement('canvas');beam.width=405;beam.height=395;const beamCtx=beam.getContext('2d');
function makeBeam(){
 const g=beamCtx.createRadialGradient(2,197,22,2,197,396);
 for(const [at,opacity] of [[0,.97],[.22,.91],[.46,.73],[.68,.43],[.89,.13],[1,0]])g.addColorStop(at,'rgba(0,0,0,'+opacity+')');
 for(const i of Array.from({length:19},(_,i)=>i)){const half=.634-i*.0164,alpha=.022+i*.0084;
  beamCtx.globalAlpha=alpha;beamCtx.fillStyle=g;beamCtx.beginPath();beamCtx.moveTo(2,197);beamCtx.arc(2,197,398,-half,half);beamCtx.closePath();beamCtx.fill();
 }beamCtx.globalAlpha=1;
}
function lightCut(x,y,r,strength){
 const g=fogCtx.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,'rgba(0,0,0,'+strength+')');g.addColorStop(.44,'rgba(0,0,0,'+strength*.92+')');g.addColorStop(1,'#0000');
 rect(fogCtx,x-r,y-r,r*2,r*2,g);
}
function applyDarkness(){
 const p=s.p;
 fogCtx.globalCompositeOperation='source-over';fogCtx.clearRect(0,0,W,H);
 rect(fogCtx,0,0,W,H,'rgba(1,4,7,'+(s.phase==='ready'?.92:.965)+')');
 fogCtx.globalCompositeOperation='destination-out';
 if(p.hp>0){
  lightCut(p.x,p.y,99,1);
  fogCtx.save();castBeam(fogCtx,p);fogCtx.translate(p.x,p.y);fogCtx.rotate(p.a);fogCtx.drawImage(beam,-2,-197);fogCtx.restore();
  if(p.flash>0)lightCut(p.x+Math.cos(p.a)*34,p.y+Math.sin(p.a)*34,s.gun?176:129,.51+p.flash*5);
 }
 if(sector==='dock')dockLights();else {
 if(s.phase==='ready')lightCut(cmd.x,cmd.y,47,.32);
 lightCut(246,139,161,.20);lightCut(540,593,97,.14);
 if(s.phase==='exit')lightCut(gate.x,gate.y+7,96,.56);
 }
 fogCtx.globalCompositeOperation='source-over';
 c.drawImage(fog,0,0);
 if(sector==='pump'){glow(246,139,115,'#d3964d1d');glow(540,593,85,'#536e7c15');
 if(s.phase==='ready')ellipse(c,cmd.x,cmd.y-6,2.8,1.8,'#ffb25ed1');
 if(s.phase==='exit'){ellipse(c,gate.x-45,gate.y-9,3,2,'#a1f5d0');ellipse(c,gate.x+45,gate.y-9,3,2,'#a1f5d0')}}
}

function render(){
 c.save();c.fillStyle='#10181b';c.fillRect(0,0,W,H);if(s.shake>0)c.translate(rand(-s.shake,s.shake),rand(-s.shake,s.shake));c.drawImage(bg,0,0);ambient();
 if(sector==='dock')drawDockPoints();else {
 const on=s.phase==='exit';rect(c,546,74,108,41,'#0a171a');
 if(on){rect(c,549,104,102,6,'#70e6bd');glow(600,115,90,'#4bd7ac57')}else{for(let i=0;i<8;i++)rect(c,550,75+i*5,100,3,'#52646a');stripes(c,548,108,104,6)}
 label(600,138,on?'撤离口已开启':'撤离卷闸',on?'#95f7d5':'#a8baba');
 const active=s.phase!=='ready';glow(cmd.x,cmd.y,61,active?'#49e6be55':'#ffc36e64');rect(c,cmd.x-9,cmd.y-13,18,26,'#101b20');rect(c,cmd.x-6,cmd.y-10,12,8,active?'#78e6bf':'#ffc575');
 ring(cmd.x,cmd.y,21+Math.sin(s.elapsed*4)*3,active?'#7de8be60':'#ffba73b0');
 }
 for(const d of s.drops){ring(d.x,d.y,11,d.k==='hp'?'#7ffbc8':'#ffd079');if(d.k==='hp'){rect(c,d.x-5,d.y-1,10,2,'#a3ffe1');rect(c,d.x-1,d.y-5,2,10,'#a3ffe1')}else for(let i=-1;i<=1;i++)rect(c,d.x+i*4-1,d.y-4,3,8,'#ffd58c')}
 for(const e of s.scars){ellipse(c,e.x,e.y,e.r*1.22,e.r*.64,'#161b12ad',e.a);if(art.mobs){c.save();c.globalAlpha=.39;unitSprite(e.t+1,e.x,e.y,e.a+.3,e.r*2.4,.8);c.restore()}}
 for(const e of s.enemies)enemy(e);
 if(sector==='dock')drawMesh();
 for(const p of s.dust){c.globalAlpha=clamp(p.life/p.max,0,1);rect(c,p.x,p.y,2.5,2.5,p.color)}c.globalAlpha=1;
 for(const t of s.traces){c.globalAlpha=clamp(t.life/.085,0,1);stroke(c,[[t.x1,t.y1],[t.x,t.y]],t.color,1.6)}c.globalAlpha=1;
 if(s.p.hp>0)actor(s.p);
 applyDarkness();c.restore();
 if(mode==='play'&&(ptr.inside||ptr.down)){ring(ptr.x,ptr.y,9,'#031214',4);ring(ptr.x,ptr.y,9,'#dffff3',1.5);stroke(c,[[ptr.x-15,ptr.y],[ptr.x-7,ptr.y]],'#dffff3',1.4);stroke(c,[[ptr.x+7,ptr.y],[ptr.x+15,ptr.y]],'#dffff3',1.4)}
}
function hud(){
 const p=s.p,a=s.ammo[s.gun];
 ui.hp.textContent='生命 '+p.hp;ui.bar.style.width=p.hp+'%';ui.bar.style.background=p.hp<30?'#ff856e':'';ui.kills.textContent='击倒 '+s.kills;ui.gun.textContent=guns[s.gun].name;
 ui.ammo.textContent=s.reload>0?'换弹中…':a.in+' / '+(a.res===Infinity?'∞':a.res);
 ui.objective.textContent=s.phase==='ready'?'启动主泵':s.phase==='hold'?'撑到卷闸开启':'前往北侧撤离';
 ui.sub.textContent=s.phase==='ready'?'泵组右侧有橙灯，靠近按 E':s.phase==='hold'?'剩余 '+Math.max(0,Math.ceil(duration-s.time))+' 秒':'不用清场 · 到门口按 E';
 let msg=s.phase==='ready'&&dist(p,cmd)<66?'E  启动排水':s.phase==='exit'&&dist(p,gate)<62?'E  立即撤离':null;
 if(sector==='dock')msg=dockHud(p);
 if(msg)ui.prompt.textContent=msg;ui.prompt.hidden=!msg||mode!=='play';ui.hurt.style.opacity=mode==='play'?Math.max(0,p.inv-.36)*1.65:0;
}
const setPtr=e=>{const r=canvas.getBoundingClientRect();ptr.x=clamp((e.clientX-r.left)*W/r.width,0,W);ptr.y=clamp((e.clientY-r.top)*H/r.height,0,H)};
canvas.addEventListener('pointermove',e=>{setPtr(e);ptr.inside=true});canvas.addEventListener('pointerleave',()=>ptr.inside=false);
canvas.addEventListener('pointerdown',e=>{if(mode!=='play'||e.button!==0)return;e.preventDefault();setPtr(e);ptr.inside=true;ptr.down=true;s.p.a=Math.atan2(ptr.y-s.p.y,ptr.x-s.p.x);shoot();canvas.setPointerCapture(e.pointerId)});
function unpress(e){ptr.down=false;if(e?.pointerType==='touch')ptr.inside=false}
for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,unpress);
const controls=new Set(['KeyW','KeyA','KeyS','KeyD','KeyR','KeyE','KeyQ','Digit1','Digit2','Escape']);
window.addEventListener('keydown',e=>{if(!controls.has(e.code))return;e.preventDefault();if(!e.repeat)handle(e.code);if(mode==='play')key.add(e.code)});
window.addEventListener('keyup',e=>key.delete(e.code));
window.addEventListener('blur',()=>{if(mode==='play')overlay('pause')});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')overlay('pause')});
for(const el of document.querySelectorAll('[data-key]')){
 const k=el.dataset.key;el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);key.add(k)});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,()=>key.delete(k));
}
for(const el of document.querySelectorAll('[data-tap]'))el.addEventListener('click',()=>handle(el.dataset.tap));
ui.go.addEventListener('click',()=>mode==='pause'?overlay('play'):start(mode==='menu'?menuSelection:sector));
ui.extra.addEventListener('click',()=>{if(mode==='menu'){start('pump');return}sector='dock';s=dockSetup(newState());stage();overlay('menu');render()});ui.pause.addEventListener('click',pause);
ui.mute.addEventListener('click',()=>{muted=!muted;ui.mute.textContent='声音：'+(muted?'关':'开');ui.mute.setAttribute('aria-pressed',String(muted))});
sector='dock';s=dockSetup(newState());stage();makeBeam();overlay('menu');render();loadArt();
let lastHud=0, bank=0;function frame(ms){
 const dt=prev?Math.min(.075,(ms-prev)/1000):0;prev=ms;
 if(mode==='play'){bank+=dt;while(bank>=1/120){step(1/120);bank-=1/120}if(ms-lastHud>42){hud();lastHud=ms}render()}else bank=0;
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
