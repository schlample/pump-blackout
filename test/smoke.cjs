const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const noop=()=>{}; const gfx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop});
const el=()=>({style:{},dataset:{},getContext:()=>gfx,addEventListener:noop,focus:noop,blur:noop,setAttribute:noop});
const elements={}; const browser={Math,document:{getElementById:k=>elements[k]??=el(),createElement:el,querySelectorAll:()=>[],addEventListener:noop},window:{addEventListener:noop},requestAnimationFrame:noop};
const ctx=vm.createContext(browser);
vm.runInContext(fs.readFileSync('dist/game.js','utf8')+`
assert(mode==='menu','menu boots');start();assert(mode==='play','start');
const origin=s.p.y;key.add('KeyW');for(let i=0;i<160;i++)step(1/120);key.clear();assert(s.p.y<origin-100&&s.p.y>=pump.y+pump.h+15,'movement and pump collision');
s.p.x=778;s.p.y=345;handle('KeyE');assert(s.phase==='hold','pump starts');
for(let i=0;i<400;i++)step(1/120);assert(s.enemies.length>=8,'unannounced opening surge');assert(new Set(s.enemies.map(e=>Math.round(e.y))).size>4,'spawn positions vary');
pause();const frozen=s.time;step(.5);assert(s.time===frozen,'pause freezes time');pause();
key.clear();s.p.x=650;s.p.y=535; s.p.a=0;s.enemies=[{x:710,y:535,t:0,r:11,hp:25,kx:0,ky:0}];shoot();assert(s.ammo[0].in===11&&s.enemies[0].hp<=0,'pistol hit');step(1/120);assert(s.kills===1,'kill counted');handle('KeyR');for(let i=0;i<130;i++)step(1/120);assert(s.ammo[0].in===12,'reload');handle('Digit2');assert(s.gun===1,'swap');
s.spawn=100;s.time=89.98;for(let i=0;i<12;i++)step(1/120);assert(s.phase==='exit','exit unlocks');s.p.x=gate.x;s.p.y=gate.y+18;handle('KeyE');assert(mode==='won','extraction wins');start();s.p.hp=1;spawnOne({t:0,site:breaches[0]});s.enemies[0].born=0;s.enemies[0].x=s.p.x+5;s.enemies[0].y=s.p.y;step(1/120);assert(mode==='dead','damage and death');start();assert(s.p.hp===100&&s.kills===0,'retry resets');
start('dock');assert(s.p.x===115&&!s.armed&&s.phase==='locker','distinct loading bay boot');
assert(s.enemies.length===6&&s.enemies.every(e=>e.idle),'creatures already behind mesh');
const before=s.ammo[0].in;shoot();assert(s.ammo[0].in===before,'none equipped');
function walk(x,y,limit=4){
 for(let i=0;i<limit*120&&dist(s.p,{x,y})>7;i++){
  const dx=x-s.p.x,dy=y-s.p.y;key.clear();
  if(Math.abs(dx)>5)key.add(dx<0?'KeyA':'KeyD');if(Math.abs(dy)>5)key.add(dy<0?'KeyW':'KeyS');
  if(s.armed){const e=s.enemies.filter(e=>!e.idle&&clear(s.p,e,2)).sort((a,b)=>dist(a,s.p)-dist(b,s.p))[0];if(e){s.p.a=Math.atan2(e.y-s.p.y,e.x-s.p.x);shoot()}}
  step(1/120);
 }
 key.clear();assert(dist(s.p,{x,y})<=10,'can walk to '+x+','+y);
}
walk(270,515);handle('KeyE');assert(s.armed&&s.phase==='yard','pickup');
walk(510,518);assert(s.dockWake,'uncued encounter');
walk(646,518);assert(s.dockYard,'gap reaches yard');walk(748,460);walk(748,180);handle('KeyE');
assert(s.phase==='relay','restore dock power');
walk(1009,162);walk(1025,286);walk(1008,167);
if(s.phase!=='exit'){for(let i=0;i<340&&s.phase!=='exit'&&mode==='play';i++){const e=s.enemies.filter(e=>!e.idle&&clear(s.p,e,2)).sort((a,b)=>dist(a,s.p)-dist(b,s.p))[0];if(e){s.p.a=Math.atan2(e.y-s.p.y,e.x-s.p.x);shoot()}step(1/120)}}
assert(s.phase==='exit'&&mode==='play','first section can be completed '+s.phase+' '+mode+' '+s.p.hp+' '+s.doorClock);walk(1040,136);handle('KeyE');
assert(mode==='won','first section ending reachable');start('pump');assert(s.armed===undefined&&s.phase==='ready'&&s.p.x===600,'pump remain separate');

`,Object.assign(ctx,{assert:(condition,tag)=>assert.ok(condition,tag)}));console.log('PASS: menu, movement, collision, start, spawn, pause, hit, reload, switch, extraction, death, retry, dock pickup, encounter, walkable exit and section switch');
