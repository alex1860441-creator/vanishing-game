'use strict';
globalThis.BlueClassroom=(()=>{
 const length=2420;
 const catalog=[
  ['flip-desk','Lift-top desk'],['wide-chair','Wide-back chair'],
  ['lockers','Closed lockers'],['open-locker','Open locker'],
  ['school-door','Classroom door'],['fluorescent','Fluorescent light'],
  ['slatted-window','Window with blinds'],
  ['clipboard','Photo clipboard'],['open-notebook','Open notebook'],
  ['guitar','Electric guitar'],['bass','Bass guitar'],['microphone','Microphone stand'],
  ['kick','Kick drum'],['cymbal','Cymbal stand'],['floor-tom','Floor tom'],
  ['snare','Snare drum'],['amplifier','Guitar amp'],['cable','Coiled cable'],
  ['smile-mask','Smiling mask']
 ];
 const assets=['class-desk','class-chair','class-projector','class-cabinet','class-mannequin','class-books','class-homework','class-hallway-lockers','class-masked-companion-walk8','class-masked-companion-sitting6',
  ...catalog.map(([id])=>'class-'+id),
  ...Array.from({length:5},(_,i)=>[`class-doll-${i+1}-body`,`class-doll-${i+1}-head`]).flat()];
 const props=[
  ['lockers',47,310,163],['open-locker',173,310,143],['school-door',268,310,192],
  ['clipboard',421,193,40],['cabinet',395,310,86],['books',490,310,15],
  ['wide-chair',514,309,56],['flip-desk',555,310,72],['open-notebook',583,243,13],
  ['desk',777,310,72],['chair',731,309,56],['projector',942,310,105],
  ['slatted-window',915,209,117],['fluorescent',817,64,25],
  ['amplifier',1776,310,53],['guitar',1860,310,107],['bass',1937,310,122],
  ['cymbal',2015,307,108],['kick',2044,310,66],['floor-tom',2122,308,62],
  ['snare',2177,305,56],['microphone',2248,310,122],['cable',2210,310,15],['smile-mask',2351,216,48]
 ];
 const dolls=[
  {id:1,x:1026,base:310,h:126},{id:2,x:1108,base:310,h:126},{id:3,x:1190,base:310,h:126},
  {id:4,x:1272,base:310,h:126},{id:5,x:1354,base:310,h:126}
 ];
 let blindsClosingAt=-1,helpedAt=-1,partedAt=-1,lastHeroX=-1,lastHeroTime=-1,companionX=1593,lastCompanionTime=-1;
 function reset(){blindsClosingAt=-1;helpedAt=-1;partedAt=-1;lastHeroX=-1;lastHeroTime=-1;companionX=1593;lastCompanionTime=-1}
 const canHelp=heroX=>helpedAt<0&&Math.abs(heroX-1630)<=95;
 function interact(heroX,time){
  if(!canHelp(heroX))return false;
  helpedAt=time;return true;
 }

 function companion(c,images,camera,time,hero,moving){
  if(helpedAt<0){
   const sitting=images['class-masked-companion-sitting6'];
   if(sitting){
    // Six quiet beats: breathe, look up, blink, settle. The fixed source crop
    // and destination baseline keep her shoes planted on the corridor floor.
    const beat=(time*1.3)%6;
    const frame=Math.floor(beat);
    c.drawImage(sitting,frame*362,100,362,530,1553-camera,222,86,88);
   }
   return;
  }
  const girl=images['class-masked-companion-walk8'];
  if(!girl)return;
  const lifting=Math.min(1,(time-helpedAt)/.65);
  const h=105,w=h*120/220;
  const direction=(hero?.vx??0)<-8?-1:(hero?.vx??0)>8?1:(hero?.face??1);
  const targetX=direction>0?(hero?.x??1630)-w-17:(hero?.x??1630)+(hero?.w??30)+17;
  const dt=lastCompanionTime<0?0:Math.max(0,Math.min(.5,time-lastCompanionTime));
  lastCompanionTime=time;
  if(partedAt<0&&lifting>=1){
   const delta=targetX-companionX,step=Math.min(Math.abs(delta),dt*460);
   companionX+=Math.sign(delta)*step;
  }
  const x=(partedAt>=0?2105:companionX)-camera;
  const walking=partedAt<0&&lifting>=1&&(moving||Math.abs(targetX-companionX)>2);
  const frame=walking?Math.floor(time*10)%8:2;
  c.save();c.translate(x+w/2,0);c.scale(direction,1);
  c.drawImage(girl,frame*120,0,120,220,-w/2,310-h,w,h);
  c.restore();
  if(walking&&Math.abs(targetX-companionX)<38){
   // The companion's near hand stays linked to the heroine's hand.
   const handX=x+w*(direction>0?.78:.22),heroHand=(hero?.x??0)-camera+(direction>0?19:5);
   c.strokeStyle='#b7a49b';c.lineWidth=2;c.beginPath();
   c.moveTo(handX,310-h*.55);c.quadraticCurveTo((handX+heroHand)/2,310-h*.5,heroHand,254);c.stroke();
  }
 }

 function homework(c,images,camera,time,hero,moving){
  const sheet=images['class-homework'];
  if(!sheet||!moving||helpedAt<0||partedAt>=0)return;
  const heroX=hero?.x??0;
  if(heroX<1520||heroX>2240)return;
  const sourceW=sheet.width/4;
  for(let i=0;i<28;i++){
   const life=((time*.74+i*.381966)%1+1)%1;
   const phase=time*(1.3+i*.035)+i*2.1;
   const worldX=heroX-230+i*17+Math.sin(phase)*25+life*(i%2?30:-25);
   const screenX=worldX-camera;
   if(screenX<-40||screenX>680)continue;
   const rise=life<.24?Math.pow(life/.24,2)*43:43+(life-.24)*92;
   const y=309-rise+Math.sin(phase)*5;
   c.save();c.translate(screenX,y);c.rotate(Math.sin(phase)*.34);
   c.globalAlpha=(.56+Math.sin(phase)*.12)*Math.min(1,(1-life)*3);
   c.drawImage(sheet,(i%4)*sourceW,0,sourceW,sheet.height,-8,-12,17,24);
   c.restore();
  }
 }

 const hallwayLayer=document.createElement('canvas');
 hallwayLayer.width=1280;hallwayLayer.height=620;
 const hallwayInk=hallwayLayer.getContext('2d');
 hallwayInk.scale(2,2);
 function hallway(c,images,camera){
  const plate=images['class-hallway-lockers'];
  if(!plate)return;
  const start=1400,w=1080,screen=start-camera;
  if(screen>640||screen+w<0)return;
  // The painted wall ends at the common floor line. Use the same tile
  // pattern on both sides of the threshold, with a soft wall transition.
  hallwayInk.clearRect(0,0,640,310);
  hallwayInk.drawImage(plate,0,0,plate.width,plate.height*310/360,screen,0,w,310);
  const blend=hallwayInk.createLinearGradient(screen,0,screen+82,0);
  blend.addColorStop(0,'#0000');blend.addColorStop(1,'#000');
  hallwayInk.globalCompositeOperation='destination-in';
  hallwayInk.fillStyle=blend;hallwayInk.fillRect(0,0,640,310);
  hallwayInk.globalCompositeOperation='source-over';
  c.drawImage(hallwayLayer,0,0,640,310);
 }

 function closingBlinds(c,x,y,w,h,amount){
  if(amount<=0)return;
  const left=x+w*.095,top=y+h*.13,innerW=w*.81,innerH=h*.76;
  c.save();c.beginPath();c.rect(left,top,innerW,innerH);c.clip();
  const pitch=innerH/14;
  for(let i=0;i<14;i++){
   const progress=Math.max(0,Math.min(1,amount*1.38-i*.027));
   if(!progress)continue;
   const rowY=top+i*pitch,bladeH=(pitch+.45)*progress;
   const shade=c.createLinearGradient(0,rowY,0,rowY+bladeH);
   shade.addColorStop(0,'#748888');shade.addColorStop(.35,'#526b70');shade.addColorStop(1,'#253b43');
   c.fillStyle=shade;c.fillRect(left,rowY,innerW,bladeH);
   c.fillStyle='#9aaba050';c.fillRect(left,rowY,innerW,Math.min(.7,bladeH));
   if(progress>.8){c.fillStyle='#15262c88';c.fillRect(left,rowY+bladeH-.7,innerW,.7)}
  }
  c.restore();
 }

 function dollClass(c,images,camera,time,hero){
  if(camera>1510||camera+640<990)return;
  const left=1028-camera;
  box(c,left,72,432,126,'#182629');
  box(c,left+5,77,422,114,'#4a3f37');
  box(c,left+11,83,410,102,'#202d2b');
  box(c,left+2,193,428,5,'#6c6050');
  c.save();c.beginPath();c.rect(left+11,83,410,102);c.clip();
  for(let i=0;i<35;i++){
   const x=left+18+(i*137)%397,y=87+(i*53)%94;
   box(c,x,y,5+(i*17)%48,1,i%3?'#8d9e9310':'#09181c20');
  }
  box(c,left+12,84,407,1,'#9ca48c24');
  box(c,left+322,193,24,2,'#a7a38e');
  c.restore();
  for(const doll of dolls){
   const body=images[`class-doll-${doll.id}-body`],head=images[`class-doll-${doll.id}-head`];
   if(!body||!head)continue;
   const x=doll.x-camera,w=doll.h*body.width/body.height,y=doll.base-doll.h;
   if(x+w<0||x>640)continue;
   c.drawImage(body,x,y,w,doll.h);
   const proximity=Math.max(0,1-Math.abs((hero?.x??-1000)-(doll.x+w/2))/155);
   const angle=proximity*(.035*Math.sign((hero?.x??0)-(doll.x+w/2))+.145*Math.sin(time*9+doll.id*1.8));
   c.save();c.translate(x+w*.5,y+doll.h*.285);c.rotate(angle);
   c.drawImage(head,-w*.5,-doll.h*.285,w,doll.h);c.restore();
  }
 }

 function box(c,x,y,w,h,color){
  c.fillStyle=color;c.fillRect(x,y,w,h);
 }

 function windowFrame(c,x){
  box(c,x,66,142,133,'#151e24');
  box(c,x+4,70,134,121,'#536166');
  box(c,x+8,74,126,113,'#929fa0');
  for(let i=0;i<22;i++){
   const y=75+i*5;
   box(c,x+9,y,124,1,'#aab5b0');
   box(c,x+9,y+1,124,2,'#707d7e');
  }
  for(const dx of [45,94])box(c,x+dx,72,4,117,'#344249');
  box(c,x+8,124,126,4,'#38474c');
  box(c,x-5,191,152,7,'#4b5b5d');
  box(c,x-5,197,152,3,'#1b272d');
  const light=c.createLinearGradient(0,114,0,310);
  light.addColorStop(0,'#a5c3bd30');light.addColorStop(1,'#a7c2bc00');
  c.fillStyle=light;c.beginPath();c.moveTo(x+10,114);c.lineTo(x+132,114);
  c.lineTo(x+179,310);c.lineTo(x-80,310);c.closePath();c.fill();
 }

 function blackboard(c,x,y,w,h){
  box(c,x-3,y-3,w+6,h+6,'#151f21');
  box(c,x,y,w,h,'#58493d');
  box(c,x+5,y+5,w-10,h-10,'#202d2a');
  c.strokeStyle='#81918455';c.lineWidth=1;
  c.beginPath();
  c.moveTo(x+22,y+h-22);c.lineTo(x+22,y+21);c.moveTo(x+15,y+h-29);c.lineTo(x+79,y+h-29);
  c.moveTo(x+26,y+h-12);c.quadraticCurveTo(x+45,y+17,x+78,y+29);
  c.moveTo(x+117,y+32);c.lineTo(x+152,y+32);c.lineTo(x+134,y+58);c.closePath();c.stroke();
  for(let i=0;i<9;i++)box(c,x+20+(i*31)%(w-44),y+15+(i*13)%(h-24),15+i%4*5,1,'#a1ad9b18');
  box(c,x-2,y+h-1,w+4,5,'#6b5846');
  box(c,x+w-29,y+h-4,12,3,'#b3b4a0');
 }

 function wallDoor(c,image,x){
  if(!image||x < -115||x > 650)return;
  const y=118,w=96,h=192;
  box(c,x-7,y-8,w+14,h+9,'#172229');
  box(c,x-4,y-5,w+8,h+5,'#071116');
  box(c,x-9,y-8,3,h+8,'#56605c');
  box(c,x+w+5,y-8,3,h+8,'#56605c');
  c.drawImage(image,x,y,w,h);
  box(c,x-8,309,w+16,2,'#172226');
 }

 function projection(c,x,y,time){
  const w=234,h=141;
  box(c,x-8,y-6,w+16,8,'#1a242a');
  box(c,x,y+2,w,h,'#626f71');
  const glow=c.createRadialGradient(x+w/2,y+h/2,10,x+w/2,y+h/2,134);
  glow.addColorStop(0,'#bedaeb');glow.addColorStop(1,'#516a7a');
  box(c,x+5,y+7,w-10,h-11,glow);
  c.save();c.beginPath();c.rect(x+5,y+7,w-10,h-11);c.clip();
  const drift=Math.sin(time*.5)*8;
  for(let side=-1;side<=1;side+=2){
   for(let row=0;row<7;row++){
    const near=1/(1+row*.24),far=1/(1+(row+1)*.24);
    for(let col=0;col<12;col++){
     if((row+col+(side>0?1:0))%2)continue;
     const left=(col-6)*34,right=left+34,cx=x+w/2+drift,cy=y+h/2;
     c.fillStyle=row<2?'#29414eaa':'#354f6070';
     c.beginPath();c.moveTo(cx+left*near,cy+side*86*near);
     c.lineTo(cx+right*near,cy+side*86*near);
     c.lineTo(cx+right*far,cy+side*86*far);
     c.lineTo(cx+left*far,cy+side*86*far);c.closePath();c.fill();
    }
   }
  }
  for(let i=0;i<17;i++)box(c,x+8,y+8+i*7,218,1,'#e7f5f00d');
  c.restore();box(c,x-3,y+h+1,w+6,4,'#263239');
 }

 function draw(c,images,camera,time,hero){
  const moving=lastHeroTime>=0&&time>lastHeroTime&&Math.abs((hero?.x??-1)-lastHeroX)/(time-lastHeroTime)>12;
  lastHeroX=hero?.x??-1;lastHeroTime=time;
  if(helpedAt>=0&&partedAt<0&&(hero?.x??0)>2200)partedAt=time;
  if(blindsClosingAt<0&&Math.abs((hero?.x??-1000)-973)<145)blindsClosingAt=time;
  const wall=c.createLinearGradient(0,40,0,310);
  wall.addColorStop(0,'#232c31');wall.addColorStop(.33,'#3b4d48');
  wall.addColorStop(.87,'#293b38');wall.addColorStop(1,'#17242a');
  box(c,0,0,640,360,wall);
  box(c,0,0,640,39,'#283137');
  box(c,0,37,640,4,'#141f25');
  box(c,0,220,640,3,'#67756c');
  box(c,0,224,640,3,'#202d2b');
  box(c,0,297,640,13,'#19252c');
  box(c,525-camera,40,2,16,'#121d21');
  box(c,477-camera,54,99,8,'#1a2329');
  box(c,481-camera,59,89,3,'#6e8075');
  for(let i=0;i<105;i++){
   const x=(i*179)%length-camera,y=81+(i*53)%206;
   if(x>0&&x<640)box(c,x,y,2+i%8,1,i%2?'#90a3911e':'#13211f24');
  }
  if(454-camera > -195 && 454-camera < 720)windowFrame(c,454-camera);
  if(camera>15&&camera<1150)projection(c,660-camera,83,time);

  wallDoor(c,images['class-school-door'],268-camera);

  box(c,0,310,640,50,'#3b4746');
  for(let row=0;row<4;row++){
   const y=310+row*13,w=43+6*row;
   for(let col=Math.floor(camera/w)-1;col*w-camera<680;col++){
    box(c,col*w-camera+(row%2)*10,y,w,13,(col+row)%2?'#202b30':'#535952');
   }
   box(c,0,y,640,1,'#182427');
  }
  const floorShade=c.createLinearGradient(0,309,0,360);
  floorShade.addColorStop(0,'#131e2700');floorShade.addColorStop(1,'#111d26b8');
  box(c,0,310,640,50,floorShade);
  hallway(c,images,camera);
  if(camera>1530)blackboard(c,2230-camera,91,162,109);

  if(camera>310&&camera<1000){
   const projector=974-camera;
   const beam=c.createLinearGradient(projector,216,680-camera,120);
   beam.addColorStop(0,'#cfebf448');beam.addColorStop(1,'#c2dfe815');
   c.fillStyle=beam;c.beginPath();c.moveTo(projector,205);c.lineTo(665-camera,90);c.lineTo(889-camera,216);
   c.lineTo(projector,211);c.closePath();c.fill();
  }
  dollClass(c,images,camera,time,hero);
  for(const [name,x,base,h] of props){
   if(name==='school-door'||(name==='mannequin'&&helpedAt>=0))continue;
   const image=images['class-'+name],screen=x-camera;
   if(!image||screen < -160||screen > 640)continue;
   c.drawImage(image,screen,base-h,h*image.width/image.height,h);
   if(name==='slatted-window')closingBlinds(c,screen,base-h,h*image.width/image.height,h,blindsClosingAt<0?0:Math.max(0,Math.min(1,(time-blindsClosingAt)/.68)));
  }
  companion(c,images,camera,time,hero,moving);
  homework(c,images,camera,time,hero,moving);
 }
 return{length,assets,catalog,draw,reset,interact,canHelp};
})();
