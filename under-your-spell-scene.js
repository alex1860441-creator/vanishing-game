'use strict';
globalThis.BlueUnderYourSpell=(()=>{
 const length=1650,stoneX=1340;
 const assets=['spell-forest','spell-gravestone'];
 function draw(c,images,camera,time){
  c.fillStyle='#9985b6';c.fillRect(0,0,640,360);
  const forest=images['spell-forest'];
  if(forest){
   const top=145,height=forest.height-top;
   const w=680,overlap=90,period=w-overlap,shift=((camera*.14)%period+period)%period;
   for(let i=-2;i<5;i++){
    const x=i*period-shift;
    if(i===-2)c.drawImage(forest,0,top,forest.width,height,x,0,w,360);
    else{
     c.save();
     for(let part=0;part<18;part++){
      const sx=part*5;
      c.globalAlpha=(part+1)/18;
      c.drawImage(forest,sx/w*forest.width,top,5/w*forest.width,height,x+sx,0,5,360);
     }
     c.globalAlpha=1;
     c.drawImage(forest,overlap/w*forest.width,top,(w-overlap)/w*forest.width,height,x+overlap,0,w-overlap,360);
     c.restore();
    }
   }
  }
  const violet=c.createLinearGradient(0,0,0,310);
  violet.addColorStop(0,'#492a695c');violet.addColorStop(.6,'#63387535');violet.addColorStop(1,'#77518621');
  c.fillStyle=violet;c.fillRect(0,0,640,310);
  // The fog drifts independently of the painted trees.
  for(let i=-1;i<4;i++){
   const x=i*390-((time*17+camera*.05)%390);
   const haze=c.createRadialGradient(x+180,230,15,x+180,230,210);
   haze.addColorStop(0,'rgba(227,201,244,.35)');haze.addColorStop(1,'rgba(227,201,244,0)');
   c.fillStyle=haze;c.fillRect(x,115,390,210);
  }
  const ground=c.createLinearGradient(0,287,0,360);
  ground.addColorStop(0,'#24203200');ground.addColorStop(.45,'#31283b50');
  ground.addColorStop(1,'#171827df');
  c.fillStyle=ground;c.fillRect(0,287,640,73);
  const stone=images['spell-gravestone'],x=stoneX-camera;
  if(stone&&x>-160&&x<700){
   const glow=c.createRadialGradient(x+59,210,5,x+59,210,120);
   glow.addColorStop(0,'#e6d9ef45');glow.addColorStop(1,'#e6d9ef00');
   c.fillStyle=glow;c.fillRect(x-65,80,250,235);
   c.save();c.translate(x+59,310);c.scale(1,.18);
   const contact=c.createRadialGradient(0,0,3,0,0,67);
   contact.addColorStop(0,'#1b142eb6');contact.addColorStop(1,'#1b142e00');
   c.fillStyle=contact;c.fillRect(-67,-67,134,134);c.restore();
   c.drawImage(stone,x,139,118,172);
  }
 }
 return{length,stoneX,assets,draw};
})();
