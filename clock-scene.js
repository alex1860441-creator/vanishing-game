'use strict';
globalThis.BlueClock=(()=>{
 const length=1040,roman=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
 const hash=n=>{const x=Math.sin(n*127.1+18.73)*43758.5453;return x-Math.floor(x)};
 function hand(c,r,angle,reach,width,opacity,blur=0){
  c.save();c.rotate(angle);c.globalAlpha*=opacity;c.fillStyle='#08131e';
  c.shadowColor='#08131e';c.shadowBlur=blur;
  c.beginPath();c.moveTo(-width*.55,r*.14);
  c.quadraticCurveTo(-width*.45,-r*.16,-width*.28,-r*reach*.72);
  c.lineTo(-width*.12,-r*reach);c.quadraticCurveTo(0,-r*(reach+.035),width*.12,-r*reach);
  c.lineTo(width*.28,-r*reach*.72);c.quadraticCurveTo(width*.45,-r*.16,width*.55,r*.14);
  c.closePath();c.fill();c.shadowBlur=0;
  if(r>45){c.strokeStyle='#b8c9d2';c.lineWidth=Math.max(.8,width*.14);
   c.beginPath();c.ellipse(0,-r*reach*.57,Math.max(1.2,width*.16),Math.max(3,width*.36),0,0,Math.PI*2);c.stroke()}
  c.restore();
 }
 function face(c,x,y,r,time,speed=1,opacity=1,seed=0,turn=0){
  if(x+r<0||x-r>640||y+r<0||y-r>360)return;
  c.save();c.translate(x,y);c.rotate(turn);c.globalAlpha*=opacity;
  const paper=c.createRadialGradient(-r*.28,-r*.23,r*.08,0,0,r);
  paper.addColorStop(0,'#e0eaf0');paper.addColorStop(.58,'#bacbd6');
  paper.addColorStop(.9,'#9caebb');paper.addColorStop(1,'#6e8292');
  c.fillStyle=paper;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();
  c.save();c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.clip();
  // Fixed stains and worn printing, with no per-frame flicker.
  for(let i=0;i<Math.min(230,Math.max(18,Math.floor(r*.32)));i++){
   const a=hash(i+seed*317)*Math.PI*2,d=Math.sqrt(hash(i*3+seed*97+1))*r*.94;
   const size=Math.max(.35,r*(.0015+hash(i*7+seed*11)*.005));
   c.fillStyle=i%4===0?'#14283719':'#3046540e';c.beginPath();
   c.ellipse(Math.cos(a)*d,Math.sin(a)*d,size*(i%9===0?3:1),size,hash(i+13)*3,0,Math.PI*2);c.fill();
  }
  c.restore();
  for(const [radius,width,color]of [[.985,.008,'#213543'],[.962,.003,'#607787'],[.925,.0017,'#354c5c']]){
   c.strokeStyle=color;c.lineWidth=Math.max(.55,r*width);c.beginPath();c.arc(0,0,r*radius,0,Math.PI*2);c.stroke()}
  for(let i=0;i<60;i++){
   const a=i*Math.PI/30,long=i%5===0,from=r*(long?.902:.936),to=r*.956;
   c.strokeStyle=long?'#132332b8':'#42596a85';c.lineWidth=Math.max(.6,r*(long?.0032:.0012));
   c.beginPath();c.moveTo(Math.sin(a)*from,-Math.cos(a)*from);
   c.lineTo(Math.sin(a)*to,-Math.cos(a)*to);c.stroke();
  }
  if(r>=16){c.fillStyle='#0a1723';c.textAlign='center';c.textBaseline='middle';
   c.font=`bold ${Math.max(8,Math.round(r*.205))}px Georgia,serif`;
   for(let i=0;i<12;i++){const a=i*Math.PI/6;c.save();
    c.translate(Math.sin(a)*r*.75,-Math.cos(a)*r*.75);c.rotate(a);c.fillText(roman[i],0,0);c.restore()}
  }
  hand(c,r,.43+time*speed*.17,.63,Math.max(1.5,r*.032),.83,r>350?10:0);
  hand(c,r,-1.32-time*speed*.035,.44,Math.max(2,r*.047),.72,r>350?8:0);
  c.fillStyle='#0a1926';c.beginPath();c.arc(0,0,Math.max(1.2,r*.015),0,Math.PI*2);c.fill();c.restore();
 }
 function draw(c,images,camera,time){
  const footage=images['clock-footage-sheet'];
  if(footage){
   const phase=Math.floor(time*8)%46,frame=phase<24?phase:46-phase;
   c.drawImage(footage,(frame%6)*640,Math.floor(frame/6)*360,640,360,0,0,640,360);
   const floor=c.createLinearGradient(0,309,0,360);
   floor.addColorStop(0,'#1a2832');floor.addColorStop(1,'#0b121c');
   c.fillStyle=floor;c.fillRect(0,310,640,50);
   c.fillStyle='#a1adbb99';c.fillRect(0,309,640,1);
   return;
  }
  const base=c.createLinearGradient(0,0,0,360);
  base.addColorStop(0,'#8295a5');base.addColorStop(.38,'#d5e2ea');
  base.addColorStop(.75,'#b7cbd8');base.addColorStop(1,'#405769');
  c.fillStyle=base;c.fillRect(0,0,640,360);
  // One continuous dial winds inward, as in the opening of the video. Every
  // numeral and tick belongs to the same curve rather than to a separate disk.
  const x=270-camera*.10,y=171,spin=time*.13;
  const maxT=Math.PI*8.5,radius=t=>360-12.7*t;
  const point=(t,offset=0)=>{const a=t-Math.PI/2,r=radius(t)+offset;return[Math.cos(a)*r+t*1.1,Math.sin(a)*r]};
  c.save();c.translate(x,y);c.rotate(spin);
  c.beginPath();
  for(let j=0;j<=850;j++){
   const [px,py]=point(maxT*j/850);j?c.lineTo(px,py):c.moveTo(px,py);
  }
  c.strokeStyle='#bfceda';c.lineWidth=82;c.lineCap='round';c.lineJoin='round';c.stroke();
  for(const edge of [-40,40]){
   c.beginPath();for(let j=0;j<=850;j++){
    const [px,py]=point(maxT*j/850,edge);j?c.lineTo(px,py):c.moveTo(px,py);
   }
   c.strokeStyle=edge<0?'#40596b':'#122638';c.lineWidth=edge<0?1.2:2.6;c.stroke();
  }
  for(let revolution=0;revolution<5;revolution++)for(let i=0;i<12;i++){
   const t=(revolution*12+i)*Math.PI/6;if(t>maxT-.4)continue;
   const [px,py]=point(t+.08),size=Math.max(9,Math.min(69,radius(t)*.145));
   c.save();c.translate(px,py);c.rotate(t+spin*.05);
   c.fillStyle='#0c1a28';c.font=`bold ${Math.round(size)}px Georgia,serif`;
   c.textAlign='center';c.textBaseline='middle';c.fillText(roman[i],0,0);c.restore();
   for(let k=0;k<5;k++){
    const tickT=t+k*Math.PI/30;if(tickT>maxT)break;
    const a=tickT-Math.PI/2,rr=radius(tickT);
    c.strokeStyle='#2943559a';c.lineWidth=k===0?1.5:.7;c.beginPath();
    c.moveTo(Math.cos(a)*(rr+33)+tickT*1.1,Math.sin(a)*(rr+33));
    c.lineTo(Math.cos(a)*(rr+39)+tickT*1.1,Math.sin(a)*(rr+39));c.stroke();
   }
  }
  c.restore();
  c.save();c.translate(x,y);c.globalAlpha=.35;
  hand(c,400,.95+time*.07,.92,11,.8,10);c.restore();
  const shade=c.createRadialGradient(x,y,65,x,y,500);
  shade.addColorStop(0,'#0b172100');shade.addColorStop(1,'#06111c7a');
  c.fillStyle=shade;c.fillRect(0,0,640,360);
  const fog=c.createLinearGradient(0,232,0,330);
  fog.addColorStop(0,'#12212c00');fog.addColorStop(1,'#0a111acc');
  c.fillStyle=fog;c.fillRect(0,232,640,98);
  // A front-facing stage edge replaces the rectangular floor grid.
  const floor=c.createLinearGradient(0,309,0,360);
  floor.addColorStop(0,'#212d36');floor.addColorStop(.24,'#16232e');floor.addColorStop(1,'#0b121c');
  c.fillStyle=floor;c.fillRect(0,310,640,50);c.fillStyle='#a1adbb99';c.fillRect(0,309,640,1);
 }
 return{length,draw,face};
})();
