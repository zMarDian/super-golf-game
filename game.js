(()=>{
'use strict';
const $=id=>document.getElementById(id),cv=$('c'),cx=cv.getContext('2d');
const TIERS=[{n:'weak',w:38,v:470,c:'#8498a6'},{n:'normal',w:28,v:720,c:'#3b9ede'},{n:'gold',w:18,v:970,c:'#dba000'},{n:'mythic',w:11,v:1230,c:'#8f3fe0'},{n:'ultra',w:5,v:1500}];
const G=1500,BR=8,SX=120,FR={g:.9855,s:.9,b:.99,r:.992,u:1,w:.99,i:.9993,v:.9,c:.99};
const LIP={s:'#e6cd8a',r:'#e9a46b',u:'#ffb23d',w:'#e3b27c',i:'#bfe6f7',v:'#8fd0ee',c:'#c48a52'};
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
const INK=[36,64,90],css=c=>'rgb('+c.map(Math.round)+')';
const TC=['#b9c4cc','#7fc4f0','#f5c542','#a45be6'].map(hx),UC=['#ff5f6d','#ffc371','#fff56d','#6dff9b','#6dc8ff','#b58bff'].map(hx);
const STOPS=[];                                   // [position 0..1, colour, power] shared by the bar, the arc and the shot
(()=>{let s=0;const B=.03;TIERS.forEach((t,i)=>{const e=s+t.w/100;
  if(i<4)STOPS.push([i?s+B:0,TC[i],t.v],[e-B,TC[i],t.v]);
  else UC.forEach((c,k)=>STOPS.push([s+.01+(1-s-.01)*k/5,c,t.v]));
  s=e})})();
bar.style.background='linear-gradient(90deg,'+STOPS.map(p=>css(p[1])+' '+p[0]*100+'%').join(',')+')';
function curve(t){let i=0;while(i<STOPS.length-2&&t>STOPS[i+1][0])i++;
  const a=STOPS[i],b=STOPS[i+1],u=cl((t-a[0])/((b[0]-a[0])||1),0,1);
  return{v:a[2]+(b[2]-a[2])*u,c:a[1].map((x,k)=>x+(b[1][k]-x)*u)}}
bar.appendChild(curEl);

let W,H,DPR,sc=1,S='menu',P,gx,gy,R,mx=0,my=0,tier=0,lock={x:1,y:-1},pb=0,strokes=0,stage=1,ball,safe,hudKey='';
const cam={x:400,y:470},pw={t:0,d:1,m:1},tl={x:0,y:0},keys={};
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
function blk(w,h){seg(gx,gx+w,gy-h,gy-h,'w',900);const p=P[P.length-1];p.ba=gy;p.wl=p.wr=1;gx+=w}   // wooden block
function deck(L,gap){                                                       // wooden bridge over a chasm, maybe broken
  const n0=P.length;
  if(gap){const a=Math.round((L-gap)/2);run(a,0,'b',1);gx+=gap;run(L-a-gap,0,'b',1)}else run(L,0,'b',1);
  P[n0].cs=1;P[P.length-1].ce=1;
}
function feature(){
  const n=stageAt(gx),e=END(n),s=Math.min(n,5);
  if(gx<e&&gx+1300>=e){run(e+250-gx,0,'g',1);return}                         // flat plaza around the flag
  const tbl=[['pit',.1+.03*s],['ramp',.2],['boost',.1],['deck',.14],['wall',n>1?.12+.02*s:0],['stairs',n>2?.1:0],['jump',n>3?.12:0],['ice',.08],['pond',n>1?.09+.01*s:0],['tower',n>1?.1:0],['cannon',n>2?.08:0],['bowl',n>1?.07:0],['hill',.4]];
  let r=R()*tbl.reduce((a,b)=>a+b[1],0),k=0;while(r>tbl[k][1]&&k<tbl.length-1){r-=tbl[k][1];k++}
  switch(tbl[k][0]){
    case'pit':{const h=rn(90,110),d=rn(14,18);run(60,0,'g',1);run(h,d,'s');run(h,-d,'s');run(60,0,'g',1);break}
    case'ramp':{run(rn(40,100),0,'g',1);if(R()<.5)run(120,0,'u',1);run(80,0,'g',1);
      run(rn(100,130),-rn(35,60),'r',1);P[P.length-1].wr=1;gy=Math.min(gy+rn(60,140),690);run(rn(260,460),rn(0,50),'g');break}
    case'boost':run(60,0,'g',1);run(120,0,'u',1);run(60,0,'g',1);break;
    case'deck':run(60,0,'g',1);deck(rn(200,320),n>1&&R()<.55?rn(60,70+14*s):0);run(60,0,'g',1);break;     // broken from stage 2
    case'wall':run(80,0,'g',1);blk(rn(22,30),Math.min(60+rn(0,30)+10*s,140));run(80,0,'g',1);break;      // fence from stage 2
    case'stairs':{run(80,0,'g',1);const c=Math.min(2+n,5),h=rn(26,34);for(let i=1;i<=c;i++)blk(70,i*h);run(100,0,'g',1);break}  // stage 3
    case'jump':{run(rn(40,100),0,'g',1);run(120,0,'u',1);run(60,0,'g',1);run(rn(100,130),-rn(35,60),'r',1);P[P.length-1].wr=1;   // chasm jump, stage 4
      gx+=rn(220,340);gy=Math.min(gy+rn(0,60),690);const n0=P.length;run(rn(260,420),rn(0,40),'g');P[n0].wl=1;break}
    case'ice':run(60,0,'g',1);run(rn(220,320),0,'i',1);run(60,0,'g',1);break;                         // slippery stretch
    case'pond':{const h=rn(100,130),d=rn(34,46),y0=gy;run(50,0,'g',1);const m0=P.length;             // water costs a stroke, stage 2
      run(h,d,'v');run(h,-d,'v');for(let i=m0;i<P.length;i++)P[i].wy=y0;run(50,0,'g',1);break}
    case'tower':{run(60,0,'g',1);run(120,0,'u',1);run(40,0,'g',1);const h=rn(70,90+12*s),b0=gy;    // wooden launch tower
      run(rn(240,320),-h,'r',1);seg(gx,gx+rn(120,200),gy,gy,'w',900);const q=P[P.length-1];q.ba=b0;q.wr=1;
      gx=q.x2;gy=b0;run(rn(260,400),rn(0,40),'g');break}
    case'cannon':run(80,0,'g',1);run(50,0,'c',1);run(160,0,'g',1);break;                            // fires you ahead, stage 3
    case'bowl':{const d=rn(90,130);run(rn(180,240),d,'g');run(rn(180,240),-d,'g');break}             // steep valley
    default:{const A=90+15*Math.min(n,6);let d=rn(-A,A);if(gy+d<300||gy+d>660)d=-d;run(rn(280,560),d,'g')}
  }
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
  b.y=sy-BR;b.on=p.t;if(p.t=='v')b.drown=1;
  const vn=b.vx*nx+b.vy*ny;
  if(vn<0){
    const tvx=b.vx-vn*nx,tvy=b.vy-vn*ny;
    if(-vn>150){const e=p.t=='s'?.08:.45,k=p.t=='s'?.5:1;b.vx=(tvx-vn*e*nx)*k;b.vy=(tvy-vn*e*ny)*k}
    else{b.vx=tvx;b.vy=tvy}
  }
  const f=Math.pow(FR[p.t],dt*60);b.vx*=f;b.vy*=f;
  if(p.t=='u'){b.vx+=tx*2200*dt;b.vy+=ty*2200*dt}                         // booster pad
  else if(p.t=='c'){b.vx=720;b.vy=-950}                                    // wooden cannon
  else if(Math.hypot(b.vx,b.vy)<14&&Math.abs(ty)<.1)b.vx=b.vy=0;
}

/* ---------- game flow ---------- */
const toW=(x,y)=>({x:(x-W/2)/sc+cam.x,y:(y-H/2)/sc+cam.y});
const dist=()=>Math.max(0,Math.floor((ball.x-SX)/10));
const say=t=>hintEl.textContent=t;
const spd=t=>(.9+1.8*t*t*t)*pw.m*Math.min(1.5,1+.05*(stage-1));                         // meter gets faster toward ultra
function aimDir(){const w=toW(mx,my),dx=w.x-ball.x,dy=w.y-ball.y,l=Math.hypot(dx,dy)||1;return{x:dx/l,y:dy/l}}
function toast(t,c){toastEl.textContent=t;toastEl.className='';void toastEl.offsetWidth;toastEl.className='show c-'+c}
function reset(){ball={x:SX,y:480-BR,vx:0,vy:0,on:'g',rest:'g',still:0};safe={x:ball.x,y:ball.y}}
function start(){newWorld();reset();strokes=0;stage=1;cam.x=SX+200;cam.y=440;S='idle';$('menu').hidden=true;$('hud').hidden=false;say('click the ball')}
function toMenu(){S='menu';$('menu').hidden=false;$('hud').hidden=true;$('power').hidden=true;say('');$('mbest').textContent=best}
function cancel(){if(S=='aim'||S=='power'){S='idle';$('power').hidden=true;say('click the ball')}}
function shoot(){
  const t=TIERS[tierAt(pw.t)],v=curve(pw.t).v,m=ball.rest=='s'?.8:1;
  ball.vx=lock.x*v*m;ball.vy=lock.y*v*m;ball.still=0;strokes++;S='fly';
  $('power').hidden=true;say('hold w a s d to steer the ball slowly');tl.x=tl.y=0;toast(t.n,t.n);
}
function settle(){
  const b=ball;b.vx=b.vy=0;b.rest=b.on;safe={x:b.x,y:b.y};S='idle';
  const d=dist();if(d>best){best=d;try{localStorage.setItem('sgg-best',best)}catch(e){}}
  say(b.on=='s'?'in sand: shots are 20% weaker. Click the ball':'click the ball');
}
function fall(m){strokes++;toast((m||'out of bounds')+' +1','weak');ball.x=safe.x;ball.y=safe.y;ball.vx=ball.vy=0;ball.rest=ball.on=null;S='idle';say('click the ball')}
const tierAt=t=>{let c=0;for(let i=0;i<5;i++){c+=TIERS[i].w;if(t*100<=c)return i}return 4};

const KEYMAP={KeyW:'w',ArrowUp:'w',KeyA:'a',ArrowLeft:'a',KeyS:'s',ArrowDown:'s',KeyD:'d',ArrowRight:'d'};
const AIMHINT='aim with the mouse, click or space to lock. Esc cancels';
function lockAim(){lock=aimDir();S='power';pw.t=0;pw.d=1;pw.m=1;pb=0;$('power').hidden=false;say('click or space to stop the meter, the arc shows this power')}
cv.addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY});
cv.addEventListener('pointerdown',e=>{
  mx=e.clientX;my=e.clientY;
  if(e.button==2)return cancel();
  if(S=='idle'){const w=toW(mx,my);if(Math.hypot(w.x-ball.x,w.y-ball.y)*sc<40){S='aim';say(AIMHINT)}}
  else if(S=='aim')lockAim();
  else if(S=='power')shoot();
});
cv.addEventListener('contextmenu',e=>{e.preventDefault();cancel()});
addEventListener('keydown',e=>{
  const k=KEYMAP[e.code];
  if(k){keys[k]=1;if(S!='menu')e.preventDefault();return}
  if(e.code=='Space'||e.code=='Enter'){
    if(S=='aim'){e.preventDefault();lockAim()}else if(S=='power'){e.preventDefault();shoot()}
  }
  if(e.code=='Escape')cancel();
});
addEventListener('keyup',e=>{delete keys[KEYMAP[e.code]]});
addEventListener('blur',()=>{for(const k in keys)delete keys[k]});
$('play').onclick=start;$('back').onclick=toMenu;

/* ---------- rendering ---------- */
function ridge(par,ci,base,amp,f){
  cx.fillStyle=rgb(ci);cx.beginPath();cx.moveTo(0,H);
  for(let x=0;x<=W+20;x+=20){const wx=x+cam.x*par;cx.lineTo(x,base-(cam.y-480)*par*.3-amp*(Math.sin(wx*f)*.6+Math.sin(wx*f*2.3+1.7)*.4))}
  cx.lineTo(W,H);cx.fill();
}
function bridge(p){
  const{x1,x2,y1,y2}=p;
  cx.strokeStyle='#b9834f';cx.lineWidth=9;ln(x1,y1+4.5,x2,y2+4.5);
  cx.strokeStyle='#8a5d34';cx.lineWidth=3;ln(x1,y1+10,x2,y2+10);
  cx.lineWidth=1.5;for(let x=x1+4;x<x2;x+=12){const y=ly(p,x);ln(x,y,x,y+9)}
  cx.lineWidth=2;ln(x1,y1-28,x2,y2-28);
  if(p.cs||p.ce){const x=p.cs?x1:x2,y=p.cs?y1:y2;cx.lineWidth=5;ln(x,y,x,y-30)}
}
function terrain(x0,x1){
  const i0=Math.max(0,idx(x0)-1);let i1=i0;while(i1<P.length&&P[i1].x1<x1)i1++;
  if(i1<=i0)return;
  const bot=cam.y+H/2/sc+200;
  const path=(ox,oy)=>{cx.beginPath();cx.moveTo(P[i0].x1+ox,bot);
    for(let k=i0;k<i1;k++){const p=P[k];
      if(p.t=='b'){                                                           // chasm under a bridge
        if(p.cs){cx.lineTo(p.x1+ox,p.y1+oy);cx.lineTo(p.x1+ox,bot)}
        if(p.ce){cx.moveTo(p.x2+ox,bot);cx.lineTo(p.x2+ox,p.y2+oy)}
      }else{
        if(k>i0&&p.x1-P[k-1].x2>1){cx.lineTo(P[k-1].x2+ox,bot);cx.moveTo(p.x1+ox,bot)}   // open gap
        cx.lineTo(p.x1+ox,p.y1+oy);cx.lineTo(p.x2+ox,p.y2+oy);
      }}
    cx.lineTo(P[i1-1].x2+ox,bot);cx.fill()};
  cx.fillStyle=rgb(5);path(16,-26);                                           // depth strip behind the ball
  cx.fillStyle=rgb(7);path(0,0);                                              // hill body
  cx.lineCap='butt';
  for(let k=i0;k<i1;k++){
    const p=P[k],{x1,x2,y1,y2}=p;
    if(p.t=='b'){bridge(p);continue}
    if(p.t=='w'){const h=p.ba-y1+6;cx.fillStyle='#c48a52';cx.fillRect(x1,y1,x2-x1,h);cx.strokeStyle='#8a5d34';cx.lineWidth=2;
      for(let y=y1+16;y<y1+h;y+=16)ln(x1,y,x2,y);cx.strokeRect(x1,y1,x2-x1,h)}
    if(p.t=='r'){cx.fillStyle='#c9783f';poly([[x1,y1],[x2,y2],[x2,y2+16],[x1,y1+16]])}
    if(p.t=='v'){cx.fillStyle='rgba(74,168,221,.6)';poly([[x1,y1],[x2,y2],[x2,p.wy],[x1,p.wy]])}
    if(p.t=='c'){const m=(x1+x2)/2;cx.save();cx.translate(m,y1-6);cx.rotate(-.92);cx.fillStyle='#8a5d34';cx.fillRect(-6,-9,48,18);cx.restore();
      cx.fillStyle='#c48a52';cx.beginPath();circ(m,y1-4,15);cx.fill()}
    cx.lineWidth=8;cx.strokeStyle=LIP[p.t]||rgb(6);ln(x1,y1+4,x2,y2+4);
    if(p.t=='u'){const m=(x1+x2)/2,y=ly(p,m);cx.strokeStyle='#fff';cx.lineWidth=3;cx.beginPath();cx.moveTo(m-7,y-14);cx.lineTo(m+3,y-8);cx.lineTo(m-7,y-2);cx.stroke()}
  }
}
const hsh=x=>{const v=Math.sin(x*12.9898)*43758.5453;return v-Math.floor(v)};
function windmill(X,y,T){
  cx.fillStyle='#c48a52';poly([[X-14,y],[X+14,y],[X+8,y-70],[X-8,y-70]]);
  cx.fillStyle='#8a5d34';poly([[X-10,y-70],[X+10,y-70],[X,y-84]]);
  cx.strokeStyle='#8a5d34';cx.lineWidth=4;cx.lineCap='round';
  for(let i=0;i<4;i++){const a=T*.8+i*1.5708;ln(X,y-66,X+Math.cos(a)*40,y-66+Math.sin(a)*40)}
  cx.lineCap='butt';
}
function decor(x0,x1,T){                                                     // scenery on the depth strip, changes with the stage theme
  for(let x=Math.floor(x0/140)*140;x<x1;x+=140){
    const h=hsh(x),p=surf(x);if(h<.45||!p||p.t!='g')continue;
    const y=ly(p,x)-22,X=x+16+h*60-30,th=(stageAt(x)-1)%5;
    if(h>.93){windmill(X,y,T);continue}
    if(th==1){cx.fillStyle='#4f9a62';cx.fillRect(X-4,y-46,8,46);cx.fillRect(X-14,y-34,10,5);cx.fillRect(X-14,y-44,5,15);cx.fillRect(X+4,y-28,10,5);cx.fillRect(X+9,y-38,5,15)}
    else{cx.fillStyle='#8a5d34';cx.fillRect(X-3,y-14,6,14);cx.fillStyle=rgb(6);
      if(th==2||th==3)poly([[X-16,y-12],[X+16,y-12],[X,y-60]]);else{cx.beginPath();circ(X,y-30,18);cx.fill()}}
  }
}
function trace(v,d,col,al){                                                      // predicted flight path
  const m=ball.rest=='s'?.8:1,dt=1/90;let x=ball.x,y=ball.y,vx=d.x*v*m,vy=d.y*v*m,hit=null;
  cx.fillStyle=col;cx.globalAlpha=al;
  for(let i=0;i<300;i++){
    vy+=G*dt;x+=vx*dt;y+=vy*dt;
    const p=surf(x);
    if(i>2&&p&&y+BR>=ly(p,x)){hit=[x,ly(p,x)];break}
    if(i%4==0){cx.beginPath();circ(x,y,2.8);cx.fill()}
  }
  if(hit){cx.strokeStyle=col;cx.lineWidth=2.5;cx.beginPath();cx.ellipse(hit[0],hit[1],11,4,0,0,6.3);cx.stroke()}
  cx.globalAlpha=1;
}
function arrow(d,m){                                                          // tilt arrow, longer the more you tilt
  const L=22+58*m,x0=ball.x+d.x*(BR+8),y0=ball.y+d.y*(BR+8),x1=x0+d.x*L,y1=y0+d.y*L,an=Math.atan2(d.y,d.x);
  cx.strokeStyle='#24405a';cx.lineWidth=3.5;cx.lineCap='round';cx.beginPath();cx.moveTo(x0,y0);cx.lineTo(x1,y1);
  for(const q of[-1,1]){cx.moveTo(x1,y1);cx.lineTo(x1-Math.cos(an+q*.5)*13,y1-Math.sin(an+q*.5)*13)}
  cx.stroke();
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
  terrain(x0,x1);decor(x0,x1,T);
  for(let n=stageAt(x0);END(n)<x1;n++){                                       // stage flags
    const fx=END(n),p=surf(fx);if(!p)continue;const fy=ly(p,fx);
    cx.strokeStyle='#24405a';cx.lineWidth=3;ln(fx,fy,fx,fy-90);cx.fillStyle='#ef6a5b';poly([[fx,fy-90],[fx+44,fy-76],[fx,fy-62]]);
  }
  if(S=='menu')return;
  const b=ball,s=surf(b.x);
  if(s){const sy=ly(s,b.x),h=sy-(b.y+BR);
    if(h>-2&&h<300){cx.fillStyle='rgba(30,50,70,'+.28*(1-h/300)+')';cx.beginPath();cx.ellipse(b.x,sy+1.5,BR*(1.4-h/500),BR*.38,0,0,6.3);cx.fill()}}
  if(S=='aim'||S=='power'){
    const d=S=='aim'?aimDir():lock;
    if(S=='aim')trace(720,d,css(INK),.45);
    else{const q=curve(pw.t),v=720+(q.v-720)*pb;trace(v,d,css(INK.map((x,i)=>x+(q.c[i]-x)*pb)),.45+.55*pb)}
  }
  cx.fillStyle='#fff';cx.strokeStyle='rgba(36,64,90,.45)';cx.lineWidth=1.5;cx.beginPath();circ(b.x,b.y,BR);cx.fill();cx.stroke();
  if(S=='idle'){cx.strokeStyle='rgba(36,64,90,.5)';cx.lineWidth=2;cx.beginPath();circ(b.x,b.y,16+2*Math.sin(T*5));cx.stroke()}
  if(S=='fly'){const l=Math.hypot(tl.x,tl.y);if(l>.05)arrow({x:tl.x/l,y:tl.y/l},Math.min(1,l))}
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
    $('speed').hidden=S!='fly';
    if(S=='fly'){
      const ux=(keys.d?1:0)-(keys.a?1:0),uy=(keys.s?1:0)-(keys.w?1:0);        // steering: tilt builds for 1s, eases off when released
      tl.x+=cl(ux-tl.x,-dt*(ux?1:2),dt*(ux?1:2));tl.y+=cl(uy-tl.y,-dt*(uy?1:2),dt*(uy?1:2));
      b.vx+=tl.x*45*dt;b.vy+=tl.y*110*dt;
      $('speed').textContent=Math.round(Math.hypot(b.vx,b.vy)*.08)+' km/h';
      b.on=null;for(let i=0;i<4;i++)sub(dt/4);
      if(b.drown){b.drown=0;fall('splash')}
      else if(b.y>1100)fall();
      else{b.still=b.on&&Math.hypot(b.vx,b.vy)<20?b.still+dt:0;if(b.still>.45)settle()}
    }
    if(S!='menu'&&b.x>=END(stage)){stage++;toast('stage '+stage,'gold')}
    if(S=='power'){
      pw.t+=pw.d*spd(pw.t)*dt;
      if(pw.t>=1){pw.t=1;pw.d=-1;pw.m=.9+Math.random()*.3}else if(pw.t<=0){pw.t=0;pw.d=1;pw.m=.9+Math.random()*.3}
      tier=tierAt(pw.t);pb=Math.min(1,pb+dt*5);curEl.style.left=pw.t*100+'%';tierEl.textContent=TIERS[tier].n;tierEl.style.color=css(curve(pw.t).c);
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
