'use strict';
globalThis.BlueWinter=(()=>{
 const length=1980;
 const assets=['winter-masked-sitter-idle'];
 const exchangeX=980,exchangeDuration=2.25;
 let exchangeAt=-1;
 function reset(){exchangeAt=-1}
 function beginExchange(time){exchangeAt=time}

 function mirror(c,x,y,time,creature,opacity){
  c.save();c.translate(x,y);
  c.beginPath();c.roundRect(-43,-190,86,191,[37,37,3,3]);
  c.fillStyle='#69646a';c.fill();c.strokeStyle='#22213a';c.lineWidth=4;c.stroke();
  c.beginPath();c.roundRect(-34,-182,68,168,[30,30,3,3]);
  const glass=c.createLinearGradient(-30,-182,30,-12);
  glass.addColorStop(0,'#33354c');glass.addColorStop(.55,'#8d9cbe');glass.addColorStop(1,'#35435f');
  c.fillStyle=glass;c.fill();c.strokeStyle='#c1ac9f';c.lineWidth=1.5;c.stroke();
  c.save();c.clip();
  c.fillStyle='#a6bfda2a';c.beginPath();c.moveTo(-40,-55);c.lineTo(42,-159);c.lineTo(45,-140);c.lineTo(-38,-38);c.fill();
  c.fillStyle='#181d37a0';c.beginPath();c.moveTo(-24,-11);c.lineTo(-12,-163);c.lineTo(-7,-162);c.lineTo(-11,-11);c.fill();
  if(creature&&opacity>0){
   c.save();
   const h=126,w=h*creature.width/creature.height;
   c.globalAlpha=opacity*(.86+.1*Math.sin(time*2.1));
   c.drawImage(creature,-w/2,-145,w,h);
   c.globalAlpha=opacity*.14;c.fillStyle='#aec9fd';c.fillRect(-34,-172,68,156);
   c.restore();
  }
  c.globalAlpha=.35+.14*Math.sin(time*1.3);c.fillStyle='#e5eafa';c.fillRect(-2,-128,1,5);
  c.restore();
  c.strokeStyle='#aa9587';c.lineWidth=1.25;c.beginPath();
  c.moveTo(-39,-7);c.lineTo(-39,-148);c.quadraticCurveTo(-35,-183,0,-185);
  c.quadraticCurveTo(35,-183,39,-148);c.lineTo(39,-7);c.stroke();
  c.fillStyle='#433e50';c.fillRect(-48,-11,96,11);
  c.fillStyle='#8d7e80';c.fillRect(-47,-11,94,2);
  c.restore();
 }

 function heartScene(c,images,camera,time,hero){
  const x=exchangeX-camera;
  const age=exchangeAt<0?-1:time-exchangeAt;
  if(age<0){
   const sitter=images['winter-masked-sitter-idle'];
   if(!sitter||x<-180||x>730)return;
   c.save();c.translate(x+140,310);
   if((hero?.x??exchangeX)<exchangeX+90)c.scale(-1,1);
   c.drawImage(sitter,0,-108,119,108);c.restore();return;
  }
  if(age<exchangeDuration){
   const sheet=images['winter-heart-exchange6'];
   const frame=age<.36?0:age<.70?1:age<1.02?2:age<1.55?3:age<1.92?4:5;
   if(sheet)c.drawImage(sheet,frame*210,0,210,120,x-52,194,210,120);
   return;
  }
  const running=age-exchangeDuration;
  if(running>3.1)return;
  const sheet=images['winter-heart-flee4'],still=images['winter-heart-flee'];
  const runX=x+90+running*172;
  c.save();c.globalAlpha=Math.min(1,(3.1-running)*1.8);
  if(sheet)c.drawImage(sheet,Math.floor(running*11)%4*160,0,160,120,runX-76,194,160,120);
  else if(still)c.drawImage(still,runX-69,194-Math.abs(Math.sin(running*18))*2,136,120);
  c.restore();
 }

 function brambles(c,camera){
  for(const [i,x] of [206,357,514,817,1045,1233,1470,1690,1860].entries()){
   const px=x-camera;
   if(px < -36 || px > 676)continue;
   c.save();c.translate(px,308);c.scale(i%2?-1:1,1);
   c.strokeStyle='#343044';c.lineWidth=2;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(4,-21,16,-41);
   c.moveTo(2,-6);c.quadraticCurveTo(-8,-14,-16,-34);
   c.moveTo(6,-15);c.quadraticCurveTo(18,-20,25,-27);c.stroke();
   for(const [x,y,r] of [[13,-34,2],[15,-37,2],[-13,-28,2],[-17,-33,2],[20,-23,2],[23,-26,2.2]]){
    c.fillStyle='#713b56';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
   }
   c.restore();
  }
 }

 function fog(c,camera,time){
  const mist=c.createLinearGradient(0,243,0,332);
  mist.addColorStop(0,'#cde4f900');mist.addColorStop(.62,'#bcd6ef44');mist.addColorStop(1,'#a1c7e91b');
  c.fillStyle=mist;c.fillRect(0,243,640,89);
  for(let i=0;i<7;i++){
   const x=((i*179+time*(6+i%3)-camera*.4)%1020+1020)%1020-190,y=278+(i%4)*9;
   c.save();c.translate(x,y);c.scale(1,.19);
   const haze=c.createRadialGradient(0,0,12,0,0,118);
   haze.addColorStop(0,'#cbe4f143');haze.addColorStop(1,'#d7eafa00');
   c.fillStyle=haze;c.fillRect(-118,-118,236,236);c.restore();
  }
 }

 function snow(c,camera,time){
  for(let i=0;i<96;i++){
   const x=((i*173+Math.sin(i+time*.9)*16+time*(9+i%5)-camera*(.22+i%4*.13))%770+770)%770-65;
   const y=(i*53+time*(13+i%11))%337;
   c.fillStyle=i%4===0?'#e4f1ffc8':'#daedff73';
   c.beginPath();c.arc(x,y,.45+(i%5)*.22,0,Math.PI*2);c.fill();
  }
 }

 function draw(c,images,camera,time,hero){
  c.fillStyle='#11192b';c.fillRect(0,0,640,360);
  const bg=images['winter-panorama'];
  if(bg){
   const width=Math.max(640,360*bg.width/bg.height);
   const offset=Math.max(0,Math.min(1,camera/(length-640)))*(width-640);
   c.drawImage(bg,-offset,0,width,360);
  }
  const floor=c.createLinearGradient(0,302,0,360);
  floor.addColorStop(0,'#d0e3f000');floor.addColorStop(.17,'#c5dce8b5');floor.addColorStop(1,'#718ba8');
  c.fillStyle=floor;c.fillRect(0,302,640,58);
  for(let i=0;i<40;i++){
   const x=(Math.floor(camera/67)+i-5)*67-camera,y=319+(i*17)%33;
   c.strokeStyle='#e1eef241';c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+14,y-3,x+34,y);c.stroke();
  }
  brambles(c,camera);
  for(const x of [635,1778]){
   const px=x-camera;
   if(px>-53&&px<693){
    const distance=hero?Math.abs(hero.x+hero.w/2-x):Infinity;
    const fade=Math.max(0,Math.min(1,(152-distance)/86));
    mirror(c,px,309,time,images['mirror-creature'],fade*fade*(3-2*fade));
   }
  }
  heartScene(c,images,camera,time,hero);
  fog(c,camera,time);
  snow(c,camera,time);
 }
 return{length,assets,draw,reset,beginExchange,exchangeX,exchangeDuration};
})();
