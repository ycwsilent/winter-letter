'use strict';
const $=s=>document.querySelector(s),main=$('main'),cv=$('canvas'),ctx=cv.getContext('2d'),track=$('audio'),globe=$('#globe'),hold=$('#hold'),music=$('#music'),words=$('#words');
const {sin,cos,PI,sqrt,min,max,pow,random:r}=Math, tau=PI*2, mix=(x,y,a)=>x+(y-x)*a;
const smooth=(a,b,x)=>{const q=min(1,max(0,(x-a)/(b-a)));return q*q*(3-2*q)};
const windowAt=(t,a,b,d=1)=>smooth(a,a+d,t)*(1-smooth(b-d,b,t));
let w,h,X,Y,S,G,GY,scale,clock=0,t=-1,elapsed=0,mode=0,paused=false,off=false,last=0,turn=0,drag=null,shots=[],cue=0;
function resize(){
 w=main.clientWidth;h=main.clientHeight;X=w/2;Y=.43*h;S=min(w*1.08,h*.625);G=globe.offsetWidth;GY=globe.offsetTop;
 scale=Math.min(2,window.devicePixelRatio||1,Math.sqrt(3000000/(w*h)));
 cv.width=Math.round(w*scale);cv.height=Math.round(h*scale);ctx.setTransform(scale,0,0,scale,0,0);
}
resize();window.addEventListener('resize',resize);
function show(el,v){el.style.opacity=v;el.style.visibility=v>.002?'visible':'hidden'}
function sound(){
 track.muted=off;
 music.setAttribute('aria-pressed',String(!off));music.setAttribute('aria-label',off?'开启音乐':'关闭音乐');
}
function play(){
 if(mode!==1||paused)return;
 if(Math.abs(track.currentTime-t)>.25)try{track.currentTime=t}catch(e){}
 const p=track.play();if(p)p.catch(e=>{if(e.name!=='AbortError'&&mode===1){off=true;sound()}});
}
function stopToggle(){
 if(mode!==1)return;
 paused=!paused;
 hold.setAttribute('aria-label',paused?'继续播放':'暂停');
 hold.querySelector('path').setAttribute('d',paused?'M6 3l14 9-14 9z':'M6 4h4v16H6zm8 0h4v16h-4z');
 if(paused)track.pause();else{last=performance.now();play()}
}
function start(){
 if(mode===1&&t<51.6)return; if(paused)stopToggle();
 t=0;elapsed=0;turn=0;cue=0;shots=[];mode=1;last=performance.now();main.className='playing';
 try{track.currentTime=0}catch(e){}
 sound();play();show($('#again'),0);show($('#end'),0);
}
$('#start').onclick=globe.onclick=$('#replay').onclick=start;
hold.onclick=stopToggle;music.onclick=()=>{off=!off;sound();if(!off&&track.paused)play()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode===1&&!paused)stopToggle()});
cv.onpointerdown=e=>{if(paused)return;drag={x:e.clientX,y:e.clientY,rot:turn};cv.setPointerCapture(e.pointerId)};
cv.onpointermove=e=>{if(drag)turn=drag.rot+(e.clientX-drag.x)*5/S};
cv.onpointercancel=()=>drag=null;
cv.onpointerup=e=>{if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<13)burst(e.clientX,e.clientY,0.24+r()*.14,Math.floor(r()*4));drag=null};
const palette=['255,175,58','145,205,255','255,99,134','233,211,255','108,255,207'];
function sprite(rgb,soft){
 const c=document.createElement('canvas');c.width=c.height=64;let p=c.getContext('2d'),g=p.createRadialGradient(32,32,0,32,32,32);
 g.addColorStop(0,soft?'rgba('+rgb+',1)':'#fffde6');g.addColorStop(.13,'rgba('+rgb+','+(soft?.83:.97)+')');g.addColorStop(.34,'rgba('+rgb+','+(soft?.55:.26)+')');g.addColorStop(.7,'rgba('+rgb+','+(soft?.1:.045)+')');g.addColorStop(1,'rgba('+rgb+',0)');
 p.fillStyle=g;p.fillRect(0,0,64,64);return c
}
const lights=palette.map(rgb=>sprite(rgb,false)),haze=palette.map(rgb=>sprite(rgb,true)),white=sprite('235,247,255',true);
function dot(x,y,rad,a,col=0,img=lights){
 if(a<=.008||rad<=0)return;ctx.globalAlpha=min(1,a);ctx.drawImage(img[col],x-rad,y-rad,rad*2,rad*2)
}
function shine(x,y,s,a,c=0){
 dot(x,y,s*1.6,a*.38,c,haze);dot(x,y,s*.66,a,c);
 ctx.globalAlpha=min(1,a);ctx.fillStyle='#fff7d7';ctx.beginPath();
 ctx.moveTo(x-s*.75,y);ctx.quadraticCurveTo(x,y,x,y-s);ctx.quadraticCurveTo(x,y,x+s*.75,y);ctx.quadraticCurveTo(x,y,x,y+s);ctx.quadraticCurveTo(x,y,x-s*.75,y);ctx.fill()
}
const list=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const flakes=list(270,()=>[r(),r(),r(),r()*tau]),sky=list(92,()=>[r(),r()*.68,r(),r()*tau]);
function weather(){
 ctx.globalCompositeOperation='lighter';
 for(const [x,y,z,q] of sky){
  const a=.33+.28*sin(q+clock*1.4);
  if(z>.92)shine(x*w,y*h,z*7,a,1);else dot(x*w,y*h,1+z*3,a,1)
 }
 let count=min(270,75+Math.floor(w*h/5100));
 for(let i=0;i<count;i++){
  const [x,y,z,q]=flakes[i], depth=z*z*z;
  const fy=((y+clock*(.014+.041*depth))%1)*(h+40)-20,fx=((x*w+22*sin(clock*.45+q)+clock*(2+7*z)+w+40)%(w+40))-20;
  const sz=(1+depth*(z>.966?9:3.6))*min(1.12,h/740);
  ctx.globalAlpha=(z>.966?.24:.62)*(.83+.16*cos(q+clock*1.8));
  ctx.drawImage(white,fx-sz,fy-sz,sz*2,sz*2)
 }
}
function globeScene(){
 const exit=smooth(.45,2.9,t),alpha=1-smooth(1.2,2.85,t);
 show($('#intro'),1-smooth(0,1,t));show($('#opening'),1-smooth(0,.73,t));show(globe,alpha);
 if(!alpha)return;
 let k=1+.65*exit;
 globe.style.transform='translate(-50%,-50%) scale('+k+')';
 let y=GY-G*k*.408;
 shine(X,y,G*(.066+.012*sin(3*clock)+.38*exit),alpha*(.78+.18*cos(clock*3)));
 for(let i=0;i<50;i++){
  const [x,v,q]=sky[i],yy=(v*1.39+.09*clock)%1;
  const px=X+G*k*(x-.5)*.69,py=GY+G*k*(yy*.64-.43);
  if((x-.5)**2+(yy-.5)**2>.238)continue;
  const a=alpha*pow(.5+.5*cos(i+clock*2),3);
  if(i%4===0)shine(px,py,G*k*.014,a);else dot(px,py,G*k*.01,a,0)
 }
 dot(X,GY,G*2*exit,alpha*exit*.84,0,haze)
}
// Sixfold dendrites, staggered boughs and a parametric heart share the same stars.
const points=list(w<650?2550:3950,i=>{
 const a=Math.floor(r()*6)*PI/3,l=r(),k=Math.floor(r()*4),branch=r()<.45?0:r()*(.23-.033*k),side=r()>.5?1:-1;
 const u=(branch?.24+k*.18+branch*.53:l),v=branch*side*.85;
 const fx=(u*cos(a)-v*sin(a))*.385+(r()-.5)*.009,fy=(u*sin(a)+v*cos(a))*.385+(r()-.5)*.009;
 let ribbon=i%5===0,b=ribbon?r():pow(r(),.69),layer=(b*8)%1;
 let radius=(.025+.318*b)*(ribbon?1.045:(.54+layer*.51)*(.64+.36*r()));
 let angle=ribbon?b*10.8*PI+(r()-.5)*.23:r()*tau;
 const p=r()*tau,deep=tau*r(),edge=.95-.72*pow(r(),3);
 const hx=sin(p)**3*.37*edge,hy=-(13*cos(p)-5*cos(2*p)-2*cos(3*p)-cos(4*p)+2.4)*.023*edge;
 return {fx,fy,b,radius,angle,hx,hy,hz:sin(deep)*sqrt(1-edge)*.214,ribbon,q:r(),a:r()*tau,v:r(),z:r(),c:ribbon?0:r()<.11?2:r()<.29?1:0}
});
function star(x,y,size,a){
 if(a<=0)return;
 dot(x,y,size*4,a*.62,0,haze);shine(x,y,size*1.6,a*.42);
 ctx.save();ctx.translate(x,y);ctx.globalAlpha=a;
 for(let i=0;i<10;i++){
  const l=i*PI/5-PI/2,n=l+PI/5;
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(cos(l)*size*(i%2?.44:1),sin(l)*size*(i%2?.44:1));ctx.lineTo(cos(n)*size*(i%2?1:.44),sin(n)*size*(i%2?1:.44));ctx.closePath();ctx.fillStyle=i%2?'#fff7c8':'#ffbe42';ctx.fill()
 }ctx.restore()
}
function sculpture(){
 if(t<1.2||t>42.4)return;
 let rot=t*.29+turn,bloom=smooth(1.2,4.7,t),scatter=smooth(7.7,10,t),fracture=smooth(26.6,29.7,t),dissolve=smooth(38.3,42.4,t);
 let shineTree=windowAt(t,13.5,28,2),heart=windowAt(t,30,41,2);
 const th=sin(t*.72)*.20,beat=1+.046*pow(.5+.5*cos((t-31.5)*tau/1.5),4);
 const unit=S/530,af=.21*t+turn,sf=sin(af),cf=cos(af);
 dot(X,Y,S*.64,.19*bloom*(1-dissolve),t<12?1:t<29?0:2,haze);
 for(let i=0;i<points.length;i++){
  const p=points[i],q=p.q;
  let grow=smooth(1.25+q*1.8,4.5+q*1.5,t),tree=smooth(9+(1-p.b)*4.5+q,12.4+(1-p.b)*4.4+q,t);
  let love=smooth(27+q*2.5,31.1+q*2.3,t),vortex=p.a+rot*.87+(1-tree)*2,b=(1-grow)*(.6+p.v)+scatter*(1-tree)*(.35+p.v*.74)+fracture*(1-love)*(.45+p.v*.65);
  let x=(p.fx*cf-p.fy*sf)*cos(.38*sin(t*.87)),y=p.fx*sf+p.fy*cf;
  let ang=p.angle+rot,depth=cos(ang)*p.radius;
  x=mix(x,p.radius*sin(ang),tree);y=mix(y,(p.b-.5)*.88+.035+depth*.122,tree);
  x=mix(x,(p.hx*cos(th)+p.hz*sin(th))*beat,love);y=mix(y,p.hy*beat,love);
  x+=b*cos(vortex)+dissolve*.72*cos(p.a);y+=b*sin(vortex)*.8+dissolve*(.98*p.v+.4*sin(p.a));
  let z=mix(depth,p.hz,love)*tree,proj=1/(1-.36*z);
  let px=X+S*x*proj,py=Y+S*y*proj;
  let a=bloom*(1-dissolve)*(.52+.48*sin(t*(1.6+p.v)+p.a)**2)*(.69+z*1.1)*(.85+q*.3);
  let col=tree<.5?(p.z<.16?3:1):love<.5?p.c:p.z<.55?2:p.z<.83?0:3;
  let size=(1.85+5.15*p.z*p.z)*proj*unit;
  if(p.ribbon&&tree>.6&&love<.4){size*=1.35;a*=1.35}
  if(i%43===0)shine(px,py,size*1.95,a,col);
  else dot(px,py,size,a,col)
 }
 const tip=Y-S*.447;
 if(t>13&&t<19){
  for(let j=0;j<95;j++){
   let k=smooth(13,18,t-j*.009),ang=k*tau*3.5+rot,x=X+cos(ang)*(.4-.4*k)*S,y=tip+(1-k)*S*.925+sin(ang)*S*.035;
   if(j===0)shine(x,y,S*.053,windowAt(t,13,19,.65));else dot(x,y,S*.016*(1-j/105),.85*(1-j/95),0)
  }
 }
 star(X,tip,S*(.058+.003*cos(t*3)+.037*windowAt(t,17.55,18.9,.61)),windowAt(t,17.45,27.65,.73));
 if(shineTree||heart){
  ctx.save();ctx.translate(X,Y+S*.54);ctx.scale(1,.11);
  dot(0,0,S*.5,shineTree*.74,0,haze);dot(0,0,S*.4,heart*.5,2,haze);ctx.restore()
 }
}
const schedule=[[38.95,.26,.26,.31,0],[39.6,.76,.34,.26,3],[40.5,.53,.23,.33,2],[41.25,.17,.41,.24,1],[41.9,.86,.22,.27,0],[42.7,.4,.34,.31,0],[43.3,.7,.3,.25,2],[44.2,.25,.26,.32,3],[45,.49,.21,.36,0],[46.5,.88,.42,.26,2],[47,.12,.44,.21,0],[49.5,.84,.55,.2,0],[49.65,.16,.55,.2,0]];
function burst(x,y,radius,col,delay=0){
 if(shots.length>=9)shots.shift();
 shots.push({x,y,radius:radius*S,col,start:clock+delay,seeds:list(86,i=>{let a=tau*(i/86+r()*.009),d=sqrt(1-r()**2)*(.82+.24*r());return [cos(a)*d,sin(a)*d,r(),r()]})})
}
function fireworks(){
 while(cue<schedule.length&&t>=schedule[cue][0]-.9){
  const [time,u,v,rad,col]=schedule[cue++];burst(w*u,h*v,rad,col,time-t)
 }
 shots=shots.filter(s=>clock-s.start<2.8);
 for(let s of shots){
  const u=clock-s.start,{x,y,radius:R,col}=s;
  if(u<0){
   for(let j=0;j<32;j++){
    let f=1-smooth(-1,.02,u-j*.009);
    dot(x+sin(f*3)*S*.04,y+f*(.74*h-y),S*(.014-j*.0003),.94-j*.029,0);
   }continue
  }
  dot(x,y,R*(.4+u),max(0,.89-1.8*u),col,haze);
  for(let [dx,dy,z,q] of s.seeds){
   let a=1-smooth(.48+z*.5,1.55+z*1.21,u);if(a<.02)continue;
   for(let j=0;j<8;j++){
    let v=max(0,u-j*.026),d=R*(1-Math.exp(-v*2.52));
    dot(x+dx*d,y+dy*d+v*v*R*.13,(j===0?4+q*4:4-j*.32)*S/510,a*(1-j*.12)*(.78+.22*cos(z*21+u*18)),q>.8?0:col)
   }
  }
 }
}
const lines=[
 [2.1,7.1,'不知道你那里，下雪了没有。'],
 [7.35,12.8,'我偷偷攒了一场雪，送给你。'],
 [13.1,18.95,'又向夜空借了几颗星星。'],
 [19.1,24.4,'瞧，整棵树都亮了。'],
 [24.55,27.8,'左右滑动，转一转圣诞树',true],
 [28.4,33.55,'本来只想说一句圣诞快乐。'],
 [33.8,38.86,'可我好像，还有一点贪心。'],
 [40.1,45.55,'轻触夜空，放一朵烟花',true]
];
function frame(ms){
 requestAnimationFrame(frame);
 if(paused){last=ms;return}
 if(ms-last<1000/48)return;
 const dt=Math.min(.25,(ms-last)/1000);clock+=dt;last=ms;
 if(mode===1){
  elapsed+=dt;
  t=elapsed;
  if(!track.paused&&track.currentTime>0&&Math.abs(t-track.currentTime)>.22){
   if(track.readyState>=3&&Math.abs(t-track.currentTime)<1.2)t=elapsed=track.currentTime;
   else if(track.readyState>=3&&elapsed<53.8)track.currentTime=t;
  }
  if(t>=54||track.ended){mode=2;t=54;main.className='done';track.pause()}
  $('#meter').style.transform='scaleX('+(mode===2?0:t/54)+')';
 }
 ctx.clearRect(0,0,w,h);weather();globeScene();
 if(!mode)return;
 const cam=windowAt(t,0,46.2,5);
 $('#lake').style.transform='scale('+(1+.115*cam+.04*windowAt(t,8,36,9))+')';
 $('#lake').style.opacity=1-.59*cam;
 sculpture();fireworks();
 const line=lines.find(([a,b])=>t>=a&&t<b);
 if(line){
  const [a,b,label,small]=line,alpha=windowAt(t,a,b,.79);
  if(words.textContent!==label){words.textContent=label;words.style.fontSize=small?'15px':'';words.style.color=small?'#f7dcac':''}
  show(words,alpha);words.style.transform='translateY('+(1-alpha)*10+'px)'
 }else show(words,0);
 show($('#end'),smooth(45.8,48.4,t));$('#end p').style.opacity=smooth(48,50.6,t);
 show($('#again'),smooth(51.6,53.6,t));
}
requestAnimationFrame(frame);
