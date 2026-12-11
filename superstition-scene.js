'use strict';
globalThis.BlueSuperstition=(()=>{
 const length=2400;
 const assets=['superstition-shore','superstition-clouds','superstition-cover-silhouettes'];
 let stormEnteredAt=-1;
 function reset(){stormEnteredAt=-1}
 function draw(c,images,camera,time,hero){
  c.fillStyle='#1d102b';c.fillRect(0,0,640,360);
  const shore=images['superstition-shore'];
  if(shore){const w=1080,shift=((camera*.16)%w+w)%w;
   for(let x=-shift-w;x<710;x+=w)c.drawImage(shore,x,0,w,360)}
  // Clouds live on their own moving layer, distinct from the cloudless sea plate.
  const clouds=images['superstition-clouds'];
  if(clouds){const w=1040,shift=((camera*.08-time*16)%(2*w)+2*w)%(2*w);
   c.save();c.globalAlpha=.8;
   for(let i=-2;i<4;i++){
    const x=i*w-shift;c.save();if(i%2){c.translate(x+w,0);c.scale(-1,1);c.drawImage(clouds,0,-18,w,218)}else c.drawImage(clouds,x,-18,w,218);c.restore();
   }
   c.globalAlpha=.23;const drift=((time*7+camera*.025)%w+w)%w;
   for(let i=-1;i<2;i++)c.drawImage(clouds,i*w-drift,-34,w,207);
   c.restore()}
  const distance=Math.abs((hero?.x??-1000)-1190),storm=Math.max(0,1-distance/340);
  if(storm<=.08)stormEnteredAt=-1;
  else if(stormEnteredAt<0)stormEnteredAt=time;
  const stormAge=stormEnteredAt<0?-1:time-stormEnteredAt;
  // A brief painted strike returns every three seconds while the storm lasts.
  const strikePhase=stormAge<.55?-1:(stormAge-.55)%3;
  const strike=strikePhase>=0&&strikePhase<.19?Math.sin(Math.PI*strikePhase/.19)*storm:0;
  if(strike>0){
   c.save();c.translate(1260-camera,0);c.globalAlpha=strike;
   c.lineJoin='round';c.lineCap='round';
   const bolt=()=>{c.beginPath();c.moveTo(13,-10);c.lineTo(2,33);c.lineTo(19,48);c.lineTo(-5,89);c.lineTo(8,107);c.lineTo(-18,150);c.lineTo(-10,178)};
   c.shadowColor='#c9d7ff';c.shadowBlur=23;c.strokeStyle='#adbcf3';c.lineWidth=10;bolt();c.stroke();
   c.shadowBlur=3;c.strokeStyle='#f7f2ff';c.lineWidth=2.5;bolt();c.stroke();
   c.beginPath();c.moveTo(-5,89);c.lineTo(-27,104);c.lineTo(-32,126);c.moveTo(8,107);c.lineTo(27,126);c.lineTo(19,142);c.stroke();
   c.restore();
   c.fillStyle=`rgba(213,206,242,${.075*strike})`;c.fillRect(0,0,640,310);
  }
  const figures=images['superstition-cover-silhouettes'];
  if(figures){const x=1110-camera;if(x>-190&&x<690){
   c.save();c.globalAlpha=.94;c.drawImage(figures,x,145.5,176,169);c.restore()}}
  const haze=c.createLinearGradient(0,245,0,315);
  haze.addColorStop(0,'#dbb9ec00');haze.addColorStop(.6,'#d9b6e024');haze.addColorStop(1,'#160c2500');
  c.fillStyle=haze;c.fillRect(0,245,640,70);
  const wetFloor=c.createLinearGradient(0,310,0,360);
  wetFloor.addColorStop(0,'#433252');wetFloor.addColorStop(.12,'#20182e');
  wetFloor.addColorStop(.57,'#1b1228');wetFloor.addColorStop(1,'#0d0a19');
  c.fillStyle=wetFloor;c.fillRect(0,310,640,50);
  c.fillStyle='#9a7ca2';c.fillRect(0,310,640,1);
  // Ground contact stays directly under each cover silhouette.
  const groupX=1110-camera;
  if(figures&&groupX>-190&&groupX<690){
   c.save();c.fillStyle='#0b0714a3';
   for(const offset of [35,83,136]){c.beginPath();c.ellipse(groupX+offset,311,13,2.2,0,0,Math.PI*2);c.fill()}
   c.restore();
  }
  if(storm>0){
   c.save();c.beginPath();c.rect(0,0,640,310);c.clip();
   for(let i=0;i<270;i++){
    const seed=(i*137.508+i*i*13.37)%997,depth=.45+(i%7)/10;
    const x=((seed*2.19+time*(155+depth*225))%710)-35;
    const y=((i*97.71+time*(270+depth*220))%338)-20;
    const length=(5+(i*17)%13)*depth;
    c.strokeStyle=`rgba(213,202,227,${(.12+depth*.19)*storm})`;
    c.lineWidth=depth<.8?.55:.8;
    c.beginPath();c.moveTo(x,y);c.lineTo(x-length*.3,y+length);c.stroke();
   }
   c.restore();
   c.save();c.beginPath();c.rect(0,307,640,15);c.clip();
   for(let i=0;i<86;i++){
    const life=((time*2.8+i*.6180339)%1+1)%1;
    const x=((i*137-camera*.35)%700+700)%700-30;
    const y=310+(i%4)*1.1,r=1.5+life*5.2;
    c.globalAlpha=storm*(1-life)*(.5+(i%3)*.15);
    c.strokeStyle='#e7d2f4';c.lineWidth=.7;
    c.beginPath();c.ellipse(x,y,r,2+life*2,0,Math.PI*1.08,Math.PI*1.92);c.stroke();
    if(life<.32){c.beginPath();c.moveTo(x,y-1);c.lineTo(x-1.5,y-3-life*7);c.moveTo(x+2,y-1);c.lineTo(x+3,y-2-life*5);c.stroke()}
   }
   c.restore();
  }
 }
 return{length,assets,draw,reset};
})();
