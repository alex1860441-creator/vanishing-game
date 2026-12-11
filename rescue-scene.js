'use strict';
globalThis.BlueRescue=(()=>{
 const X=1070,L=116,TABLE_X=422,CEILING=8,WALK_FRAMES=8;
 function create(){return{x:X,state:'hanging',knife:false,candleLit:true,candleBlowAt:-10,done:false,timer:0,footY:L,bodyX:X,velocity:0,twinX:0,escapeEdge:0}}
 function update(q,dt,time,p,camera,toast,burst){
  if(q.state==='hanging'){q.footY=L+Math.sin(time*1.65)*14;return}
  q.timer+=dt;
  if(q.state==='cutting'){
   if(q.timer>=.52){q.state='rising';q.timer=0;q.velocity=-15;burst(X,q.footY)}
  }else if(q.state==='rising'){
   q.velocity-=520*dt;q.footY+=q.velocity*dt;
   if(q.footY<=CEILING){q.footY=CEILING;q.state='thanks';q.timer=0;burst(X,CEILING+8)}
  }else if(q.state==='thanks'&&q.timer>.8){q.state='twin';q.timer=0;q.twinX=camera+690}
  else if(q.state==='twin'){q.twinX-=145*dt;if(q.twinX<=q.bodyX+43){q.twinX=q.bodyX+43;q.state='reunion';q.timer=0}}
  else if(q.state==='reunion'&&q.timer>.55){q.state='escape';q.timer=0}
  else if(q.state==='escape'){q.bodyX-=118*dt;q.twinX-=118*dt;if(Math.max(q.bodyX,q.twinX)<q.escapeEdge){q.state='gone';q.done=true;toast('The dolls are free. Their footsteps fade beyond the left wall.')}}
 }
 function tableInteract(q,p,time,toast,burst){
  if(Math.abs(p.x+p.w/2-TABLE_X)>72||!p.grounded||q.knife)return false;
  if(q.candleLit){q.candleLit=false;q.candleBlowAt=time;toast('The candle is out. A knife lies on the cloth. Press E again.');return true}
  q.knife=true;toast('Knife taken. Approach the hanging doll and press E.');burst(TABLE_X+35,251);return true;
 }
 function interact(q,p,camera,toast){
  if(q.state!=='hanging'||Math.abs(p.x+p.w/2-X)>82)return false;
  if(!q.knife){toast('Take the knife from the cake table.');return true}
  if(!p.grounded){toast('Stand on a platform to cut the rope.');return true}
  q.state='cutting';q.timer=0;q.velocity=0;q.escapeEdge=camera-80;p.face=X>p.x+p.w/2?1:-1;toast('The rope is cut. Gravity pulls upward here.');return true;
 }
 function doll(c,images,x,sole,time,walking=false,phase=0){
  const img=images['rescue-doll'],strip=images['doll-profile-walk'];
  if(!img)return;
  c.save();c.translate(x,sole);c.scale(1,-1);
  if(walking&&strip){
   const frame=Math.floor(phase)%WALK_FRAMES,w=strip.width/WALK_FRAMES;
   c.drawImage(strip,frame*w,0,w,strip.height,-24,-72,48,72);
  }else{
   c.drawImage(img,-22,-70,44,70);
   const blink=(time+x*.0017)%4.1;
   if(blink<.15){
    const shut=Math.min(1,blink/.045,(.15-blink)/.045);
    c.globalAlpha=Math.max(0,shut);
    for(const eyeX of [-7,7]){
     c.fillStyle='#d9d4d4';c.beginPath();c.ellipse(eyeX,-56.4,4.1,3.1,0,0,Math.PI*2);c.fill();
     c.strokeStyle='#32303c';c.lineWidth=.85;c.beginPath();c.moveTo(eyeX-3.3,-56.2);c.quadraticCurveTo(eyeX,-54.7,eyeX+3.3,-56.2);c.stroke();
    }
    c.globalAlpha=1;
   }
  }
  c.restore();
 }
 function draw(c,q,time,camera,images){
  // The separate cake sprite places the wick at the left side of the broad table.
  const flameX=414-camera,flameY=202;
  const age=time-q.candleBlowAt;
  if(q.candleLit||age<.55){
   const fade=q.candleLit?1:Math.max(0,1-age/.55),wobble=Math.sin(time*16)*2+(q.candleLit?0:age*12);
   c.save();c.globalAlpha=fade;c.shadowColor='#ffd69a';c.shadowBlur=14;
   const glow=c.createRadialGradient(flameX,flameY,1,flameX,flameY,27);
   glow.addColorStop(0,'#fbe3a37c');glow.addColorStop(1,'#fbe3a300');c.fillStyle=glow;c.fillRect(flameX-28,flameY-30,56,56);
   c.fillStyle='#f5a950';c.beginPath();c.moveTo(flameX,flameY+2);c.quadraticCurveTo(flameX-5+wobble,flameY-8,flameX+wobble,flameY-15);c.quadraticCurveTo(flameX+6+wobble,flameY-6,flameX+2,flameY+2);c.fill();
   c.fillStyle='#fff3c7';c.beginPath();c.ellipse(flameX,flameY-2,1.5,4,0,0,Math.PI*2);c.fill();c.restore();
  }
  if(!q.candleLit&&age>=0&&age<1.7){
   c.save();c.globalAlpha=(1-age/1.7)*.53;c.strokeStyle='#d4d7d3';c.lineWidth=1.2;
   for(let i=0;i<3;i++){const sx=flameX+Math.sin(age*3+i)*3,sy=flameY-4-age*17-i*5;c.beginPath();c.moveTo(sx,sy+8);c.quadraticCurveTo(sx-4,sy+3,sx+3,sy-4);c.stroke()}c.restore();
  }
  const knife=images['cake-knife'];
  if(!q.knife&&knife){
   c.save();c.translate(431-camera,235);c.rotate(.16);
   c.drawImage(knife,0,-6,51,13);
   const gleam=.6+.4*Math.sin(time*3.5);
   c.save();c.translate(12,-2);c.fillStyle=`rgba(255,247,218,${gleam})`;
   c.beginPath();c.moveTo(0,-5);c.quadraticCurveTo(.7,-.7,4,0);c.quadraticCurveTo(.7,.7,0,5);c.quadraticCurveTo(-.7,.7,-4,0);c.quadraticCurveTo(-.7,-.7,0,-5);c.fill();c.restore();
   c.restore();
  }
  if(q.state==='gone')return;
  if(q.state==='hanging'||q.state==='cutting'){
   c.beginPath();c.moveTo(X-camera,0);c.lineTo(X-camera,q.footY);
   c.strokeStyle='#e12c3c';c.shadowColor='#cf0b24';c.shadowBlur=4;c.lineWidth=2;c.stroke();c.shadowBlur=0;
   if(q.state==='cutting'&&q.timer>.24){
    c.strokeStyle='#101522';c.lineWidth=4;c.beginPath();c.moveTo(X-camera-2,q.footY-6);c.lineTo(X-camera+3,q.footY-6);c.stroke();
   }
   doll(c,images,X-camera,q.footY,time);
  }else{
   if(q.state==='rising'){
   c.beginPath();c.moveTo(X-camera,0);c.quadraticCurveTo(X-camera+4,22,X-camera+2,34);c.strokeStyle='#e12c3c';c.lineWidth=2;c.stroke();
   }
   const walking=q.state==='escape';doll(c,images,q.bodyX-camera,q.footY,time,walking,time*14);
   if(['twin','reunion','escape'].includes(q.state))doll(c,images,q.twinX-camera,CEILING,time,q.state!=='reunion',time*14+4);
   if(['thanks','twin','reunion'].includes(q.state)){
    const x=q.bodyX-camera+23,y=91;c.fillStyle='#dfe6df';c.strokeStyle='#162334';c.lineWidth=1.3;c.beginPath();c.roundRect(x,y,87,27,7);c.fill();c.stroke();c.beginPath();c.moveTo(x+9,y);c.lineTo(x+2,y-9);c.lineTo(x+22,y);c.fill();c.fillStyle='#1a2d40';c.font='12px Georgia,serif';c.textAlign='center';c.fillText('Thank you!',x+44,y+18);c.textAlign='start'
   }
  }
 }
 function drawCut(c,q,p,camera,images){
  if(q.state!=='cutting')return;
  const progress=Math.max(0,Math.min(1,q.timer/.52));
  if(progress>.4&&progress<.75){
   const strength=Math.sin((progress-.4)/.35*Math.PI);
   c.save();c.translate(X-camera,q.footY-6);c.strokeStyle=`rgba(245,222,229,${strength*.9})`;c.lineWidth=1.5;
   for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;c.beginPath();c.moveTo(Math.cos(a)*3,Math.sin(a)*3);c.lineTo(Math.cos(a)*11,Math.sin(a)*11);c.stroke()}
   c.restore();
  }
 }
 return{create,update,tableInteract,interact,draw,drawCut,tableX:TABLE_X};
})();
