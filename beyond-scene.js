'use strict';
globalThis.BlueBeyond=(()=>{
 const length=2800;
 const assets=['beyond-procession'];
 function draw(c,images,camera,time,hero){
  const day=images['beyond-forest-day'],night=images['beyond-forest-evening'];
  c.fillStyle='#14222a';c.fillRect(0,0,640,360);
  if(day)c.drawImage(day,-camera,0,length,360);
  // The video moves from a foggy daytime procession into the blue evening.
  const dusk=Math.max(0,Math.min(1,((hero?.x??camera+320)-1250)/430));
  if(night&&dusk>0){c.save();c.globalAlpha=dusk;c.drawImage(night,-camera,0,length,360);c.restore()}
  const fog=c.createLinearGradient(0,205,0,313);
  fog.addColorStop(0,'#b4d5dd00');fog.addColorStop(.62,`rgba(146,181,194,${.15+dusk*.05})`);
  fog.addColorStop(1,'#6f91a209');c.fillStyle=fog;c.fillRect(0,190,640,125);
  for(let i=0;i<9;i++){
   const x=((i*193+time*(4+i%3)-camera*.27)%880+880)%880-120;
   c.fillStyle=`rgba(189,211,218,${.018+(i%3)*.009})`;
   c.beginPath();c.ellipse(x,251+i%3*16,70+i%4*18,7+i%2*3,0,0,Math.PI*2);c.fill();
  }
  const procession=images['beyond-procession'];
  if(procession){
   const height=110,x=790-camera+Math.sin(time*.45)*22,y=310-height+Math.sin(time*9)*1.5;
   const w=height*procession.width/procession.height;
   if(x<640&&x+w>0){c.fillStyle='#10171666';c.beginPath();c.ellipse(x+w*.5,309,w*.39,4,0,0,Math.PI*2);c.fill();c.drawImage(procession,x,y,w,height)}
  }
  if(dusk>.05){
   for(const point of [1960,2300,2610]){
    const x=point-camera;if(x< -100||x>740)continue;
    const g=c.createRadialGradient(x,226,0,x,226,75);
    g.addColorStop(0,`rgba(249,177,110,${.16*dusk})`);g.addColorStop(1,'#eb9b5700');
    c.fillStyle=g;c.fillRect(x-75,151,150,150);
   }
  }
  c.fillStyle='#11191cc7';c.fillRect(0,309,640,3);
  c.fillStyle='#172028cf';c.fillRect(0,312,640,48);
  for(let x=Math.floor(camera/43)*43;x<camera+685;x+=43){c.fillStyle='#73818a28';c.fillRect(x-camera+13,312+(x%3)*3,9,1)}
 }
 return{length,assets,draw};
})();
