(()=>{
'use strict';
const $=id=>document.getElementById(id),cv=$('c'),cx=cv.getContext('2d');
const TIERS=[{n:'weak',w:34,v:470,c:'#8498a6'},{n:'normal',w:26,v:720,c:'#3b9ede'},{n:'gold',w:20,v:970,c:'#dba000'},{n:'mythic',w:13,v:1230,c:'#8f3fe0'},{n:'ultra',w:7,v:1500}];
const G=1500,BR=8,SX=120,FR={g:.9855,s:.9,b:.99,r:.992,u:1};
const LIP={s:'#e6cd8a',r:'#e9a46b',u:'#ffb23d'};
const hx=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16));
/* sky top, sky bottom, 3 ridges, grass back, grass lip, earth */
const THEMES=[
['#bfe3fb','#f8fcff','#e3eff8','#d2e5f3','#c0dbee','#b6e6b0','#69bd7b','#c9a27a'],
['#ffe2b8','#fff6e6','#f6dcc0','#efcba8','#e6b891','#f3d9a0','#d9b25f','#d79a6a'],
['#cfe6ff','#f4fbff','#e6f1fb','#d7e7f7','#c5dcf1','#e7f4ff','#bfe0f5','#9fb9cc'],
['#f5b9c9','#ffe8d6','#f1d3e0','#e6bfd6','#d6a9c8','#c9a7d6','#8e6fb5','#8a6a8e'],
['#c4f0e8','#f2fffb','#d9f5ee','#c3ebe3','#a9ddd3','#a8e6c9','#3fb58a','#b99b78']].map(t=>t.map(hx));
const cur=THEMES[0].map(c=>c.slice()),rgb=i=>'rgb('+cur[i].map(Math.round)+')';
const END=n=>SX+3600*n+200*n*(n-1),stageAt=x=>{let n=1;while(x>=END(n))n++;return n};
const cl=(v,a,b)=>Math.min(b,Math.max(a,v)),circ=(x,y,r)=>{cx.moveTo(x+r,y);cx.arc(x,y,r,0,6.3)};
const ln=(a,b,c,d)=>{cx.beginPath();cx.moveTo(a,b);cx.lineTo(c,d);cx.stroke()};
const poly=a=>{cx.beginPath();a.forEach((p,i)=>i?cx.lineTo(p[0],p[1]):cx.moveTo(p[0],p[1]));cx.fill()};
const bar=$('bar'),curEl=document.createElement('u'),tierEl=$('tier'),toastEl=$('toast'),hintEl=$('hint');
TIERS.forEach(t=>{const i=document.createElement('i');i.className=t.n;i.style.flex=t.w;bar.appendChild(i)});
bar.appendChild(curEl);

let W,H,DPR,sc=1,S='menu',P,gx,gy,R,mx=0,my=0,tier=0,lock={x:1,y:-1},strokes=0,stage=1,ball,safe,hudKey='';
const cam={x:400,y:470},pw={t:0,d:1};
let best=0;try{best=+localStorage.getItem('sgg-best')||0}catch(e){}
function resize(){DPR=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*DPR;cv.height=H*DPR;sc=cl(Math.min(W/1100,H/640),.5,1.4)}
addEventListener('resize',resize);resize();

/* ---------- procedural hills ---------- */
const rn=(a,b)=>a+R()*(b-a);
function seg(x1,x2,y1,y2,t,th){P.push({x1,x2,y1,y2,t,th,wl:0,wr:0,bot:Math.max(y1,y2)+th})}
function run(len,dy,t,lin){                      // smooth (or straight) stretch of ground, 40px pieces
  const n=Math.max(1,Math.round(len/40)),f=s=>lin?s:(1-Math.cos(Math.PI*s))/2;
  for(let i=0;i<n;i++)seg(gx+len*i/n,gx+len*(i+1)/n,gy+dy*f(i/n),gy+dy*f((i+1)/n),t,900);
  gx+=len;gy+=dy;
}
function newWorld(){
  P=[];gx=-600;gy=480;
  R=(a=>()=>{let t=a+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296})(Math.random()*4294967296>>>0);
  run(1300,0,'g',1);P[0].wl=1;
}
function feature(){
  const n=stageAt(gx),e=END(n),s=Math.min(n,5),r=R();
  if(gx<e&&gx+900>=e){run(e+250-gx,0,'g',1);return}                         // flat plaza around the flag
  if(r<.15+.03*s){const h=rn(90,110),d=rn(14,18);run(60,0,'g',1);run(h,d,'s');run(h,-d,'s');run(60,0,'g',1)}   // sand pit
  else if(r<.3+.05*s){                                                      // ramp (sometimes with a booster run-up)
    run(rn(40,100),0,'g',1);if(R()<.5)run(120,0,'u',1);run(80,0,'g',1);
    run(rn(100,130),-rn(35,60),'r',1);P[P.length-1].wr=1;
    gy=Math.min(gy+rn(60,140),690);run(rn(260,460),rn(0,50),'g');
  }
  else if(r<.38+.06*s){run(60,0,'g',1);run(120,0,'u',1);run(60,0,'g',1)}    // booster pad
  else{const A=90+15*Math.min(n,6);let d=rn(-A,A);if(gy+d<300||gy+d>660)d=-d;run(rn(280,560),d,'g')}  // hill
}

/* ---------- physics ---------- */
function idx(x){let lo=0,hi=P.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(P[m].x1<=x)lo=m;else hi=m-1}return lo}
const ly=(p,x)=>p.y1+(p.y2-p.y1)*cl((x-p.x1)/(p.x2-p.x1),0,1);
function surf(x){const i=idx(x);for(let k=i;k>=Math.max(0,i-1);k--){const p=P[k];if(x>=p.x1-2&&x<=p.x2+2)return p}return null}
function sub(dt){
  const b=ball;
  b.vy+=G*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;
  const i=idx(b.x);
  for(let k=Math.max(0,i-2);k<=Math.min(P.length-1,i+2);k++){          // ramp cliffs and the start wall
    const p=P[k];
    if(b.y>ly(p,b.x)+BR*.5&&b.y<p.bot+BR){
      if(p.wl&&b.x>p.x1-BR&&b.x<p.x1+14){b.x=p.x1-BR;if(b.vx>0)b.vx*=-.4}
      else if(p.wr&&b.x<p.x2+BR&&b.x>p.x2-14){b.x=p.x2+BR;if(b.vx<0)b.vx*=-.4}
    }
  }
  const p=surf(b.x);if(!p)return;
  const sy=ly(p,b.x),pen=b.y+BR-sy;
  if(pen<=0||pen>=11)return;
  const L=Math.hypot(p.x2-p.x1,p.y2-p.y1),tx=(p.x2-p.x1)/L,ty=(p.y2-p.y1)/L,nx=ty,ny=-tx;
  b.y=sy-BR;b.on=p.t;
  const vn=b.vx*nx+b.vy*ny;
  if(vn<0){
    const tvx=b.vx-vn*nx,tvy=b.vy-vn*ny;
    if(-vn>150){const e=p.t=='s'?.08:.45,k=p.t=='s'?.5:1;b.vx=(tvx-vn*e*nx)*k;b.vy=(tvy-vn*e*ny)*k}
    else{b.vx=tvx;b.vy=tvy}
  }
  const f=Math.pow(FR[p.t],dt*60);b.vx*=f;b.vy*=f;
  if(p.t=='u'){b.vx+=tx*2200*dt;b.vy+=ty*2200*dt}                         // booster pad
  else if(Math.hypot(b.vx,b.vy)<14&&Math.abs(ty)<.1)b.vx=b.vy=0;
}

/* ---------- game flow ---------- */
const toW=(x,y)=>({x:(x-W/2)/sc+cam.x,y:(y-H/2)/sc+cam.y});
const dist=()=>Math.max(0,Math.floor((ball.x-SX)/10));
const say=t=>hintEl.textContent=t;
const spd=t=>.7+1.7*t*t*t;                         // meter gets faster toward ultra
function aimDir(){const w=toW(mx,my),dx=w.x-ball.x,dy=w.y-ball.y,l=Math.hypot(dx,dy)||1;return{x:dx/l,y:dy/l}}
function toast(t,c){toastEl.textContent=t;toastEl.className='';void toastEl.offsetWidth;toastEl.className='show c-'+c}
function reset(){ball={x:SX,y:480-BR,vx:0,vy:0,on:'g',rest:'g',still:0};safe={x:ball.x,y:ball.y}}
function start(){newWorld();reset();strokes=0;stage=1;cam.x=SX+200;cam.y=440;S='idle';$('menu').hidden=true;$('hud').hidden=false;say('click the ball')}
function toMenu(){S='menu';$('menu').hidden=false;$('hud').hidden=true;$('power').hidden=true;say('');$('mbest').textContent=best}
function cancel(){if(S=='aim'||S=='power'){S='idle';$('power').hidden=true;say('click the ball')}}
function shoot(){
  const t=TIERS[tier],m=ball.rest=='s'?.8:1;
  ball.vx=lock.x*t.v*m;ball.vy=lock.y*t.v*m;ball.still=0;strokes++;S='fly';
  $('power').hidden=true;say('');toast(t.n,t.n);
}
function settle(){
  const b=ball;b.vx=b.vy=0;b.rest=b.on;safe={x:b.x,y:b.y};S='idle';
  const d=dist();if(d>best){best=d;try{localStorage.setItem('sgg-best',best)}catch(e){}}
  say(b.on=='s'?'in sand: shots are 20% weaker. Click the ball':'click the ball');
}
function fall(){strokes++;toast('out of bounds +1','weak');ball.x=safe.x;ball.y=safe.y;ball.vx=ball.vy=0;ball.rest=ball.on=null;S='idle';say('click the ball')}
const tierAt=t=>{let c=0;for(let i=0;i<5;i++){c+=TIERS[i].w;if(t*100<=c)return i}return 4};

cv.addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY});
cv.addEventListener('pointerdown',e=>{
  mx=e.clientX;my=e.clientY;
  if(e.button==2)return cancel();
  if(S=='idle'){const w=toW(mx,my);if(Math.hypot(w.x-ball.x,w.y-ball.y)*sc<40){S='aim';say('aim with the mouse, click to lock. Right-click cancels')}}
  else if(S=='aim'){lock=aimDir();S='power';pw.t=0;pw.d=1;$('power').hidden=false;say('click to stop the meter, the arc shows this power')}
  else if(S=='power')shoot();
});
cv.addEventListener('contextmenu',e=>{e.preventDefault();cancel()});
addEventListener('keydown',e=>{
  if(e.code=='Space'&&S=='power'){e.preventDefault();shoot()}
  if(e.code=='Escape')cancel();
});
$('play').onclick=start;$('back').onclick=toMenu;

/* ---------- rendering ---------- */
function ridge(par,ci,base,amp,f){
  cx.fillStyle=rgb(ci);cx.beginPath();cx.moveTo(0,H);
  for(let x=0;x<=W+20;x+=20){const wx=x+cam.x*par;cx.lineTo(x,base-(cam.y-480)*par*.3-amp*(Math.sin(wx*f)*.6+Math.sin(wx*f*2.3+1.7)*.4))}
  cx.lineTo(W,H);cx.fill();
}
function terrain(x0,x1){
  const i0=Math.max(0,idx(x0)-1);let i1=i0;while(i1<P.length&&P[i1].x1<x1)i1++;
  if(i1<=i0)return;
  const bot=cam.y+H/2/sc+200;
  const path=(ox,oy)=>{cx.beginPath();cx.moveTo(P[i0].x1+ox,bot);
    for(let k=i0;k<i1;k++){const p=P[k];cx.lineTo(p.x1+ox,p.y1+oy);cx.lineTo(p.x2+ox,p.y2+oy)}
    cx.lineTo(P[i1-1].x2+ox,bot);cx.fill()};
  cx.fillStyle=rgb(5);path(16,-26);                                           // depth strip behind the ball
  cx.fillStyle=rgb(7);path(0,0);                                              // hill body
  cx.lineCap='butt';
  for(let k=i0;k<i1;k++){
    const p=P[k],{x1,x2,y1,y2}=p;
    if(p.t=='r'){cx.fillStyle='#c9783f';poly([[x1,y1],[x2,y2],[x2,y2+16],[x1,y1+16]])}
    cx.lineWidth=8;cx.strokeStyle=LIP[p.t]||rgb(6);ln(x1,y1+4,x2,y2+4);
    if(p.t=='u'){const m=(x1+x2)/2,y=ly(p,m);cx.strokeStyle='#fff';cx.lineWidth=3;cx.beginPath();cx.moveTo(m-7,y-14);cx.lineTo(m+3,y-8);cx.lineTo(m-7,y-2);cx.stroke()}
  }
}
function trace(v,d,col){                                                      // predicted flight path
  const m=ball.rest=='s'?.8:1,dt=1/90;let x=ball.x,y=ball.y,vx=d.x*v*m,vy=d.y*v*m,hit=null;
  cx.fillStyle=col;
  for(let i=0;i<300;i++){
    vy+=G*dt;x+=vx*dt;y+=vy*dt;
    const p=surf(x);
    if(i>2&&p&&y+BR>=ly(p,x)){hit=[x,ly(p,x)];break}
    if(i%4==0){cx.beginPath();circ(x,y,2.8);cx.fill()}
  }
  if(hit){cx.strokeStyle=col;cx.lineWidth=2.5;cx.beginPath();cx.ellipse(hit[0],hit[1],11,4,0,0,6.3);cx.stroke()}
}
function draw(T){
  cx.setTransform(DPR,0,0,DPR,0,0);
  const g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,rgb(0));g.addColorStop(1,rgb(1));cx.fillStyle=g;cx.fillRect(0,0,W,H);
  ridge(.1,2,H*.7,90,.0013);ridge(.22,3,H*.78,80,.002);ridge(.4,4,H*.88,70,.003);
  cx.fillStyle='rgba(255,255,255,.8)';cx.beginPath();
  for(let i=0;i<6;i++){const q=.06+i%3*.03,L=W+400,x=((i*430-cam.x*q+T*7)%L+L)%L-200,y=H*.08+(i*67%140)*H/700,r=18+i%3*8;
    circ(x,y,r);circ(x+r*1.1,y+4,r*.8);circ(x-r*1.1,y+6,r*.7)}
  cx.fill();
  cx.setTransform(DPR*sc,0,0,DPR*sc,DPR*(W/2-cam.x*sc),DPR*(H/2-cam.y*sc));
  const x0=cam.x-W/2/sc-80,x1=cam.x+W/2/sc+80;
  terrain(x0,x1);
  for(let n=stageAt(x0);END(n)<x1;n++){                                       // stage flags
    const fx=END(n),p=surf(fx);if(!p)continue;const fy=ly(p,fx);
    cx.strokeStyle='#24405a';cx.lineWidth=3;ln(fx,fy,fx,fy-90);cx.fillStyle='#ef6a5b';poly([[fx,fy-90],[fx+44,fy-76],[fx,fy-62]]);
  }
  if(S=='menu')return;
  const b=ball,s=surf(b.x);
  if(s){const sy=ly(s,b.x),h=sy-(b.y+BR);
    if(h>-2&&h<300){cx.fillStyle='rgba(30,50,70,'+.28*(1-h/300)+')';cx.beginPath();cx.ellipse(b.x,sy+1.5,BR*(1.4-h/500),BR*.38,0,0,6.3);cx.fill()}}
  if(S=='aim')trace(TIERS[1].v,aimDir(),'rgba(36,64,90,.4)');
  if(S=='power')trace(TIERS[tier].v,lock,tier==4?'hsl('+(T*220%360)+',90%,58%)':TIERS[tier].c);
  cx.fillStyle='#fff';cx.strokeStyle='rgba(36,64,90,.45)';cx.lineWidth=1.5;cx.beginPath();circ(b.x,b.y,BR);cx.fill();cx.stroke();
  if(S=='idle'){cx.strokeStyle='rgba(36,64,90,.5)';cx.lineWidth=2;cx.beginPath();circ(b.x,b.y,16+2*Math.sin(T*5));cx.stroke()}
}

/* ---------- main loop ---------- */
newWorld();reset();toMenu();
let last=performance.now();
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;const b=ball;
  const tg=THEMES[(stage-1)%THEMES.length],kk=Math.min(1,dt*1.5);
  for(let i=0;i<8;i++)for(let c=0;c<3;c++)cur[i][c]+=(tg[i][c]-cur[i][c])*kk;
  if(S=='menu'){cam.x+=70*dt;cam.y+=(470-cam.y)*Math.min(1,dt*2)}
  else{
    if(S=='fly'){
      b.on=null;for(let i=0;i<4;i++)sub(dt/4);
      if(b.y>1600)fall();
      else{b.still=b.on&&Math.hypot(b.vx,b.vy)<20?b.still+dt:0;if(b.still>.45)settle()}
    }
    if(S!='menu'&&b.x>=END(stage)){stage++;toast('stage '+stage,'gold')}
    if(S=='power'){
      pw.t+=pw.d*spd(pw.t)*dt;
      if(pw.t>=1){pw.t=1;pw.d=-1}else if(pw.t<=0){pw.t=0;pw.d=1}
      tier=tierAt(pw.t);curEl.style.left=pw.t*100+'%';tierEl.textContent=TIERS[tier].n;tierEl.className='c-'+TIERS[tier].n;
    }
    const k=Math.min(1,dt*3);cam.x+=(b.x+W/sc*.14-cam.x)*k;cam.y+=(b.y-50-cam.y)*k;
    const s0=stage==1?SX:END(stage-1),pc=cl((b.x-s0)/(END(stage)-s0),0,1),key=dist()+'|'+best+'|'+strokes+'|'+stage+'|'+Math.round(pc*300);
    if(key!=hudKey){hudKey=key;$('m').textContent=dist();$('best').textContent=best;$('st').textContent=strokes;$('stg').textContent=stage;$('pf').style.width=pc*100+'%'}
  }
  while(gx<Math.max(cam.x,b.x)+W/sc+1200)feature();
  draw(now/1000);requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();
