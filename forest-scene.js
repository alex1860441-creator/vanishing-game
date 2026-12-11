'use strict';
globalThis.BlueForest=(()=>{
 const length=2300,platforms=[{x:430,y:273,w:100,h:12},{x:1040,y:255,w:110,h:12},{x:1790,y:274,w:96,h:12}];
 const figures=[{id:'forest-girl',x:405,w:65,h:168},{id:'forest-coat',x:890,w:84,h:183},{id:'forest-pair',x:1450,w:133,h:174},{id:'forest-swing',x:2010,w:170,h:199}];
 function draw(c,images,camera,time,hero){
  c.fillStyle='#49375d';c.fillRect(0,0,640,360);
  const bg=images['forest-panorama'];
  // Preserve the panorama's native proportions; distance produces parallax.
  if(bg){const width=360*bg.width/bg.height,offset=camera*(width-640)/(length-640);c.drawImage(bg,-offset,0,width,360)}
  const fog=c.createLinearGradient(0,210,0,325);fog.addColorStop(0,'#c3a5d300');fog.addColorStop(.65,'#d2b3df1c');fog.addColorStop(1,'#a387bd00');c.fillStyle=fog;c.fillRect(0,210,640,115);
  for(let i=0;i<48;i++){const x=((i*113-camera*.7+Math.sin(time*.25+i)*13)%2500+2500)%2500;if(x>660)continue;c.globalAlpha=.13+.12*Math.sin(time*.7+i);c.fillStyle='#efd5f5';c.beginPath();c.arc(x,40+(i*47)%250+Math.sin(time*.6+i)*3,.65+(i%3)*.22,0,Math.PI*2);c.fill()}c.globalAlpha=1;
  c.fillStyle='#151221';c.fillRect(0,310,640,50);c.strokeStyle='#65506f';c.lineWidth=1;c.beginPath();c.moveTo(0,310);for(let x=0;x<=640;x+=8)c.lineTo(x,309+Math.sin((x+camera)*.13)*1.2);c.stroke();
  for(const p of platforms){const x=p.x-camera;c.fillStyle='#251d31';c.beginPath();c.moveTo(x+p.w*.44,p.y+6);c.lineTo(x+p.w*.55,p.y+6);c.lineTo(x+p.w*.57,304);c.lineTo(x+p.w*.7,310);c.lineTo(x+p.w*.32,310);c.lineTo(x+p.w*.45,302);c.closePath();c.fill();c.beginPath();c.moveTo(x-4,p.y+4);c.quadraticCurveTo(x+p.w*.5,p.y-6,x+p.w+4,p.y+2);c.lineTo(x+p.w-6,p.y+12);c.lineTo(x+7,p.y+10);c.closePath();c.fill();c.strokeStyle='#756080';c.beginPath();c.moveTo(x,p.y);c.lineTo(x+p.w,p.y);c.moveTo(x+p.w*.5,p.y+10);c.lineTo(x+p.w*.52,303);c.stroke()}
  for(const [i,f] of figures.entries()){
   const im=images[f.id];
   if(!im)continue;
   const center=f.x+f.w/2;
   const gap=hero?Math.max(0,Math.abs(hero.x+hero.w/2-center)-f.w/2):Infinity;
   const fade=Math.max(0,Math.min(1,(gap-20)/80));
   if(fade===0)continue;
   c.save();
   c.globalAlpha*=fade*fade*(3-2*fade);
   c.translate(center-camera,310);
   c.rotate(Math.sin(time*.55+i*1.7)*.006);
   c.scale(1+Math.sin(time*.65+i)*.002,1+Math.sin(time*.8+i)*.004);
   c.drawImage(im,-f.w/2,-f.h,f.w,f.h);
   c.restore();
  }
 }
 return{length,platforms,figures,draw};
})();
