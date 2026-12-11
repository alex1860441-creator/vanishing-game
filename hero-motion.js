'use strict';
// Every pose is a complete painted character. No separate limbs are drawn.
globalThis.BlueHeroMotion=(()=>{
 const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
 const ease=v=>{const t=clamp(v,0,1);return t*t*t*(t*(t*6-15)+10)};
 function create(){return{phase:0,blend:0,run:0,speed:0,stairs:null,jumpStarted:-1,landUntil:-1}}
 function advance(a,dt,vx){
  a.speed=Math.abs(vx);
  a.blend=mix(a.blend,clamp(a.speed/30,0,1),1-Math.exp(-12*dt));
  a.run=mix(a.run,clamp((a.speed-145)/65,0,1),1-Math.exp(-8*dt));
  // The sprint sheet contains 24 complete painted poses in one cycle.
  if(a.speed>1)a.phase=(a.phase+TAU*a.speed/(a.run>.5?118:105)*dt)%TAU;
 }
 function stairs(t){
  const approach=.35;
  if(t<approach){
   const u=ease(t/approach),center=mix(46,70,u),baseline=mix(145,150,u);
   return{center,baseline,feet:[{x:center-4,y:baseline},{x:center+5,y:baseline}],phase:0,approach:true,done:false};
  }
  t-=approach;
  const duration=.26,end=16*duration,n=Math.min(15,Math.floor(t/duration)),u=clamp((t-n*duration)/duration,0,1),s=ease(u);
  const initial=[{x:68,y:150},{x:72,y:150}],feet=initial.map(p=>({...p}));
  for(let step=0;step<16;step++){
   const leg=step%2,target={x:70+(step+1)*8.5,y:150+(step+1)*10};
   if(step<n||t>=end)feet[leg]=target;
   else if(step===n){feet[leg]={x:mix(feet[leg].x,target.x,s),y:mix(feet[leg].y,target.y,s)-3*Math.sin(Math.PI*u)**2};break}
   else break;
  }
  let center=70+(n+s)*8.5,baseline=150+(n+s)*10;
  if(t>=end){const v=ease((t-end)/.3);feet[0]={x:mix(197.5,210,v),y:mix(300,310,v)-2*Math.sin(Math.PI*v)**2};feet[1]={x:206,y:310};center=mix(206,214,v);baseline=310;}
  return{center,baseline,feet,phase:Math.min(t/end,1)*16*Math.PI,done:t>=end+.3};
 }
 function sample(a,extra=0){const p={...a};if(a.speed>1)p.phase=(p.phase+TAU*a.speed/(a.run>.5?118:105)*extra)%TAU;return p}
 function frame(a){
  if(a.stairs)return Math.floor(a.stairs.phase/TAU*8)%8;
  if(a.idle8)return Math.floor((a.time||0)*4.4)%8;
  if(a.idle)return Math.floor((a.time||0)*2.2)%4;
  if(Number.isInteger(a.jumpIndex))return a.jumpIndex;
  if(a.blend<.16||a.speed<8)return 0;
  if(a.run24)return Math.floor((((a.phase/TAU)%1+1)%1)*24)%24;
  if(a.walk24)return Math.floor((((a.phase/TAU)%1+1)%1)*24)%24;
  const step=Math.floor((((a.phase/TAU)%1+1)%1)*6)%6;
  return (a.run>.52?6:0)+step;
 }
 function draw(c,sheet,a){
  if(!sheet||!sheet.complete)return;
  const index=frame(a),width=a.run24?160:96,height=112;
  c.drawImage(sheet,index*width,0,width,height,0,0,width,height);
 }
 return{create,advance,stairs,sample,frame,draw};
})();
