(()=>{
'use strict';
const $=id=>document.getElementById(id),cv=$('c'),cx=cv.getContext('2d');
const TIERS=[{n:'weak',w:34,v:470},{n:'normal',w:26,v:720},{n:'gold',w:20,v:970},{n:'mythic',w:13,v:1230},{n:'rainbow',w:7,v:1500}];
const G=1500,BR=8,SX=120,SPD=.95,FR={g:.9855,s:.9,b:.99,r:.992};
const COL={g:['#b6e6b0','#c9a27a','#69bd7b'],s:['#f6e7b4','#dcc08a','#e2c985'],r:['#f2b98c','#d98b57','#ee9f6a']};
const cl=(v,a,b)=>Math.min(b,Math.max(a,v)),circ=(x,y,r)=>{cx.moveTo(x+r,y);cx.arc(x,y,r,0,6.3)};
const ln=(a,b,c,d)=>{cx.beginPath();cx.moveTo(a,b);cx.lineTo(c,d);cx.stroke()};
const poly=a=>{cx.beginPath();a.forEach((p,i)=>i?cx.lineTo(p[0],p[1]):cx.moveTo(p[0],p[1]));cx.fill()};
const bar=$('bar'),cur=document.createElement('u'),tierEl=$('tier'),toastEl=$('toast'),hintEl=$('hint');
TIERS.forEach(t=>{const i=document.createElement('i');i.className=t.n;i.style.flex=t.w;bar.appendChild(i)});
bar.appendChild(cur);

let W,H,DPR,sc=1,S='menu',P,I,gx,gy,joined,R,mx=0,my=0,t0=0,tier=0,lock={x:1,y:-1},strokes=0,ball,safe,hudKey='';
const cam={x:400,y:470};
let best=0;try{best=+localStorage.getItem('sgg-best')||0}catch(e){}

function resize(){DPR=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*DPR;cv.height=H*DPR;sc=cl(Math.min(W/1100,H/640),.5,1.4)}
addEventListener('resize',resize);resize();

/* ---------- procedural valley ---------- */
const rn=(a,b)=>a+R()*(b-a);
function seg(x1,x2,y1,y2,t,th){P.push({x1,x2,y1,y2,t,th,wl:0,wr:0,bot:Math.max(y1,y2)+th})}
function newWorld(){
  P=[];I=[];gx=0;gy=480;joined=false;
  R=(a=>()=>{let t=a+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296})(Math.random()*4294967296>>>0);
  chunk();
}
function chunk(){
  const first=!P.length,d=gx/10,x=gx,y=gy,a=P.length;
  const w=first?560:Math.round(rn(Math.max(230,440-d*.15),Math.max(320,560-d*.15)));
  if(!first&&w>=320&&R()<.4+Math.min(.3,d/1500)){            // sand pit
    const pw=Math.round(rn(80,120)),px=x+Math.round(rn(80,w-pw-80));
    seg(x,px,y,y,'g',44);seg(px,px+30,y,y+12,'s',32);seg(px+30,px+pw-30,y+12,y+12,'s',32);
    seg(px+pw-30,px+pw,y+12,y,'s',32);seg(px+pw,x+w,y,y,'g',44);
  }else seg(x,x+w,y,y,'g',44);
  I.push({x1:x,x2:x+w,y,k:R()});
  if(!joined)P[a].wl=1;
  const lastP=P[P.length-1];gx=x+w;
  const r=R();
  if(r<.38){                                                  // wooden bridge
    const L=rn(150,250),ny=cl(y+rn(-30,30),270,620);
    seg(gx,gx+L,y,ny,'b',9);gx+=L;gy=ny;joined=true;
  }else{
    joined=false;
    if(r<.7){const L=rn(90,130),up=rn(32,60);seg(gx,gx+L,y,y-up,'r',44);P[P.length-1].wr=1;gx+=L}  // launch ramp
    else lastP.wr=1;
    gx+=rn(150+Math.min(60,d*.1),260+Math.min(260,d*.25));    // gap grows with distance
    gy=cl(y+rn(-130,50),270,620);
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
  for(let k=Math.max(0,i-2);k<=Math.min(P.length-1,i+2);k++){          // island cliffs
    const p=P[k];
    if(b.y>ly(p,b.x)+BR*.5&&b.y<p.bot+BR){
      if(p.wl&&b.x>p.x1-BR&&b.x<p.x1+14){b.x=p.x1-BR;if(b.vx>0)b.vx*=-.4}
      else if(p.wr&&b.x<p.x2+BR&&b.x>p.x2-14){b.x=p.x2+BR;if(b.vx<0)b.vx*=-.4}
    }
  }
  const p=surf(b.x);if(!p)return;
  const sy=ly(p,b.x),pen=b.y+BR-sy;
  if(pen<=0||pen>=(p.t=='b'?20:11))return;
  const L=Math.hypot(p.x2-p.x1,p.y2-p.y1),tx=(p.x2-p.x1)/L,ty=(p.y2-p.y1)/L,nx=ty,ny=-tx;
  b.y=sy-BR;b.on=p.t;
  const vn=b.vx*nx+b.vy*ny;
  if(vn<0){
    const tvx=b.vx-vn*nx,tvy=b.vy-vn*ny;
    if(-vn>150){const e=p.t=='s'?.08:.45,k=p.t=='s'?.5:1;b.vx=(tvx-vn*e*nx)*k;b.vy=(tvy-vn*e*ny)*k}
    else{b.vx=tvx;b.vy=tvy}
  }
  const f=Math.pow(FR[p.t],dt*60);b.vx*=f;b.vy*=f;
  if(Math.hypot(b.vx,b.vy)<14&&Math.abs(ty)<.1)b.vx=b.vy=0;
}

/* ---------- game flow ---------- */
const toW=(x,y)=>({x:(x-W/2)/sc+cam.x,y:(y-H/2)/sc+cam.y});
const dist=()=>Math.max(0,Math.floor((ball.x-SX)/10));
const say=t=>hintEl.textContent=t;
function aimDir(){const w=toW(mx,my),dx=w.x-ball.x,dy=w.y-ball.y,l=Math.hypot(dx,dy)||1;return{x:dx/l,y:dy/l}}
function toast(t,c){toastEl.textContent=t;toastEl.className='';void toastEl.offsetWidth;toastEl.className='show c-'+c}
function reset(){ball={x:SX,y:480-BR,vx:0,vy:0,on:'g',rest:'g',still:0};safe={x:ball.x,y:ball.y}}
function start(){newWorld();reset();strokes=0;cam.x=SX+200;cam.y=440;S='idle';$('menu').hidden=true;$('hud').hidden=false;say('click the ball')}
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
  else if(S=='aim'){lock=aimDir();S='power';t0=performance.now();$('power').hidden=false;say('click to stop the meter')}
  else if(S=='power')shoot();
});
cv.addEventListener('contextmenu',e=>{e.preventDefault();cancel()});
addEventListener('keydown',e=>{
  if(e.code=='Space'&&S=='power'){e.preventDefault();shoot()}
  if(e.code=='Escape')cancel();
});
$('play').onclick=start;$('back').onclick=toMenu;

/* ---------- rendering ---------- */
function ridge(par,col,base,amp,f){
  cx.fillStyle=col;cx.beginPath();cx.moveTo(0,H);
  for(let x=0;x<=W+20;x+=20){const wx=x+cam.x*par;cx.lineTo(x,base-(cam.y-480)*par*.3-amp*(Math.sin(wx*f)*.6+Math.sin(wx*f*2.3+1.7)*.4))}
  cx.lineTo(W,H);cx.fill();
}
function piece(p){
  const{x1,x2,y1,y2}=p;
  if(p.t=='b'){
    cx.lineCap='butt';cx.strokeStyle='#b9834f';cx.lineWidth=9;ln(x1,y1+4.5,x2,y2+4.5);
    cx.strokeStyle='#8a5d34';cx.lineWidth=1.5;for(let x=x1+7;x<x2;x+=14){const y=ly(p,x);ln(x,y,x,y+9)}
    cx.lineWidth=5;ln(x1,y1,x1,y1-30);ln(x2,y2,x2,y2-30);
    cx.lineWidth=2;cx.beginPath();cx.moveTo(x1,y1-28);cx.quadraticCurveTo((x1+x2)/2,(y1+y2)/2,x2,y2-28);cx.stroke();return;
  }
  const c=COL[p.t],D=26,o=16;
  cx.fillStyle=c[0];poly([[x1,y1],[x2,y2],[x2+o,y2-D],[x1+o,y1-D]]);          // depth strip behind the ball
  cx.fillStyle=c[1];poly([[x1,y1],[x2,y2],[x2,y2+p.th],[x1,y1+p.th]]);        // front face
  cx.fillStyle=c[2];poly([[x1,y1],[x2,y2],[x2,y2+7],[x1,y1+7]]);              // lip
}
function draw(T){
  cx.setTransform(DPR,0,0,DPR,0,0);cx.clearRect(0,0,W,H);
  ridge(.1,'#e3eff8',H*.7,90,.0013);ridge(.22,'#d2e5f3',H*.78,80,.002);ridge(.4,'#c0dbee',H*.88,70,.003);
  cx.fillStyle='rgba(255,255,255,.8)';cx.beginPath();
  for(let i=0;i<6;i++){const q=.06+i%3*.03,L=W+400,x=((i*430-cam.x*q+T*7)%L+L)%L-200,y=H*.08+(i*67%140)*H/700,r=18+i%3*8;
    circ(x,y,r);circ(x+r*1.1,y+4,r*.8);circ(x-r*1.1,y+6,r*.7)}
  cx.fill();
  cx.setTransform(DPR*sc,0,0,DPR*sc,DPR*(W/2-cam.x*sc),DPR*(H/2-cam.y*sc));
  const x0=cam.x-W/2/sc-80,x1=cam.x+W/2/sc+80;
  for(const o of I){                                                          // floating rock undersides
    if(o.x2<x0||o.x1>x1)continue;
    const b=o.y+42,w=o.x2-o.x1,m=o.x1+w*(.35+.3*o.k),tip=b+w*.3+30+30*o.k;
    cx.fillStyle='#a8845f';poly([[o.x1+4,b],[o.x2-4,b],[m,tip]]);
    cx.fillStyle='#8f6e4e';poly([[m,b],[o.x2-4,b],[m,tip]]);
  }
  for(let k=Math.max(0,idx(x0)-1);k<P.length&&P[k].x1<x1;k++)piece(P[k]);
  if(S=='menu')return;
  const b=ball,s=surf(b.x);
  if(s){const sy=ly(s,b.x),h=sy-(b.y+BR);
    if(h>-2&&h<300){cx.fillStyle='rgba(30,50,70,'+.28*(1-h/300)+')';cx.beginPath();cx.ellipse(b.x,sy+1.5,BR*(1.4-h/500),BR*.38,0,0,6.3);cx.fill()}}
  cx.fillStyle='#fff';cx.strokeStyle='rgba(36,64,90,.45)';cx.lineWidth=1.5;cx.beginPath();circ(b.x,b.y,BR);cx.fill();cx.stroke();
  if(S=='idle'){cx.strokeStyle='rgba(36,64,90,.5)';cx.lineWidth=2;cx.beginPath();circ(b.x,b.y,16+2*Math.sin(T*5));cx.stroke()}
  if(S=='aim'||S=='power'){
    const d=S=='aim'?aimDir():lock;
    cx.strokeStyle='rgba(36,64,90,.6)';cx.lineWidth=3;cx.lineCap='round';cx.setLineDash([1,11]);
    ln(b.x,b.y,b.x+d.x*130,b.y+d.y*130);cx.setLineDash([]);
  }
}

/* ---------- main loop ---------- */
newWorld();reset();toMenu();
let last=performance.now();
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;const b=ball;
  if(S=='menu'){cam.x+=70*dt;cam.y+=(470-cam.y)*Math.min(1,dt*2)}
  else{
    if(S=='fly'){
      b.on=null;for(let i=0;i<4;i++)sub(dt/4);
      if(b.y>900)fall();
      else{b.still=b.on&&Math.hypot(b.vx,b.vy)<20?b.still+dt:0;if(b.still>.45)settle()}
    }
    if(S=='power'){
      const u=(now-t0)/1000*SPD,t=1-Math.abs(u%2-1);tier=tierAt(t);
      cur.style.left=t*100+'%';tierEl.textContent=TIERS[tier].n;tierEl.className='c-'+TIERS[tier].n;
    }
    const k=Math.min(1,dt*3);cam.x+=(b.x+W/sc*.14-cam.x)*k;cam.y+=(b.y-50-cam.y)*k;
    const key=dist()+'|'+best+'|'+strokes;
    if(key!=hudKey){hudKey=key;$('m').textContent=dist();$('best').textContent=best;$('st').textContent=strokes}
  }
  while(gx<Math.max(cam.x,b.x)+W/sc+1200)chunk();
  draw(now/1000);requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();
