'use strict';
globalThis.BlueCave=(()=>{
 const length=1880;
 function draw(c,images,camera,time){
  c.fillStyle='#211b2d';c.fillRect(0,0,640,360);
  const panorama=images['cave-panorama'];
  // Extend the painted exit beyond the seam so the incoming forest can fade over it.
  if(panorama)c.drawImage(panorama,-camera,0,length+160,360);
  const shade=c.createLinearGradient(0,0,640,0);shade.addColorStop(0,'#0f0a1a17');shade.addColorStop(1,'#3f2d5319');c.fillStyle=shade;c.fillRect(0,0,640,360);
  for(let i=0;i<24;i++){
   const x=((i*139+time*(6+i%5)-camera*.34)%760+760)%760-60,y=42+i*47%235;
   c.fillStyle=`rgba(224,208,242,${.08+(i%3)*.025})`;c.beginPath();c.arc(x,y,1+i%2,0,Math.PI*2);c.fill();
  }
  // Receding light grows as the player approaches the mouth of the cave.
  const exit=length-camera-74;
  if(exit<720){const glow=c.createRadialGradient(exit,148,5,exit,148,Math.max(100,520-exit*.17));glow.addColorStop(0,'#ffffffdb');glow.addColorStop(.27,'#f1e7ff83');glow.addColorStop(1,'#f3e1ff00');c.fillStyle=glow;c.fillRect(Math.max(0,exit-520),0,640,360)}
  c.fillStyle='#100f1dc4';c.fillRect(0,309,640,3);
  c.fillStyle='#171629aa';c.fillRect(0,311,640,49);
  for(let x=Math.floor(camera/74)*74;x<camera+710;x+=74){c.strokeStyle='#8a789834';c.lineWidth=1;c.beginPath();c.moveTo(x-camera,319);c.lineTo(x-camera+16,358);c.stroke()}
 }
 return{length,draw};
})();
