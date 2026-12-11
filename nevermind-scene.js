'use strict';
// Black void from Nevermind: five white portals, five band identities.
globalThis.BlueNevermind=(()=>{
 const length=2020,centers=[320,650,980,1310,1640];
 const assets=Array.from({length:5},(_,i)=>[`nevermind-member-${i+1}`,`nevermind-member-${i+1}-walk24`]).flat();
 function inPortal(x){return centers.some(center=>Math.abs(x-center)<74)}
 function memberAt(x){
  const passed=centers.filter(center=>x>=center+74).length;
  // Transform only on exiting a white column; its interior hides the player.
  return passed===0?-1:Math.min(4,passed-1);
 }
 function draw(c,images,camera,time,hero){
  const w=640,h=360;
  c.fillStyle='#000';c.fillRect(0,0,w,h);
  for(let i=0;i<centers.length;i++){
   const x=centers[i]-camera;if(x<-120||x>w+120)continue;
   const near=Math.max(0,1-Math.abs((hero?.x??-1000)-centers[i])/92);
   const pulse=.92+.045*Math.sin(time*2.8+i*2.2);
   c.save();
   c.shadowColor='#f8eaff';c.shadowBlur=20+near*25;
   const glow=c.createLinearGradient(x-69,0,x+69,0);
   glow.addColorStop(0,'#807a90');glow.addColorStop(.12,'#eeeaf0');glow.addColorStop(.52,'#fff');glow.addColorStop(.88,'#f6f1f7');glow.addColorStop(1,'#8a8296');
   c.globalAlpha=pulse;
   c.fillStyle=glow;c.fillRect(x-69,43,138,258);
   c.restore();
   c.fillStyle='#050505';c.fillRect(x-74,33,5,273);c.fillRect(x+69,33,5,273);
   c.fillStyle='#101010';c.fillRect(x-74,33,148,9);
   c.fillStyle='#8d8b91';c.fillRect(x-77,301,154,4);
   if(near>0){c.save();c.globalAlpha=near*.12;c.fillStyle='#fff';c.fillRect(x-90,30,180,280);c.restore()}
  }
  const underColumn=centers.some(center=>Math.abs((hero?.x??-1000)-center)<74);
  c.fillStyle=underColumn?'#f6f4fa':'#000';c.fillRect(0,307,w,53);
  // Reflections remain beneath every column after the entire floor changes.
  for(const center of centers){const x=center-camera;if(x<-80||x>w+80)continue;
   const reflection=c.createLinearGradient(0,309,0,340);reflection.addColorStop(0,'#fff3');reflection.addColorStop(1,'#fff0');
   c.fillStyle=reflection;c.fillRect(x-61,309,122,31);
  }
 }
 return{length,centers,assets,inPortal,memberAt,draw};
})();
