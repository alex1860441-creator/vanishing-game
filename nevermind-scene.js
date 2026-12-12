'use strict';
// The keyboardist arrives from the mosaic, followed by four transformations.
globalThis.BlueNevermind=(()=>{
 const length=1530,centers=[270,575,880,1185];
 const assets=Array.from({length:5},(_,i)=>[`nevermind-member-${i+1}`,`nevermind-member-${i+1}-walk24`]).flat();
 const paint=[];
 const colors=['#ff70d0','#df2da7','#a41984','#690d59'];
 function reset(){paint.length=0}
 function inPortal(x){return centers.some(center=>Math.abs(x-center)<74)}
 function stepOff(from,to,time){
  const center=centers.find(column=>Math.abs(from-column)<74&&Math.abs(to-column)>=74);
  if(center===undefined)return;
  const side=Math.sign(to-from),edge=center+side*74;
  let seed=(edge*193+Math.round(time*120))>>>0;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const drops=Array.from({length:26},(_,i)=>({
   x:side*(i<5?-9-random()*41:-54+random()*114),
   lift:i<5?24+random()*58:9+random()*135,
   radius:i<5?8+random()*10:1.2+random()*4.3,
   delay:random()*.11,angle:random()*Math.PI,
   lobes:Array.from({length:9},()=>.73+random()*.35),
   color:colors[i%colors.length],
  }));
  while(paint.length&&(time-paint[0].time>1.1||paint.length>=6))paint.shift();
  paint.push({center,edge:edge-side*18,time,side,drops});
 }
 function drawPaint(c,camera,time){
  for(const {center,edge,side,time:started,drops} of paint){
   const age=time-started,x=edge-camera;
   if(age<0||age>1.05||x<-130||x>770)continue;
   c.save();
   c.beginPath();
   c.rect(center-camera-69,43,138,258);
   c.clip();
   const spread=1-Math.exp(-age*22);
   c.globalAlpha=Math.min(1,age*34)*Math.max(0,1-age/1.05);
   c.fillStyle='#b82d86';
   c.beginPath();c.ellipse(x+side*9*spread,298,Math.max(.1,29*spread),2.5,side*.03,0,Math.PI*2);c.fill();
   for(const drop of drops){
    const elapsed=age-drop.delay;
    if(elapsed<=0)continue;
    const travel=1-Math.exp(-elapsed*8);
    const cx=x+drop.x*travel,cy=Math.min(300,297-drop.lift*travel+elapsed*elapsed*132);
    const size=drop.radius*Math.min(1,elapsed*23);
    c.fillStyle=drop.color; c.beginPath();
    const outline=drop.lobes.map((lobe,i)=>{
     const a=drop.angle+i/drop.lobes.length*Math.PI*2;
     return [cx+Math.cos(a)*size*lobe,cy+Math.sin(a)*size*lobe*.63];
    });
    c.moveTo((outline.at(-1)[0]+outline[0][0])/2,(outline.at(-1)[1]+outline[0][1])/2);
    outline.forEach(([px,py],i)=>{
     const [nx,ny]=outline[(i+1)%outline.length];
     c.quadraticCurveTo(px,py,(px+nx)/2,(py+ny)/2);
    });
    c.closePath();c.fill();
   }
   c.restore();
  }
 }
 function memberAt(x){
  const passed=centers.filter(center=>x>=center+74).length;
  // Transform only on exiting a white column; its interior hides the player.
  return passed===0?4:passed-1;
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
  drawPaint(c,camera,time);
 }
 return{length,centers,assets,inPortal,memberAt,draw,stepOff,reset};
})();
