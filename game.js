(()=>{
'use strict';
const $=id=>document.getElementById(id),cv=$('c'),cx=cv.getContext('2d');
const TIERS=[{n:'weak',w:38,v:470,c:'#8498a6'},{n:'normal',w:28,v:720,c:'#3b9ede'},{n:'gold',w:18,v:970,c:'#dba000'},{n:'mythic',w:11,v:1230,c:'#8f3fe0'},{n:'ultra',w:5,v:1500}];
const G=1500,BR=8,SX=120,FR={g:.9855,s:.9,b:.99,r:.992,u:1,w:.99,i:.9993,v:.9,c:.99,j:.99};
const LIP={s:'#e6cd8a',r:'#e9a46b',u:'#ffb23d',w:'#e3b27c',i:'#bfe6f7',v:'#8fd0ee',c:'#c48a52',j:'#ff7aa8'};
const hx=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16));
/* sky top, sky bottom, 3 ridges, grass back, grass lip, earth */
const THEMES=[
['#a9c4f5','#ffe6df','#e8dcf2','#d8c9ee','#c6b6e6','#bfe8c8','#5fb98a','#b99a8a'],
['#f7c59f','#fff0d6','#f6d3bd','#efc0a8','#e5ac96','#f3dc9c','#dba94f','#c98f66'],
['#b5d3f7','#eef6ff','#dbe8f8','#c9dbf2','#b6cdec','#dff0fb','#a9d6ef','#93aac2'],
['#c3a6e8','#ffd9e6','#ecd0e8','#dcbbe0','#caa6d6','#d6b7e6','#9a73c4','#8f6f95'],
['#9fe0d8','#fbf3dc','#d1efe6','#bde5da','#a6d8cb','#b6ebcf','#45b88c','#a98f78']].map(t=>t.map(hx));
const ZEN=[
['#c9b8f0','#f3eafc','#e2d6f5','#d3c2ee','#c2aee6','#c7b3ec','#8e6fd0','#9a82b8'],
['#b9a9ee','#efe4fb','#dccff3','#cbbbea','#b9a6e2','#bba7ea','#7d5ec4','#8d77ad'],
['#d3c0ee','#fbeefa','#ecdcf4','#dfcaee','#d0b7e6','#d4bdea','#a47bcf','#a58bb0'],
['#a99be6','#e8def9','#d6cbf1','#c6b8ea','#b5a4e1','#b3a4e8','#6f55bd','#82719f'],
['#c2b3f0','#f6e9f7','#e5d8f4','#d6c6ee','#c5b1e6','#c3b0ea','#8668cc','#97809f']].map(t=>t.map(hx));
const cur=THEMES[0].map(c=>c.slice()),rgb=i=>'rgb('+cur[i].map(Math.round)+')';
const END=n=>SX+3600*n+200*n*(n-1),stageAt=x=>{let n=1;while(x>=END(n))n++;return n};
const cl=(v,a,b)=>Math.min(b,Math.max(a,v)),circ=(x,y,r)=>{cx.moveTo(x+r,y);cx.arc(x,y,r,0,6.3)};
const ln=(a,b,c,d)=>{cx.beginPath();cx.moveTo(a,b);cx.lineTo(c,d);cx.stroke()};
const poly=a=>{cx.beginPath();a.forEach((p,i)=>i?cx.lineTo(p[0],p[1]):cx.moveTo(p[0],p[1]));cx.fill()};
const bar=$('bar'),curEl=document.createElement('u'),tierEl=$('tier'),toastEl=$('toast'),hintEl=$('hint');
const INK=[36,64,90],css=c=>'rgb('+c.map(Math.round)+')';
const TC=['#b9c4cc','#7fc4f0','#f5c542','#a45be6'].map(hx),UC=['#ff5f6d','#ffc371','#fff56d','#6dff9b','#6dc8ff','#b58bff'].map(hx);
const STOPS=[];                                   // [position 0..1, colour, power] shared by the bar, the arc and the shot
function build(){STOPS.length=0;let s=0;const B=.03;TIERS.forEach((t,i)=>{const e=s+t.w/100;
  if(i<4)STOPS.push([i?s+B:0,TC[i],t.v],[e-B,TC[i],t.v]);
  else UC.forEach((c,k)=>STOPS.push([s+.01+(1-s-.01)*k/5,c,t.v]));
  s=e});
bar.style.background='linear-gradient(90deg,'+STOPS.map(p=>css(p[1])+' '+p[0]*100+'%').join(',')+')';}
build();
function setW(w){w.forEach((x,i)=>TIERS[i].w=x);build()}
function curve(t){let i=0;while(i<STOPS.length-2&&t>STOPS[i+1][0])i++;
  const a=STOPS[i],b=STOPS[i+1],u=cl((t-a[0])/((b[0]-a[0])||1),0,1);
  return{v:a[2]+(b[2]-a[2])*u,c:a[1].map((x,k)=>x+(b[1][k]-x)*u)}}
bar.appendChild(curEl);

let W,H,DPR,sc=1,S='menu',P,gx,gy,R,mx=0,my=0,tier=0,lock={x:1,y:-1},pb=0,WL=0,fixedDir=null,tdrag=0,mode='classic',strokes=0,stage=1,ball,safe,hudKey='';
const cam={x:400,y:470},pw={t:0,d:1,m:1},tl={x:0,y:0},keys={};
let best=0;const gb=m=>{try{return +localStorage.getItem('sgg-best-'+m)||(m=='classic'?+localStorage.getItem('sgg-best'):0)||0}catch(e){return 0}};
const FX=[],MOTES=Array.from({length:40},()=>({x:Math.random(),y:Math.random(),z:Math.random(),s:Math.random()*9}));
let shake=0,flash=0,EN=0,PULSE=0,muted=false,AC=null;
try{muted=localStorage.getItem('sgg-mute')=='1'}catch(e){}
const mk=f=>{const a=new Audio(f);a.loop=true;a.volume=.5;a.preload='auto';return a};
const TR={menu:mk('clair-de-lune.mp3'),zen:mk('beyond-the-surface.mp3'),classic:mk('8bt.mp3')};let want='menu';
const sndBtn=$('snd'),padEl=$('pad');
function syncSnd(){sndBtn.textContent=muted?'sound off':'sound on'}
function music(w){
  if(w){if(w!=want&&w!='menu')TR[w].currentTime=0;want=w}
  for(const k in TR)if(k!=want)TR[k].pause();
  if(muted)TR[want].pause();else TR[want].play().catch(()=>{});
}
['pointerdown','keydown'].forEach(ev=>addEventListener(ev,()=>{if(!muted&&TR[want].paused)music()}));   // browsers need a first tap before any audio
sndBtn.onclick=()=>{muted=!muted;try{localStorage.setItem('sgg-mute',muted?1:0)}catch(e){}syncSnd();music()};syncSnd();
function energy(){                                                          // loudness of the current song right now, 0..1
  const T=TR[want],M=MUS[want];
  if(T.paused)return .25+.1*Math.sin(performance.now()/2000);
  const i=T.currentTime/M.dt,k=Math.floor(i),a=M.env[k%M.env.length],b=M.env[(k+1)%M.env.length];return a+(b-a)*(i-k);
}
function pulse(){                                                           // beat pulse when the song has a steady beat
  const T=TR[want],M=MUS[want],t=T.currentTime-M.off;
  if(T.paused||!M.bpm||t<0||EN<.35)return .5+.5*Math.sin(performance.now()/900);
  return Math.pow(1-((t*M.bpm/60)%1),2);
}
function ac(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC&&AC.state=='suspended')AC.resume();return AC}
function tone(f,d,type,v,f2,t0){
  const a=ac();if(!a||muted)return;const t=a.currentTime+(t0||0),o=a.createOscillator(),g=a.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(a.destination);o.start(t);o.stop(t+d);
}
function noise(d,v,fc){
  const a=ac();if(!a||muted)return;const n=a.sampleRate*d|0,buf=a.createBuffer(1,n,a.sampleRate),c=buf.getChannelData(0);
  for(let i=0;i<n;i++)c[i]=(Math.random()*2-1)*(1-i/n);
  const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=buf;f.type='lowpass';f.frequency.value=fc;g.gain.value=v;
  s.connect(f).connect(g).connect(a.destination);s.start();
}
function synth(n){
  if(n===0){tone(170,.14,'triangle',.3,80);noise(.06,.15,900)}
  else if(n===1){tone(260,.12,'triangle',.3,110);noise(.08,.2,2500)}
  else if(n===2){tone(190,.12,'triangle',.3,90);tone(880,.28,'sine',.22);tone(1320,.34,'sine',.15,0,.04);noise(.07,.2,3000)}
  else if(n===3){tone(110,.4,'sine',.4,50);[262,392,523].forEach((f,i)=>tone(f,.7,'triangle',.18,0,i*.04));tone(300,.6,'sine',.15,1100);noise(.25,.25,1800)}
  else if(n===4){tone(80,1,'sine',.55,28);noise(.8,.4,700);tone(180,1,'sawtooth',.1,2400);[784,988,1175,1568,2093].forEach((f,i)=>tone(f,.5,'sine',.14,0,.08+i*.06))}
  else if(n=='boing')tone(240,.4,'sine',.28,900);
  else if(n=='boom'){tone(120,.45,'sine',.45,40);noise(.35,.35,900)}
  else if(n=='splash')noise(.5,.3,1200);
  else if(n=='fall')tone(400,.5,'sine',.2,90);
  else if(n=='stage')[523,659,784,1047].forEach((f,i)=>tone(f,.45,'sine',.2,0,i*.1));
}
const BUF={};let sfxLoading=false;
function loadSfx(){                                                         // real sound effects (sfx/*.wav), synth is the fallback
  const a=ac();if(!a||sfxLoading)return;sfxLoading=true;
  ['impact','coin','destroy','break','blaster','jump_b','fall','enemy_attack'].forEach(n=>fetch('sfx/'+n+'.wav').then(r=>r.arrayBuffer()).then(b=>a.decodeAudioData(b)).then(d=>{BUF[n]=d}).catch(()=>{}));
}
function play(n,rate,gain,delay,lp){
  const a=ac(),b=BUF[n];if(!a||!b||muted)return;
  const s=a.createBufferSource(),g=a.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=gain;let o=s;
  if(lp){const f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;s.connect(f);o=f}
  o.connect(g).connect(a.destination);s.start(a.currentTime+(delay||0));
}
function snd(n){                                                            // big hits layer a boom with chime sparkles: explosive, but not an explosion
  if(!(BUF.coin&&BUF.destroy&&BUF.impact))return synth(n);
  if(n===0)play('impact',1.35,.5);
  else if(n===1)play('impact',1,.8);
  else if(n===2){play('impact',1.1,.7);play('coin',1,.55);play('coin',1.5,.35,.07)}
  else if(n===3){play('destroy',1.35,.7,0,3500);play('break',.9,.6);play('coin',.75,.6,.05);play('coin',1.2,.45,.12)}
  else if(n===4){play('destroy',.8,1);play('destroy',1.25,.5,.02);play('impact',.6,1);play('break',.7,.7,.03);[1,1.26,1.5,2].forEach((r,i)=>play('coin',r,.55,.1+i*.07))}
  else if(n=='boing')play('jump_b',1,.9);
  else if(n=='boom')play('blaster',.55,.9);
  else if(n=='splash')play('enemy_attack',.8,.7,0,2500);
  else if(n=='fall')play('fall',.7,.8);
  else if(n=='stage')[1,1.26,1.5,2].forEach((r,i)=>play('coin',r,.55,i*.1));
}
function burst(n,sp,cols,life,r){
  for(let i=0;i<n;i++){const a=Math.random()*6.283,v=sp*(.3+Math.random()*.7);
    FX.push({x:ball.x,y:ball.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:0,m:life*(.6+Math.random()*.6),c:typeof cols=='function'?cols():cols[i%cols.length],r:r*(.6+Math.random()*.8)})}
}
function ring(vr,c,w){FX.push({ring:1,x:ball.x,y:ball.y,r:8,vr,l:0,m:.5,c,w})}
function hit(i){                                                            // sound + effect for the power you hit
  snd(i);
  if(i==2){burst(18,300,['#f5c542','#ffe38a','#fff3b0'],.6,3);ring(230,'#f5c542',3)}
  else if(i==3){burst(46,440,['#a45be6','#c58cff','#7b3fe4'],.95,4.5);ring(400,'#a45be6',5);ring(250,'#d9b3ff',3);shake=5}
  else if(i==4){burst(130,780,()=>'hsl('+(Math.random()*360|0)+',95%,62%)',1.4,6);for(let k=0;k<4;k++)ring(500+k*180,'hsl('+k*80+',95%,62%)',9);shake=14;flash=1}
}
function resize(){DPR=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*DPR;cv.height=H*DPR;sc=cl(Math.min(W/(W<H?700:1100),H/640),.55,1.4)*(WL?.8:1)}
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
function cliff(d){const p=P[P.length-1],g0=gy;gy=Math.min(gy+d,690);p.wr=1;p.cf=gy-g0}      // sheer drop after the last piece
function feature(){
  const n=stageAt(gx),e=END(n),s=Math.min(n,5),L=Math.floor((n-1)/5)+1,hz=1+.4*(L-1);
  if(gx<e&&gx+1300>=e){run(e+250-gx,0,'g',1);return}                         // flat plaza around the flag
  if(mode=='zen'){
    if(R()<.22){const w=rn(70,100);for(let i=0;i<4;i++)run(w,i%2?18:-18,'g')}
    else{const A=110+15*Math.min(n,4);let d=rn(A*.6,A)*(R()<.5?-1:1);if(gy+d<280||gy+d>680)d=-d;run(rn(380,640),d,'g')}
    return;
  }
  const tbl=[['pit',(.1+.03*s)*hz],['ramp',.2],['boost',.1],['deck',.14*hz],['stairs',n>2?.1*hz:0],['jump',n>3?.12*hz:0],['ice',.08*hz],['pond',n>1?(.09+.01*s)*hz:0],['tower',.22],['cannon',n>1?.2:0],['bowl',n>1?.07*hz:0],['bounce',.14],['cliff',.16*hz],['terrace',n>1?.1*hz:0],['canyon',n>1?.1*hz:0],['bumps',.1],['hill',.3]];
  let r=R()*tbl.reduce((a,b)=>a+b[1],0),k=0;while(r>tbl[k][1]&&k<tbl.length-1){r-=tbl[k][1];k++}
  switch(tbl[k][0]){
    case'pit':{const h=rn(90,110),d=rn(14,18);run(60,0,'g',1);run(h,d,'s');run(h,-d,'s');run(60,0,'g',1);break}
    case'ramp':{run(rn(40,100),0,'g',1);if(R()<.5)run(120,0,'u',1);run(80,0,'g',1);
      run(rn(100,130),-rn(35,60),'r',1);P[P.length-1].wr=1;gy=Math.min(gy+rn(60,140),690);run(rn(260,460),rn(0,50),'g');break}
    case'boost':run(60,0,'g',1);run(120,0,'u',1);run(60,0,'g',1);break;
    case'deck':run(60,0,'g',1);deck(rn(200,320),n>1&&R()<.55?rn(60,70+14*s+18*(L-1)):0);run(60,0,'g',1);break;     // broken from stage 2
    case'stairs':{run(80,0,'g',1);const c=Math.min(2+n,5),h=rn(26,34);for(let i=1;i<=c;i++)blk(70,i*h);run(100,0,'g',1);break}  // stage 3
    case'jump':{run(rn(40,100),0,'g',1);run(120,0,'u',1);run(60,0,'g',1);run(rn(100,130),-rn(35,60),'r',1);P[P.length-1].wr=1;   // chasm jump, stage 4
      gx+=rn(220,340)+30*(L-1);gy=Math.min(gy+rn(0,60),690);const n0=P.length;run(rn(260,420),rn(0,40),'g');P[n0].wl=1;break}
    case'ice':run(60,0,'g',1);run(rn(220,320),0,'i',1);run(60,0,'g',1);break;                         // slippery stretch
    case'pond':{const h=rn(100,130),d=rn(34,46),y0=gy;run(50,0,'g',1);const m0=P.length;             // water costs a stroke, stage 2
      run(h,d,'v');run(h,-d,'v');for(let i=m0;i<P.length;i++)P[i].wy=y0;run(50,0,'g',1);break}
    case'tower':{run(60,0,'g',1);run(120,0,'u',1);run(40,0,'g',1);const h=rn(70,90+12*s),b0=gy;    // wooden launch tower
      run(rn(240,320),-h,'r',1);seg(gx,gx+rn(120,200),gy,gy,'w',900);const q=P[P.length-1];q.ba=b0;q.wr=1;
      gx=q.x2;gy=b0;run(rn(260,400),rn(0,40),'g');break}
    case'cannon':run(80,0,'g',1);run(50,0,'c',1);run(160,0,'g',1);break;                            // fires you ahead, stage 3
    case'bowl':{const d=rn(90,130);run(rn(180,240),d,'g');run(rn(180,240),-d,'g');break}             // steep valley
    case'bounce':{run(60,0,'g',1);for(let i=0,c=Math.min(1+n,3);i<c;i++){run(80,0,'j',1);run(70,0,'g',1)}break}   // trampolines
    case'cliff':run(rn(120,200),0,'g',1);cliff(rn(90,200)+20*(L-1));run(rn(260,420),rn(-20,40),'g');break;
    case'terrace':{run(120,0,'g',1);for(let i=0;i<2+(n>3);i++){cliff(rn(60,110));run(rn(150,220),0,'g',1)}break}
    case'canyon':{const d=rn(110,170);run(120,0,'g',1);const q=P[P.length-1];cliff(d);run(rn(160,240),0,'g',1);run(rn(380,500),-q.cf,'g');break}
    case'bumps':for(let i=0;i<6;i++)run(70,i%2?14:-14,'g');break;
    default:{const A=90+15*Math.min(n,6)+22*(L-1);let d=rn(-A,A);if(gy+d<300||gy+d>660)d=-d;run(rn(280,560),d,'g')}
  }
}

/* ---------- physics ---------- */
function idx(x){let lo=0,hi=P.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(P[m].x1<=x)lo=m;else hi=m-1}return lo}
const ly=(p,x)=>p.y1+(p.y2-p.y1)*cl((x-p.x1)/(p.x2-p.x1),0,1);
function surf(x){const i=idx(x);for(let k=i;k>=Math.max(0,i-1);k--){const p=P[k];if(x>=p.x1-2&&x<=p.x2+2)return p}return null}
function sub(dt){
  const b=ball;
  b.vy+=gG()*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if(mode=='classic')eHit(b,dt);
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
  b.y=sy-BR;b.on=p.t;if(p.t!='j')b.jp=0;if(b.dive){b.vx=b.vy=0;b.dive=0;return}if(p.t=='v'&&!has('ww'))b.drown=1;
  const vn=b.vx*nx+b.vy*ny;
  if(vn<0){
    const tvx=b.vx-vn*nx,tvy=b.vy-vn*ny;
    if(-vn>150){if(p.t=='j'&&!b.jp){const q=cl(-vn*.9+450,800,1250)*(has('bs')?1.5:1);b.vx=tvx+q*nx;b.vy=tvy+q*ny;b.jp=1;b.sfx='boing'}else{const e=p.t=='s'?.08:b.rub>0?(b.rub--,.95):.45+(has('sp')?.15:0),k=p.t=='s'?.5:1;b.vx=(tvx-vn*e*nx)*k;b.vy=(tvy-vn*e*ny)*k}}
    else{b.vx=tvx;b.vy=tvy}
  }
  const f=Math.pow((p.t=='s'&&has('sw')||p.t=='v')?FR.g:FR[p.t],dt*60*(has('ro')?.6:1));b.vx*=f;b.vy*=f;
  if(p.t=='u'){const m=has('bs')?1.5:1;b.vx+=tx*2200*m*dt;b.vy+=ty*2200*m*dt}                         // booster pad
  else if(p.t=='c'){b.vx=720;b.vy=-950;b.sfx='boom'}                                    // wooden cannon
  else if(Math.hypot(b.vx,b.vy)<14&&Math.abs(ty)<.1)b.vx=b.vy=0;
}

/* ---------- game flow ---------- */
const toW=(x,y)=>({x:(x-W/2)/sc+cam.x,y:(y-H/2)/sc+cam.y});
const dist=()=>Math.max(0,Math.floor((ball.x-SX)/10));
const TOUCH=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;
const say=t=>{if(TOUCH)t=t.replace(/aim with.*/,'drag to aim, let go to lock').replace(/^click or space to stop/,'tap to stop')
  .replace('in the air, hold w a s d to steer the ball slowly','hold the arrows to steer').replace(/click/g,'tap').replace(/Click/g,'Tap');hintEl.textContent=t};
const spd=t=>(.9+1.8*t*t*t)*pw.m*Math.min(1.5,1+.05*(stage-1))*(has('hp')?1+.35*t*t:1)*(has('st')?.7:1);                         // meter gets faster toward ultra
function aimDir(){if(fixedDir)return fixedDir;const w=toW(mx,my),dx=w.x-ball.x,dy=w.y-ball.y,l=Math.hypot(dx,dy)||1;return{x:dx/l,y:dy/l}}
function toast(t,c){toastEl.textContent=t;toastEl.className='';void toastEl.offsetWidth;toastEl.className='show c-'+c}
function reset(){ball={x:SX,y:480-BR,vx:0,vy:0,on:'g',rest:'g',still:0};safe={x:ball.x,y:ball.y}}
function start(m){mode=m;best=gb(m);CH=m=='classic'?EQ.c.slice():[];AT=m=='classic'?EQ.t.slice():[];applyW();WL=has('wl')?1:0;resize();used={};stallT=0;slow=0;moon=0;streak=0;SHOT=0;pend=false;ENM=[];egx=1100;buildAb();newWorld();reset();strokes=0;stage=1;cam.x=SX+200;cam.y=440;lock={x:.707,y:-.707};fixedDir=lock;S='aim';$('menu').hidden=true;$('hud').hidden=false;say(AIMHINT);music(m);loadSfx()}
function toMenu(){S='menu';$('menu').hidden=false;$('hud').hidden=true;$('power').hidden=true;padEl.hidden=true;$('menu').classList.remove('modes-on','traits-on','settings-on');music('menu');say('');$('mbest').textContent='classic '+gb('classic')+' m, zen '+gb('zen')+' m'}
function cancel(){if(S=='power'&&stallT<=0){S='aim';$('power').hidden=true;say(AIMHINT)}}
function shoot(){
  const st=stallT>0,v=pv(pw.t)*(st?.75:1),m=!st&&ball.rest=='s'&&!has('sw')?.8:1;
  ball.vx=lock.x*v*m;ball.vy=lock.y*v*m;ball.still=0;ball.dive=ball.boom=ball.mag=ball.ghost=0;SHOT++;strokes++;S='fly';stallT=0;if(!st){streak=tierAt(pw.t)>=2?streak+1:0;const hc=document.querySelector('[data-c=hs]');if(hc)hc.textContent='Hot Streak x'+Math.min(streak,5);used={};refreshAb()}
  $('power').hidden=true;say('hold w a s d to steer the ball slowly');tl.x=tl.y=0;hit(tierAt(pw.t));
}
function settle(){
  const b=ball;b.vx=b.vy=0;b.rest=b.on;safe={x:b.x,y:b.y};S='aim';fixedDir=lock;if(pend){pend=false;openReward()}
  const d=dist();if(d>best){best=d;try{localStorage.setItem('sgg-best-'+mode,best)}catch(e){}}
  say(b.on=='s'?'in sand: shots are 20% weaker. '+AIMHINT:AIMHINT);
}
function fall(m){if(!has('sn'))strokes++;toast((m||'out of bounds')+(has('sn')?' (free)':' +1'),'weak');snd(m?'splash':'fall');ball.x=safe.x;ball.y=safe.y;ball.vx=ball.vy=0;ball.rest=ball.on=null;S='aim';fixedDir=lock;say(AIMHINT);if(pend){pend=false;openReward()}}
const tierAt=t=>{let c=0;for(let i=0;i<5;i++){c+=TIERS[i].w;if(t*100<=c)return i}return 4};

/* ---------- keybinds ---------- */
const DEF={w:'KeyW',a:'KeyA',s:'KeyS',d:'KeyD',a1:'KeyQ',a2:'KeyE',a3:'KeyR',a4:'KeyF',a5:'KeyC',a6:'KeyV',a7:'KeyZ',a8:'KeyX',a9:'KeyT',a10:'KeyG',a11:'KeyB',a12:'KeyY',a13:'KeyU',a14:'KeyH',a15:'KeyN',a16:'KeyM'},ARR={ArrowUp:'w',ArrowLeft:'a',ArrowDown:'s',ArrowRight:'d'};
let BIND=Object.assign({},DEF),listen=null;
try{Object.assign(BIND,JSON.parse(localStorage.getItem('sgg-keys')||'{}'))}catch(e){}
const saveKeys=()=>{try{localStorage.setItem('sgg-keys',JSON.stringify(BIND))}catch(e){}};
const kl=c=>({Space:'Space',ArrowUp:'Up',ArrowDown:'Down',ArrowLeft:'Left',ArrowRight:'Right'}[c]||c.replace(/^Key|^Digit|^Numpad/,''));
const act=c=>{for(const k in BIND)if(BIND[k]==c)return k;return ARR[c]};
function rebind(k,code){const o=Object.keys(BIND).find(x=>x!=k&&BIND[x]==code);if(o)BIND[o]=BIND[k];BIND[k]=code;saveKeys()}   // a key another action uses swaps with it

/* ---------- traits (ability keys) and charms (passive) ---------- */
const ico=p=>'<svg viewBox="0 0 48 48">'+p+'</svg>';
const TRAITS=[
 {id:'grav',slot:1,name:'Max Gravity',desc:'Dive into the ground and cancel all momentum.',ico:ico('<path d="M24 6v22M14 20l10 10 10-10M8 40h32M13 45l-3 3M24 45v3M35 45l3 3"/>'),use:b=>{if(b.on)b.vx=b.vy=0;else{b.vx=0;b.vy=1900;b.dive=1}snd(1)}},
 {id:'dtouch',slot:2,name:'Double Touch',desc:'Stall the ball midair and hit it again with 25% less power. 2 seconds at most.',ico:ico('<circle cx="19" cy="28" r="9"/><circle cx="31" cy="18" r="9" stroke-dasharray="3 4"/>'),use:b=>{if(b.on)return false;b.vx=b.vy=0;lock=aimDir();stallT=2;S='power';pw.t=0;pw.d=1;pw.m=1;pb=1;$('power').hidden=false;say('hit it now! click or space');snd(2)}},
 {id:'brake',slot:3,name:'Air Brake',desc:'Cut your speed in half, in the air or on the ground.',ico:ico('<path d="M7 22a17 13 0 0 1 34 0zM7 22l15 17M41 22L26 39M24 22v17"/><circle cx="24" cy="42" r="3"/>'),use:b=>{b.vx*=.5;b.vy*=.5;snd(1)}},
 {id:'rocket',slot:4,name:'Rocket Boost',desc:'A burst of speed in the direction you are moving.',ico:ico('<path d="M24 5c8 6 10 17 8 27H16C14 22 16 11 24 5z"/><circle cx="24" cy="19" r="3"/><path d="M16 32l-6 8M32 32l6 8M20 38l4 8 4-8"/>'),use:b=>{const l=Math.hypot(b.vx,b.vy);if(l<20)b.vx+=450;else{b.vx+=b.vx/l*450;b.vy+=b.vy/l*450}snd('boom')}},
 {id:'hop',slot:5,name:'Sky Hop',desc:'Pop the ball upward, even from the ground.',ico:ico('<path d="M24 20V6M17 13l7-7 7 7M17 42h14M19 36l10-3-10-3 10-3-10-3"/>'),use:b=>{b.vy=Math.min(b.vy,0)-700;snd('boing')}},
 {id:'slow',slot:6,name:'Slow Motion',desc:'Slow time to 40% for 2 seconds so you can steer.',ico:ico('<path d="M14 6h20M14 42h20M16 6c0 12 16 12 16 18S16 36 16 42M32 6c0 12-16 12-16 18s16 12 16 18"/>'),use:b=>{slow=2;snd(2)}}];
const CHARMS=[
 {id:'hp',name:'High-Powered',desc:'Mythic and ultra are harder to time, but hit 25% harder.',ico:ico('<path d="M28 4L12 27h11l-3 17 17-24H26z"/>')},
 {id:'fe',name:'Featherweight',desc:'Gravity is 20% weaker, so shots fly farther.',ico:ico('<path d="M38 8C20 8 10 20 10 38c14 0 28-8 28-30zM10 38l16-16"/>')},
 {id:'st',name:'Steady Hand',desc:'The power meter moves 30% slower.',ico:ico('<circle cx="24" cy="24" r="12"/><circle cx="24" cy="24" r="2"/><path d="M24 4v8M24 36v8M4 24h8M36 24h8"/>')},
 {id:'ro',name:'Roller',desc:'The ball rolls 40% farther on the ground.',ico:ico('<circle cx="31" cy="24" r="10"/><path d="M4 17h14M2 25h14M6 33h12"/>')},
 {id:'sn',name:'Safety Net',desc:'Out of bounds and water cost no stroke.',ico:ico('<path d="M24 5l16 6v12c0 10-7 16-16 20-9-4-16-10-16-20V11z"/><path d="M16 24l6 6 11-12"/>')}];
TRAITS.push(
 {id:'boom',slot:7,name:'Boomerang',desc:'The ball curves toward where you steer or aim, wonky and wild. Line up with it and it goes very fast.',ico:ico('<path d="M10 36C6 18 22 6 40 10c-12 2-18 8-18 14s6 8 14 8"/>'),use:b=>{b.boom=3;snd('boing')}},
 {id:'mag',slot:8,name:'Flag Magnet',desc:'Pull the ball toward the flag for 1.5 seconds.',ico:ico('<path d="M10 8v32M10 8l18 6-18 8M30 30v6a6 6 0 0 0 12 0v-6M30 30h4M38 30h4"/>'),use:b=>{b.mag=1.5;snd(2)}},
 {id:'ghost',slot:9,name:'Ghost Ball',desc:'Pass through enemies for the rest of the shot.',ico:ico('<path d="M10 40V22a14 14 0 0 1 28 0v18l-5-4-4 4-5-4-5 4-5-4z"/><circle cx="19" cy="22" r="2"/><circle cx="29" cy="22" r="2"/>'),use:b=>{b.ghost=1;snd(2)}},
 {id:'shock',slot:10,name:'Shockwave',desc:'Blast away every enemy near the ball.',ico:ico('<circle cx="24" cy="24" r="5"/><circle cx="24" cy="24" r="12" stroke-dasharray="4 4"/><circle cx="24" cy="24" r="19" stroke-dasharray="3 6"/>'),use:b=>{ENM=ENM.filter(e=>Math.hypot(e.x-b.x,e.cy-b.y)>340);ring(520,'#ff9d3a',8);ring(340,'#fff',4);burst(40,500,['#ffb347','#fff'],.7,4);snd(3)}},
 {id:'rub',slot:11,name:'Rubber Ball',desc:'The next 3 bounces keep 95% of their energy.',ico:ico('<circle cx="24" cy="16" r="9"/><path d="M8 42c4-8 8-8 12 0s8 8 12 0 8-8 12 0"/>'),use:b=>{b.rub=3;snd('boing')}},
 {id:'rew',slot:12,name:'Rewind',desc:'Snap the ball back to where you last hit it from. The stroke still counts.',ico:ico('<path d="M18 10L8 20l10 10"/><path d="M8 20h22a10 10 0 0 1 0 20H20"/>'),use:b=>{b.x=safe.x;b.y=safe.y;b.vx=b.vy=0;S='aim';fixedDir=lock;say(AIMHINT);snd(1)}},
 {id:'moon',slot:13,name:'Moon Jump',desc:'Gravity drops by 60% for 2.5 seconds.',ico:ico('<path d="M34 8a16 16 0 1 0 6 28 13 13 0 0 1-6-28z"/>'),use:b=>{moon=2.5;snd(2)}},
 {id:'stick',slot:14,name:'Sticky Landing',desc:'The ball stops dead the moment it touches down.',ico:ico('<path d="M24 6v20M16 18l8 8 8-8M8 38h32M12 38l-2 6M20 38l-2 6M28 38l-2 6M36 38l-2 6"/>'),use:b=>{b.dive=1;snd(1)}},
 {id:'dash',slot:15,name:'Side Dash',desc:'Dash in the direction you are steering.',ico:ico('<path d="M6 16h20M2 24h24M6 32h20M30 14l14 10-14 10z"/>'),use:b=>{const l=Math.hypot(tl.x,tl.y),d=l>.2?{x:tl.x/l,y:tl.y/l}:aimDir();b.vx+=d.x*520;b.vy+=d.y*520;snd('boom')}},
 {id:'bubble',slot:16,name:'Bubble Shield',desc:'Absorb the next enemy hit.',ico:ico('<circle cx="24" cy="24" r="16"/><path d="M15 19a11 11 0 0 1 8-7"/><circle cx="24" cy="24" r="3"/>'),use:b=>{b.shield=1;snd(2)}});
CHARMS.push(
 {id:'lc',name:'Lucky Clover',desc:'The strong power zones are wider on the meter.',ico:ico('<circle cx="18" cy="18" r="6"/><circle cx="30" cy="18" r="6"/><circle cx="18" cy="30" r="6"/><circle cx="30" cy="30" r="6"/><path d="M24 24l10 18"/>')},
 {id:'bs',name:'Bouncy Soul',desc:'Trampolines and boosters are 50% stronger.',ico:ico('<path d="M24 40C8 28 8 14 18 12c4 0 6 2 6 5 0-3 2-5 6-5 10 2 10 16-6 28z"/>')},
 {id:'ts',name:'Thick Skin',desc:'Enemy hits are only half as bad.',ico:ico('<path d="M14 8L6 16l6 6 4-3v23h16V19l4 3 6-6-8-8-6 4h-8z"/>')},
 {id:'sp',name:'Springy Ball',desc:'The ball bounces higher off the ground.',ico:ico('<circle cx="24" cy="14" r="8"/><path d="M10 42l6-8 8 8 8-8 6 8"/>')},
 {id:'sw',name:'Sand Walker',desc:'Sand no longer slows you or weakens your shots.',ico:ico('<circle cx="36" cy="12" r="5"/><path d="M6 38h36M10 38c4-14 10-14 14-6s10 8 14-6"/>')},
 {id:'ww',name:'Water Strider',desc:'Ponds are safe. The ball rolls right through.',ico:ico('<circle cx="24" cy="14" r="6"/><path d="M6 32c5-6 8 6 13 0s8 6 13 0 8 6 10 0M6 41c5-6 8 6 13 0s8 6 13 0 8 6 10 0"/>')},
 {id:'hs',name:'Hot Streak',desc:'Each gold-or-better shot in a row adds 5% power, up to 25%.',ico:ico('<path d="M24 6c2 10 12 14 12 26a12 12 0 0 1-24 0c0-6 4-8 4-14 4 2 6 4 8-12z"/>')},
 {id:'pf',name:'Peace Offering',desc:'Far fewer enemies show up.',ico:ico('<path d="M8 28c8-2 12-8 12-16 4 6 4 12 0 18 8 0 16-6 20-14-2 10-10 20-22 20-4 0-8-2-10-8z"/>')},
 {id:'dd',name:'Double Dipper',desc:'Every trait can be used twice per shot.',ico:ico('<circle cx="24" cy="16" r="9"/><circle cx="24" cy="32" r="9"/>')},
 {id:'wl',name:'Wide Lens',desc:'The camera zooms out so you can see farther.',ico:ico('<circle cx="22" cy="22" r="14"/><path d="M32 32l12 12M16 22h12"/>')});
const TS=2,CS=1;                                                            // slots at the start
let EQ={t:[],c:[]},CH=[],AT=[],used={},stallT=0,slow=0,moon=0,streak=0,SHOT=0,pend=false,ENM=[],egx=1100,rpick={};
try{const j=JSON.parse(localStorage.getItem('sgg-eq')||'{}');EQ.t=(j.t||[]).filter(i=>TRAITS.some(x=>x.id==i)).slice(0,TS);EQ.c=(j.c||[]).filter(i=>CHARMS.some(x=>x.id==i)).slice(0,CS)}catch(e){}
const has=id=>CH.includes(id),lvl=()=>Math.floor((stage-1)/5)+1;
const gG=()=>G*(has('fe')?.8:1)*(moon>0?.4:1);
function pv(t){const q=curve(t).v;return q*(has('hp')?1+.25*cl((q-970)/260,0,1):1)*(has('hs')?1+.05*Math.min(streak,5):1)}   // shot power, High-Powered adds up to 25%
function item(o,on,tag){return '<button class="item'+(on?' on':'')+'" data-id="'+o.id+'"><span class="ic">'+o.ico+'</span><b>'+o.name+'</b><small>'+o.desc+'</small><em>'+tag+'</em></button>'}
function renderTraits(){
  $('tgrid').innerHTML=TRAITS.map(t=>item(t,EQ.t.includes(t.id),'key: '+kl(BIND['a'+t.slot]))).join('');
  $('cgrid').innerHTML=CHARMS.map(c=>item(c,EQ.c.includes(c.id),'passive')).join('');
  $('tcount').textContent=EQ.t.length+'/'+TS;$('ccount').textContent=EQ.c.length+'/'+CS;
}
function toggle(list,id,max){const i=list.indexOf(id);if(i>=0)list.splice(i,1);else{list.push(id);if(list.length>max)list.shift()}try{localStorage.setItem('sgg-eq',JSON.stringify(EQ))}catch(e){}renderTraits()}
const ACTS=[['w','Steer up'],['a','Steer left'],['s','Steer down'],['d','Steer right']].concat(TRAITS.map(t=>['a'+t.slot,'Ability key '+t.slot+': '+t.name]));
function renderSettings(){
  const row=([k,n])=>'<button class="kb'+(listen==k?' listen':'')+'" data-k="'+k+'"><span>'+n+'</span><b>'+(listen==k?'press a key':kl(BIND[k]))+'</b></button>';
  $('ksteer').innerHTML=ACTS.slice(0,4).map(row).join('');$('kabil').innerHTML=ACTS.slice(4).map(row).join('');
}
$('settings').addEventListener('click',e=>{const b=e.target.closest('.kb');if(b){listen=b.dataset.k;renderSettings()}});
function buildAb(){                                                         // on-screen chips and phone buttons for what is equipped
  const L=AT.map(id=>TRAITS.find(t=>t.id==id));
  $('abhud').innerHTML=L.map(t=>'<span data-t="'+t.id+'"><b>'+kl(BIND['a'+t.slot])+'</b> '+t.name+'</span>').join('')+CH.map(id=>'<span class="ch" data-c="'+id+'">'+CHARMS.find(c=>c.id==id).name+'</span>').join('');
  $('abil').innerHTML=L.map(t=>'<button data-t="'+t.id+'" data-slot="'+t.slot+'" aria-label="'+t.name+'">'+t.ico+'</button>').join('');
}
function refreshAb(){document.querySelectorAll('[data-t]').forEach(e=>e.classList.toggle('used',(used[e.dataset.t]||0)>=(has('dd')?2:1)))}
function useAbility(i){                                                     // each trait works once per shot
  if(mode!='classic'||S!='fly')return;
  const t=TRAITS.find(x=>x.slot==i&&AT.includes(x.id));if(!t||(used[t.id]||0)>=(has('dd')?2:1))return;
  if(t.use(ball)!==false){used[t.id]=(used[t.id]||0)+1;refreshAb()}
}
function applyW(){let w=has('hp')?[40,30,18,8,4]:[38,28,18,11,5];if(has('lc'))w=w.map((x,i)=>x+[-6,-2,2,3,3][i]);setW(w)}

/* ---------- enemies (Classic) ---------- */
function placeEnemies(){
  while(egx<gx-300){
    const L=Math.floor((stageAt(egx)-1)/5)+1,pool=['gloop','bumper','crow','cloud','frost'].slice(0,Math.min(5,L+1)),p=surf(egx);
    if(p&&p.t=='g'){const t=pool[R()*pool.length|0],y=ly(p,egx),g=t=='gloop'||t=='bumper';
      ENM.push({t,x:egx,x0:egx,y:g?y-16:y-rn(120,200),cy:0,r:t=='cloud'?60:g?18:15,rg:g?0:rn(100,240),ph:R()*6,cd:-1,sq:0})}
    egx+=(rn(520,900)-Math.min(300,L*60))*(has('pf')?1.7:1);
  }
}
function enemyStep(dt){for(const e of ENM){e.ph+=dt*(e.t=='cloud'?.5:e.rg?1.4:3);if(e.rg){e.x=e.x0+Math.sin(e.ph)*e.rg;e.cy=e.y+Math.sin(e.ph*2.3)*(e.t=='crow'?16:8)}else e.cy=e.y;if(e.sq>0)e.sq-=dt}}
function eHit(b,dt){
  if(b.ghost)return;
  const sk=has('ts')?.5:1;
  for(const e of ENM){
    if(Math.abs(e.x-b.x)>e.r+BR+20||Math.hypot(b.x-e.x,b.y-e.cy)>e.r+BR)continue;
    if(e.t=='cloud'){b.vx-=900*sk*dt;continue}                              // storm cloud shoves you back
    if(e.cd==SHOT)continue;e.cd=SHOT;
    if(b.shield){b.shield=0;ring(90,'#7fd6ff',4);continue}
    e.sq=.4;
    if(e.t=='gloop'){b.vx*=1-.8*sk;b.vy*=1-.8*sk;b.sfx='splash'}             // gloop: sticky, eats your speed
    else if(e.t=='bumper'){b.vx=-(Math.sign(b.vx)||1)*Math.max(Math.abs(b.vx)*.9,500)*sk+b.vx*(1-sk);b.vy=-350*sk+b.vy*(1-sk);b.sfx='boing'}   // bumper: knocks you back
    else if(e.t=='crow'){b.vx*=1-.8*sk;b.vy=b.vy*(1-sk)+(Math.abs(b.vy)+350)*sk;b.sfx=1}   // crow: swats you down
    else if(e.t=='frost'){b.frozen=1.6*sk;b.sfx=2}                          // frost sprite: freezes you in place
  }
}
function drawEnemy(e,T){
  const x=e.x,y=e.cy,r=e.r,q=e.sq>0?e.sq:0;
  const eyes=(dx,dy,s)=>{cx.fillStyle='#fff';cx.beginPath();circ(x-dx,y+dy,s);circ(x+dx,y+dy,s);cx.fill();cx.fillStyle='#24405a';cx.beginPath();circ(x-dx+1,y+dy+1,s*.5);circ(x+dx+1,y+dy+1,s*.5);cx.fill()};
  if(e.t=='gloop'){cx.fillStyle='#7bd88f';cx.beginPath();cx.ellipse(x,y+4,r*(1+q),r*.75/(1+q),0,0,6.3);cx.fill();eyes(6,0,4)}
  else if(e.t=='bumper'){cx.fillStyle='#e8604c';cx.beginPath();for(let i=0;i<12;i++){const a=i*.5236+T*.6,k=i%2?.7:1.25;cx.lineTo(x+Math.cos(a)*r*k,y+Math.sin(a)*r*k)}cx.closePath();cx.fill();eyes(5,-1,3.5)}
  else if(e.t=='crow'){const f=Math.sin(T*14)*10;cx.fillStyle='#3a3350';cx.beginPath();cx.ellipse(x,y,r,r*.65,0,0,6.3);cx.fill();poly([[x-4,y],[x-r-8,y-f-8],[x+3,y-5]]);poly([[x+r-2,y-3],[x+r+9,y+1],[x+r-2,y+5]]);eyes(0,-3,3)}
  else if(e.t=='cloud'){cx.fillStyle='rgba(112,120,146,.88)';cx.beginPath();circ(x,y,r*.6);circ(x-r*.6,y+8,r*.5);circ(x+r*.6,y+8,r*.5);cx.fill();
    if(Math.sin(T*9+e.ph)>.88){cx.strokeStyle='#ffe66d';cx.lineWidth=3;cx.beginPath();cx.moveTo(x,y+14);cx.lineTo(x-6,y+30);cx.lineTo(x+4,y+30);cx.lineTo(x-4,y+48);cx.stroke()}eyes(8,0,3.5)}
  else{cx.strokeStyle='#8fd3f4';cx.lineWidth=3;for(let i=0;i<3;i++){const a=i*1.0472+T;ln(x-Math.cos(a)*r,y-Math.sin(a)*r,x+Math.cos(a)*r,y+Math.sin(a)*r)}cx.fillStyle='#d9f2ff';cx.beginPath();circ(x,y,r*.55);cx.fill();eyes(4,0,3)}
}

/* ---------- level-up rewards: every 5 stages pick 1 of 2 traits and 1 of 2 charms ---------- */
const shuf=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(p=>p[1]);
function openReward(){
  const ot=shuf(TRAITS.filter(t=>!AT.includes(t.id))).slice(0,2),oc=shuf(CHARMS.filter(c=>!has(c.id))).slice(0,2);
  rpick={t:ot.length?null:'-',c:oc.length?null:'-'};S='reward';
  $('rtitle').textContent='Difficulty level '+lvl();
  $('rt').innerHTML=ot.map(t=>item(t,0,'key: '+kl(BIND['a'+t.slot]))).join('');
  $('rc').innerHTML=oc.map(c=>item(c,0,'passive')).join('');
  $('rgo').disabled=!(rpick.t&&rpick.c);$('reward').hidden=false;
}
function pickIn(box,key){return e=>{const b=e.target.closest('.item');if(!b)return;rpick[key]=b.dataset.id;box.querySelectorAll('.item').forEach(x=>x.classList.toggle('on',x==b));$('rgo').disabled=!(rpick.t&&rpick.c)}}
$('rt').onclick=pickIn($('rt'),'t');$('rc').onclick=pickIn($('rc'),'c');
$('rgo').onclick=()=>{
  if(rpick.t&&rpick.t!='-')AT.push(rpick.t);if(rpick.c&&rpick.c!='-')CH.push(rpick.c);
  applyW();WL=has('wl')?1:0;resize();buildAb();refreshAb();
  $('reward').hidden=true;S='aim';fixedDir=lock;say(AIMHINT);toast('level '+lvl(),'gold');
};
$('abil').addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b){e.preventDefault();useAbility(+b.dataset.slot)}});
const AIMHINT='aim with the mouse, click or space to lock';
function lockAim(){lock=aimDir();S='power';pw.t=0;pw.d=1;pw.m=1;pb=0;$('power').hidden=false;say('click or space to stop the meter, the arc shows this power')}
cv.addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY;if(S=='aim'||S=='fly'||S=='power')fixedDir=null});
cv.addEventListener('pointerdown',e=>{
  mx=e.clientX;my=e.clientY;
  if(e.pointerType=='touch'){                                                 // phone: tap the ball, drag to aim, let go to lock
    if(S=='aim'){tdrag=1;fixedDir=null;try{cv.setPointerCapture(e.pointerId)}catch(_){}}
    else if(S=='power')shoot();
    return;
  }
  if(e.button==2)return cancel();
  if(S=='aim')lockAim();
  else if(S=='power')shoot();
});
cv.addEventListener('pointerup',e=>{
  if(e.pointerType=='touch'&&S=='aim'&&tdrag){tdrag=0;const w=toW(e.clientX,e.clientY);if(Math.hypot(w.x-ball.x,w.y-ball.y)*sc>=46)lockAim()}
});
cv.addEventListener('pointercancel',()=>{tdrag=0});
padEl.querySelectorAll('button').forEach(b=>{                               // on-screen steering arrows
  const k=b.dataset.k;
  b.addEventListener('pointerdown',e=>{e.preventDefault();keys[k]=1;try{b.setPointerCapture(e.pointerId)}catch(_){}});
  ['pointerup','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>{delete keys[k]}));
});
cv.addEventListener('contextmenu',e=>{e.preventDefault();cancel()});
addEventListener('keydown',e=>{
  if(listen){                                                               // rebinding a key in settings
    e.preventDefault();
    if(e.code=='Escape'){listen=null}else if(e.code!='Space'&&e.code!='Enter'){rebind(listen,e.code);listen=null}
    renderSettings();return;
  }
  const k=act(e.code);
  if(k&&k.length==1){keys[k]=1;if(S!='menu')e.preventDefault();return}
  if(k&&S!='menu'){e.preventDefault();if(!e.repeat)useAbility(+k.slice(1));return}
  if(e.code=='Space'||e.code=='Enter'){
    if(S=='aim'){e.preventDefault();lockAim()}else if(S=='power'){e.preventDefault();shoot()}
  }
  if(e.code=='Escape')cancel();
});
addEventListener('keyup',e=>{const k=act(e.code);if(k&&k.length==1)delete keys[k]});
addEventListener('blur',()=>{for(const k in keys)delete keys[k]});
$('play').onclick=()=>$('menu').classList.add('modes-on');
$('zen').onclick=()=>start('zen');
$('classic').onclick=()=>{renderTraits();$('menu').classList.add('traits-on')};
$('settingsBtn').onclick=()=>{renderSettings();$('menu').classList.add('settings-on')};
$('sback').onclick=()=>{listen=null;$('menu').classList.remove('settings-on')};
$('kreset').onclick=()=>{BIND=Object.assign({},DEF);saveKeys();renderSettings()};
$('tgrid').onclick=e=>{const b=e.target.closest('.item');if(b)toggle(EQ.t,b.dataset.id,TS)};
$('cgrid').onclick=e=>{const b=e.target.closest('.item');if(b)toggle(EQ.c,b.dataset.id,CS)};
$('tplay').onclick=()=>start('classic');
$('tback').onclick=()=>$('menu').classList.remove('traits-on');
$('mback').onclick=()=>$('menu').classList.remove('modes-on');
$('back').onclick=toMenu;

/* ---------- rendering ---------- */
function ridge(par,ci,base,amp,f){
  cx.fillStyle=rgb(ci);cx.beginPath();cx.moveTo(0,H);
  for(let x=0;x<=W+20;x+=20){const wx=x+cam.x*par;cx.lineTo(x,base-(cam.y-480)*par*.3-amp*(1+.12*EN)*(Math.sin(wx*f)*.6+Math.sin(wx*f*2.3+1.7)*.4))}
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
    if(p.cf){cx.fillStyle='rgba(50,30,20,.2)';cx.fillRect(x2-16,y2+4,16,p.cf-4);cx.strokeStyle='rgba(50,30,20,.28)';cx.lineWidth=2;
      for(let y=y2+24;y<y2+p.cf;y+=22)ln(x2-16,y,x2,y)}
    if(p.t=='j'){cx.fillStyle='#ff7aa8';cx.fillRect(x1,y1-3,x2-x1,8);cx.strokeStyle='#8a5d34';cx.lineWidth=2;cx.beginPath();cx.moveTo(x1+8,y1+6);
      for(let i=1;i<5;i++)cx.lineTo(x1+8+(i%2?20:0),y1+6+i*4);cx.stroke()}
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
    const y=ly(p,x)-22,X=x+16+h*60-30,th=mode=='zen'?(stageAt(x)%2?0:2):(stageAt(x)-1)%5;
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
    vy+=gG()*dt;x+=vx*dt;y+=vy*dt;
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
  const gl=cx.createRadialGradient(W*.72,H*.34,0,W*.72,H*.34,H*.75);const gc=mode=='zen'?'255,226,250':'255,244,214';gl.addColorStop(0,'rgba('+gc+','+(.22+.4*EN)+')');gl.addColorStop(1,'rgba('+gc+',0)');cx.fillStyle=gl;cx.fillRect(0,0,W,H);
  ridge(.1,2,H*.7,90,.0013);ridge(.22,3,H*.78,80,.002);ridge(.4,4,H*.88,70,.003);
  cx.fillStyle='rgba(255,255,255,.8)';cx.beginPath();
  for(let i=0;i<6;i++){const q=.06+i%3*.03,L=W+400,x=((i*430-cam.x*q+T*7)%L+L)%L-200,y=H*.08+(i*67%140)*H/700,r=18+i%3*8;
    circ(x,y,r);circ(x+r*1.1,y+4,r*.8);circ(x-r*1.1,y+6,r*.7)}
  cx.fill();
  for(const m of MOTES){const x=((m.x*W-cam.x*.12*(.4+m.z)+Math.sin(T*.4+m.s)*14)%W+W)%W,y=((m.y*H-T*(6+14*m.z))%H+H)%H;   // drifting light motes
    cx.globalAlpha=Math.min(1,(.25+.6*EN)*(.55+.45*Math.sin(T*1.4+m.s)));cx.fillStyle='#fffbe8';cx.beginPath();circ(x,y,1.2+2.2*m.z);cx.fill()}
  cx.globalAlpha=1;
  cx.setTransform(DPR*sc,0,0,DPR*sc,DPR*(W/2-cam.x*sc+(Math.random()-.5)*shake*2),DPR*(H/2-cam.y*sc+(Math.random()-.5)*shake*2));
  const x0=cam.x-W/2/sc-80,x1=cam.x+W/2/sc+80;
  terrain(x0,x1);decor(x0,x1,T);if(mode=='classic')for(const e of ENM)if(e.x>x0-80&&e.x<x1+80)drawEnemy(e,T);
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
    else{const c=curve(pw.t).c,q=pv(pw.t)*(stallT>0?.75:1),v=720+(q-720)*pb;trace(v,d,css(INK.map((x,i)=>x+(c[i]-x)*pb)),.45+.55*pb)}
  }
  cx.fillStyle='#fff';cx.strokeStyle='rgba(36,64,90,.45)';cx.lineWidth=1.5;cx.beginPath();circ(b.x,b.y,BR);cx.fill();cx.stroke();
  if(b.shield){cx.strokeStyle='rgba(127,214,255,.95)';cx.lineWidth=3;cx.beginPath();circ(b.x,b.y,15);cx.stroke()}
  if(b.frozen>0){cx.fillStyle='rgba(170,225,255,.65)';cx.fillRect(b.x-13,b.y-13,26,26)}
  if(stallT>0){cx.strokeStyle='#a45be6';cx.lineWidth=4;cx.beginPath();cx.arc(b.x,b.y,20,-1.5708,-1.5708+6.283*stallT/2);cx.stroke()}
  if(S=='aim'){cx.strokeStyle='rgba(36,64,90,.5)';cx.lineWidth=2;cx.beginPath();circ(b.x,b.y,15+5*PULSE);cx.stroke()}
  if(S=='fly'&&!b.on){const l=Math.hypot(tl.x,tl.y);if(l>.05)arrow({x:tl.x/l,y:tl.y/l},Math.min(1,l))}
  for(const f of FX){const k=1-f.l/f.m;cx.globalAlpha=k;                                    // hit effects
    if(f.ring){cx.strokeStyle=f.c;cx.lineWidth=f.w*k+1;cx.beginPath();cx.arc(f.x,f.y,f.r,0,6.3);cx.stroke()}
    else{cx.fillStyle=f.c;cx.beginPath();circ(f.x,f.y,f.r*(.4+k*.6));cx.fill()}}
  cx.globalAlpha=1;
  if(flash>.02){cx.setTransform(DPR,0,0,DPR,0,0);const g=cx.createLinearGradient(0,0,W,H);
    ['#ff5f6d','#ffc371','#fff56d','#6dff9b','#6dc8ff','#b58bff'].forEach((c,i)=>g.addColorStop(i/5,c));
    cx.globalAlpha=flash*.55;cx.fillStyle=g;cx.fillRect(0,0,W,H);cx.globalAlpha=1}
}

/* ---------- main loop ---------- */
newWorld();reset();toMenu();
let last=performance.now();
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;const b=ball;
  EN+=(energy()-EN)*Math.min(1,dt*6);PULSE=pulse();
  {const T=TR[want],E=MUS[want].end;if(E&&T.currentTime>=E)T.currentTime=0}                  // loop before the silent tail
  for(let i=FX.length-1;i>=0;i--){const f=FX[i];f.l+=dt;
    if(f.l>=f.m){FX.splice(i,1);continue}
    if(f.ring)f.r+=f.vr*dt*(1-f.l/f.m);else{f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=400*dt;f.vx*=Math.pow(.3,dt)}}
  shake*=Math.pow(.01,dt);flash*=Math.pow(.003,dt);
  const tg=(mode=='zen'?ZEN:THEMES)[(stage-1)%THEMES.length],kk=Math.min(1,dt*1.5);
  for(let i=0;i<8;i++)for(let c=0;c<3;c++)cur[i][c]+=(tg[i][c]-cur[i][c])*kk;
  if(S=='menu'){cam.x+=70*dt;cam.y+=(470-cam.y)*Math.min(1,dt*2)}
  else{
    $('speed').hidden=S!='fly';padEl.hidden=!(TOUCH&&S=='fly');
    if(S=='fly'){
      const ux=(keys.d?1:0)-(keys.a?1:0),uy=(keys.s?1:0)-(keys.w?1:0);        // steering: tilt builds for 1s, eases off when released
      tl.x+=cl(ux-tl.x,-dt*(ux?1:2),dt*(ux?1:2));tl.y+=cl(uy-tl.y,-dt*(uy?1:2),dt*(uy?1:2));
      if(!b.on){b.vx+=tl.x*45*dt;b.vy+=tl.y*110*dt}                         // steering only works in the air
      $('speed').textContent=Math.round(Math.hypot(b.vx,b.vy)*.08)+' km/h';
      if(b.mag>0){b.mag-=dt;b.vx+=900*dt}
      moon=Math.max(0,moon-dt);
      if(b.boom>0){b.boom-=dt;                                              // boomerang: wonky homing that gets very fast when lined up
        if(b.on)b.boom=0;else{const l=Math.hypot(tl.x,tl.y),d=l>.25?{x:tl.x/l,y:tl.y/l}:aimDir(),a=Math.atan2(b.vy,b.vx),da=((Math.atan2(d.y,d.x)-a+9.4248)%6.2832)-3.1416,w=(5+Math.sin(b.boom*11)*7)*dt;
          let sp=Math.hypot(b.vx,b.vy);sp=Math.abs(da)<.35?Math.min(2300,sp*Math.pow(2.2,dt)+300*dt):Math.max(650,sp*Math.pow(.6,dt));
          const na=a+cl(da,-w,w);b.vx=Math.cos(na)*sp;b.vy=Math.sin(na)*sp-gG()*.7*dt;
          FX.push({x:b.x,y:b.y,vx:0,vy:0,l:0,m:.5,c:'hsl('+(performance.now()/3%360|0)+',90%,60%)',r:5})}}
      const pd=slow>0?dt*.4:dt;slow=Math.max(0,slow-dt);
      if(b.frozen>0){b.frozen-=dt;b.vx=b.vy=0}else{b.on=null;for(let i=0;i<4;i++)sub(pd/4)}
      if(b.sfx){snd(b.sfx);b.sfx=0}
      if(b.drown){b.drown=0;fall('splash')}
      else if(b.y>1100)fall();
      else{b.still=b.on&&Math.hypot(b.vx,b.vy)<20?b.still+dt:0;if(b.still>.45)settle()}
    }
    if(S!='menu'&&b.x>=END(stage)){stage++;toast('stage '+stage,'gold');snd('stage');if(mode=='classic'&&(stage-1)%5==0)pend=true}
    if(S=='power'&&stallT>0){stallT-=dt;lock=aimDir();if(stallT<=0){stallT=0;S='fly';$('power').hidden=true}}
    if(S=='power'){
      pw.t+=pw.d*spd(pw.t)*dt;
      if(pw.t>=1){pw.t=1;pw.d=-1;pw.m=.9+Math.random()*.3}else if(pw.t<=0){pw.t=0;pw.d=1;pw.m=.9+Math.random()*.3}
      tier=tierAt(pw.t);pb=Math.min(1,pb+dt*5);curEl.style.left=pw.t*100+'%';tierEl.textContent=TIERS[tier].n;tierEl.style.color=css(curve(pw.t).c);
    }
    const k=Math.min(1,dt*3);cam.x+=(b.x+W/sc*.14-cam.x)*k;cam.y+=(b.y-50-cam.y)*k;
    const s0=stage==1?SX:END(stage-1),pc=cl((b.x-s0)/(END(stage)-s0),0,1),key=dist()+'|'+best+'|'+strokes+'|'+stage+'|'+Math.round(pc*300);
    if(key!=hudKey){hudKey=key;$('m').textContent=dist();$('best').textContent=best;$('st').textContent=strokes;$('stg').textContent=stage+(mode=='classic'?' (level '+lvl()+')':'');$('pf').style.width=pc*100+'%'}
  }
  while(gx<Math.max(cam.x,b.x)+W/sc+1200)feature();
  if(mode=='classic'){placeEnemies();enemyStep(dt);if(ENM.length>60)ENM=ENM.filter(e=>e.x>b.x-2500)}
  draw(now/1000);requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();
