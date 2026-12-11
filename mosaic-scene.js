'use strict';
globalThis.BlueMosaic=(()=>{
 const length=1776,platforms=[{x:84,y:270,w:96,h:24},{x:450,y:270,w:96,h:24},{x:1450,y:270,w:96,h:24}];
 const cutouts={3:[[850,235,400,1025],[390,710,310,545]],2:[[2208,153,552,1250],[1740,990,465,425]]};
 const figures=[
  {id:'mosaic-rabbit-a',x:125,w:76,h:133,lean:-.075},
  {id:'mosaic-girl',x:282,w:91,h:250,lean:.09},
  {id:'mosaic-rabbit-b',x:545,w:105,h:108,lean:-.085},
  {id:'mosaic-boy',x:680,w:104,h:274,lean:.08}
 ];
 const windows={3:[[738,118,235,230],[1127,270,230,225],[581,568,240,230],[111,866,240,225],[1204,719,236,230],[741,1020,222,220]],
 2:[[2100,15,290,265],[1546,359,290,260],[2008,623,290,265],[2652,811,238,260],[1645,1069,280,258]],
 1:[[98,0,275,270],[1310,182,275,265],[376,450,280,270],[1217,810,280,270],[185,990,280,270]]};
 const cache=new Map(),tileCache=new Map(),puzzles=new Map(),windowPuzzles=new Map(),windowInk=new Map();
 let spiralArt=null,spiralAngle=0,spiralAt=-1;
 const rabbitGateX=1000;
 const rabbitState={charge:0,openFor:0,cleared:false,hinted:false,bumpAt:-10};
 function resetRabbit(){Object.assign(rabbitState,{charge:0,openFor:0,cleared:false,hinted:false,bumpAt:-10})}
 function rabbitStep(localX,velocity,grounded,dt){
  if(rabbitState.cleared)return null;
  if(localX>rabbitGateX+8){rabbitState.cleared=true;return 'cleared'}
  let event=null;
  if(localX>790&&localX<rabbitGateX&&!rabbitState.hinted){rabbitState.hinted=true;event='hint'}
  if(rabbitState.openFor>0){rabbitState.openFor=Math.max(0,rabbitState.openFor-dt);return event}
  const near=localX>875&&localX<935;
  if(near&&grounded&&Math.abs(velocity)<13)rabbitState.charge=Math.min(1,rabbitState.charge+dt/.8);
  else rabbitState.charge=Math.max(0,rabbitState.charge-dt*.72);
  if(rabbitState.charge>=1){rabbitState.charge=0;rabbitState.openFor=2.1;return 'opened'}
  return event;
 }
 function rabbitPassable(){return rabbitState.cleared||rabbitState.openFor>.22}
 function rabbitBump(time){
  if(time-rabbitState.bumpAt<1.8)return false;
  rabbitState.bumpAt=time;return true;
 }
 function rabbitOpening(localX){
  const near=Math.max(0,Math.min(1,(350-Math.abs(localX-1000))/150));
  const opened=rabbitState.cleared?1:rabbitState.openFor>0?Math.min(1,rabbitState.openFor/.38):rabbitState.charge*.62;
  return near*opened;
 }
 const visible=(scan,box)=>!scan.masks.some(([mx,my,mw,mh])=>box[0]<mx+mw&&box[0]+box[2]>mx&&box[1]<my+mh&&box[1]+box[3]>my);
 const intersects=(a,b)=>a[0]<b[0]+b[2]&&a[0]+a[2]>b[0]&&a[1]<b[1]+b[3]&&a[1]+a[3]>b[1];
 const activeTile=(scan,box)=>{
  const [gx,gy,stepX,stepY]={3:[51,122,77.5,75.8],2:[1462,16,89.2,89],0:[86.4,85.2,90.4,89.2],1:[101,92.4,92,90.4]}[scan.id];
  const row=Math.round((box[1]-gy)/stepY),col=Math.round((box[0]-gx)/stepX);
  const dark=(globalThis.BlueMosaicHoleCells?.[scan.id]||[]).some(([r,c])=>r===row&&c===col);
  return visible(scan,box)&&!dark&&!(windows[scan.id]||[]).some(panel=>intersects(box,panel));
 };
 function puzzle(scan){
  if(puzzles.has(scan.id))return puzzles.get(scan.id);
  const active=scan.tiles.map((box,i)=>activeTile(scan,box)?i:-1).filter(i=>i>=0);
  const links=active.map(id=>active.map((other,j)=>{
   const a=scan.tiles[id],b=scan.tiles[other],dx=Math.abs(a[0]-b[0]),dy=Math.abs(a[1]-b[1]);
   return (dx<3&&dy>4&&dy<110)||(dy<3&&dx>4&&dx<110)?j:-1;
  }).filter(j=>j>=0));
  // A separate empty slot is needed in every disconnected tile cluster.
  // Otherwise most of the wall never participates in the sliding puzzle.
  const seen=new Set(),groups=[];
  for(let i=0;i<active.length;i++){
   if(seen.has(i))continue;
   const nodes=[],queue=[i];seen.add(i);
   while(queue.length){const node=queue.pop();nodes.push(node);
    for(const next of links[node])if(!seen.has(next)){seen.add(next);queue.push(next)}}
   const local=new Map(nodes.map((node,j)=>[node,j]));
   const ids=nodes.map(node=>active[node]),neighbors=nodes.map(node=>links[node].map(next=>local.get(next)).filter(j=>j!==undefined));
   const start=ids.slice(),hole=ids.length>1?ids.length-1:-1;
   if(hole>=0)start[hole]=-1;
   groups.push({ids,neighbors,states:[{slots:start,hole,from:-1}]});
  }
  puzzles.set(scan.id,groups);return groups;
 }
 function windowPuzzle(scan,index){
  const key=`${scan.id}-${index}`;if(windowPuzzles.has(key))return windowPuzzles.get(key);
  const ids=Array.from({length:16},(_,i)=>i);
  const neighbors=ids.map(i=>[i%4?i-1:-1,i%4<3?i+1:-1,i>=4?i-4:-1,i<12?i+4:-1].filter(j=>j>=0));
  const slots=ids.slice();slots[15]=-1;
  const p={ids,neighbors,states:[{slots,hole:15,from:-1}]};windowPuzzles.set(key,p);return p;
 }
 function stateAt(p,step){
  if(p.ids.length===1)return p.states[0];
  while(p.states.length<=step){
   const prev=p.states.at(-1),options=p.neighbors[prev.hole].filter(j=>j!==prev.from);
   const pool=options.length?options:p.neighbors[prev.hole];
   const from=pool.length?pool[(p.states.length*7+p.ids.length)%pool.length]:Math.max(0,(prev.hole+1)%p.ids.length);
   const slots=prev.slots.slice();slots[prev.hole]=slots[from];slots[from]=-1;
   p.states.push({slots,hole:from,from:prev.hole});
  }
  return p.states[step];
 }
 function patch(c,images,id,box,x,y,w,h){const im=images['mosaic-'+id];if(im)c.drawImage(im,...box,x,y,w,h)}
 function paintedTile(g,x,y,w,h,row,col){
  const colors=['#8b4aa5','#b36bba','#d2a9d5','#773292','#a953ab','#5a257d'];
  g.fillStyle='#21102c';g.fillRect(x,y,w,h);
  g.fillStyle=colors[((row*11+col*7)%colors.length+colors.length)%colors.length];g.fillRect(x+.65,y+.65,w-1.3,h-1.3);
  g.fillStyle='#e9c9ed3b';g.fillRect(x+1.5,y+1.5,w-3,1.1);
  g.fillStyle='#2d15395c';g.fillRect(x+1.5,y+h-2.5,w-3,1);
 }
 function base(scan,im){
  if(cache.has(scan.id))return cache.get(scan.id);
  const b=document.createElement('canvas');b.width=scan.width*3;b.height=1080;const g=b.getContext('2d');g.scale(3,3);
  const [sx,sy,sw,sh]=scan.crop,rx=scan.width/sw,ry=360/sh;
  const grid={3:[51,122,77.5,75.8],2:[1462,16,89.2,89],0:[86.4,85.2,90.4,89.2],1:[101,92.4,92,90.4]}[scan.id];
  const [gx,gy,stepX,stepY]=grid,ox=(gx-sx)*rx,oy=(gy-sy)*ry,pitchX=stepX*rx,pitchY=stepY*ry;
  g.fillStyle='#21102c';g.fillRect(0,0,scan.width,360);
  // Every background cell is redrawn on the same square grid as the movable tiles.
  for(let row=Math.floor((sy-gy)/stepY);gy+row*stepY<sy+sh;row++)for(let col=Math.floor((sx-gx)/stepX);gx+col*stepX<sx+sw;col++){
   const px=(gx+col*stepX-sx)*rx,py=(gy+row*stepY-sy)*ry,pw=stepX*rx,ph=stepY*ry;
   if(px+pw<=0||py+ph<=0||px>=scan.width||py>=360)continue;
   paintedTile(g,px,py,pw,ph,row,col);
  }
  // The empty slot remains visible underneath a moving piece.
  for(const [x,y,w,h]of scan.tiles){
   if(!activeTile(scan,[x,y,w,h]))continue;
   g.fillStyle='#63347b';g.fillRect((x-sx)*rx,(y-sy)*ry,w*rx,h*ry);
  }
  for(const [x,y,w,h]of windows[scan.id]||[]){if(!visible(scan,[x,y,w,h]))continue;
   g.fillStyle='#512668';g.fillRect((x-sx)*rx,(y-sy)*ry,w*rx,h*ry)}
  cache.set(scan.id,b);return b;
 }
 function tileAtlas(scan,im){
  if(tileCache.has(scan.id))return tileCache.get(scan.id);
  const atlas=document.createElement('canvas');atlas.width=1024;atlas.height=Math.ceil(scan.tiles.length/16)*64;
  const g=atlas.getContext('2d'),rx=scan.width/scan.crop[2],ry=360/scan.crop[3];
  scan.tiles.forEach(([x,y,w,h],i)=>g.drawImage(im,x,y,w,h,(i%16)*64,Math.floor(i/16)*64,w*rx*2,h*ry*2));tileCache.set(scan.id,atlas);return atlas;
 }
 function prepare(images){for(const scan of globalThis.BlueMosaicScanLayout||[]){const im=images['mosaic-'+scan.id];if(im){base(scan,im);tileAtlas(scan,im)}}}
 function hourglass(c,x,y,time){
  if(x < -28 || x > 668)return;
  const cycle=time%6.4;
  const turning=Math.max(0,Math.min(1,(cycle-5.5)/.9));
  const flip=turning*turning*(3-2*turning);
  const remaining=1-Math.min(1,cycle/5.5);
  c.save();
  c.translate(x,y);
  c.beginPath();c.roundRect(-24,-21,48,42,5);c.clip();
  const enamel=c.createRadialGradient(0,-5,8,0,0,30);
  enamel.addColorStop(0,'#9477b1');enamel.addColorStop(1,'#735691');
  c.fillStyle=enamel;c.fillRect(-24,-21,48,42);
  c.strokeStyle='#ad91c5';c.lineWidth=.8;c.stroke();
  c.rotate((Math.floor(time/6.4)+flip)*Math.PI);
  c.beginPath();c.moveTo(-9,-13);
  c.bezierCurveTo(-9,-7,-5,-3,-1,0);
  c.bezierCurveTo(-5,3,-9,7,-9,13);
  c.lineTo(9,13);
  c.bezierCurveTo(9,7,5,3,1,0);
  c.bezierCurveTo(5,-3,9,-7,9,-13);
  c.closePath();
  c.fillStyle='#bca4ce';c.fill();
  c.save();c.clip();
  c.fillStyle='#533462';
  c.fillRect(-10,-2-9*remaining,20,9*remaining);
  c.beginPath();c.moveTo(-9,13);c.lineTo(0,12-7*(1-remaining));c.lineTo(9,13);c.fill();
  if(cycle<5.5){c.fillRect(-.5,-1,1,8);c.fillRect(0,4+(cycle*26)%5,.8,1)}
  c.strokeStyle='#d5b6dc66';c.lineWidth=.6;
  for(let y=-13;y<14;y+=2){c.beginPath();c.moveTo(-9,y);c.lineTo(9,y);c.stroke()}
  c.restore();
  c.strokeStyle='#493050';c.lineWidth=1.2;c.stroke();
  c.fillStyle='#432744';c.fillRect(-10,-15,20,2.5);c.fillRect(-10,12.5,20,2.5);
  c.restore();
 }
 function spiralCutout(im,box){
  if(spiralArt)return spiralArt;
  const [sx,sy,w,h]=box,art=document.createElement('canvas');art.width=Math.round(w);art.height=Math.round(h);
  const g=art.getContext('2d');g.drawImage(im,sx,sy,w,h,0,0,art.width,art.height);
  // Keep the source ink and its diagonal hatching inside the original curl.
  // A path mask works from file:// as well as a hosted build.
  g.globalCompositeOperation='destination-in';g.strokeStyle='#000';
  g.lineWidth=art.width*.13;g.lineCap='round';g.lineJoin='round';
  g.beginPath();g.moveTo(art.width*.31,art.height*.64);
  g.bezierCurveTo(art.width*.48,art.height*.73,art.width*.66,art.height*.66,art.width*.7,art.height*.5);
  g.bezierCurveTo(art.width*.75,art.height*.34,art.width*.62,art.height*.24,art.width*.48,art.height*.27);
  g.bezierCurveTo(art.width*.32,art.height*.29,art.width*.36,art.height*.5,art.width*.49,art.height*.5);
  g.bezierCurveTo(art.width*.57,art.height*.5,art.width*.59,art.height*.42,art.width*.55,art.height*.39);
  g.stroke();spiralArt=art;return art;
 }
 function cleanWindow(c,images,im,scanId,index,box,px,py,pw,ph){
  const blank=images['mosaic-blank-window'];
  if(!blank)return false;
  c.drawImage(blank,px,py,pw,ph);
  const key=`${scanId}:${index}`;
  let ink=windowInk.get(key);
  if(!ink){
   const [sx,sy,w,h]=box;
   const centers={'3:0':[.46,.51,.37],'3:1':[.59,.49,.29],'2:2':[.46,.49,.32],'2:4':[.48,.46,.27]};
   const [cx,cy,radius]=centers[key];
   ink=document.createElement('canvas');ink.width=Math.round(w);ink.height=Math.round(h);
   const g=ink.getContext('2d');g.drawImage(im,sx,sy,w,h,0,0,ink.width,ink.height);
   g.globalCompositeOperation='destination-in';
   if(key==='3:0'){
    // The original skull has a separate lower jaw and crossed bones. Keep all
    // of that source ink while excluding the adjacent foreground silhouette.
    g.save();g.translate(cx*ink.width,cy*ink.height);g.scale(ink.width*.37,ink.height*.43);
    const mask=g.createRadialGradient(0,0,.86,0,0,1);
    mask.addColorStop(0,'#000');mask.addColorStop(1,'#0000');
    g.fillStyle=mask;g.fillRect(-2,-2,4,4);g.restore();
   }else{
    const mask=g.createRadialGradient(cx*ink.width,cy*ink.height,radius*ink.width*.58,
                                      cx*ink.width,cy*ink.height,radius*ink.width);
    mask.addColorStop(0,'#000');mask.addColorStop(1,'#0000');
    g.fillStyle=mask;g.fillRect(0,0,ink.width,ink.height);
   }
   windowInk.set(key,ink);
  }
  c.drawImage(ink,px,py,pw,ph);return true;
 }
 function drawWindowTiles(c,images,im,scan,x,camera,hero,time){
  const [sx,sy,sw,sh]=scan.crop,rx=scan.width/sw,ry=360/sh;
  for(const [index,box]of (windows[scan.id]||[]).entries()){
   if(!visible(scan,box))continue;
   const [tx,ty,tw,th]=box,px=x+(tx-sx)*rx,py=(ty-sy)*ry,pw=tw*rx,ph=th*ry;
   c.save();c.beginPath();c.rect(px,py,pw,ph);c.clip();
   if((scan.id===3&&(index===0||index===1)||scan.id===2&&(index===2||index===4))&&
      cleanWindow(c,images,im,scan.id,index,box,px,py,pw,ph)){
    // The silhouettes in the scan are separate foreground objects.
   }else if(scan.id===3&&index===2&&images['mosaic-heart-whole']&&images['mosaic-heart-broken']){
    const heart=images[(hero?.x??-1000)>205?'mosaic-heart-broken':'mosaic-heart-whole'];
    c.drawImage(heart,px,py,pw,ph);
   }else if(scan.id===2&&index===0&&images['mosaic-lightning-clean']){
    c.drawImage(images['mosaic-lightning-clean'],px,py,pw,ph);
   }else if(scan.id===1&&index===1){
    // Use the exact source panel and a separately cut icon: the square frame
    // stays frontal while the original striped spiral turns on approach.
    c.drawImage(im,tx,ty,tw,th,px,py,pw,ph);
    c.fillStyle='#a96db9';c.fillRect(px+pw*.17,py+ph*.17,pw*.66,ph*.66);
    const panel=c.createRadialGradient(px+pw*.48,py+ph*.47,2,px+pw*.5,py+ph*.5,pw*.43);
    panel.addColorStop(0,'#ad73bd');panel.addColorStop(.74,'#a96db9');panel.addColorStop(1,'#a66cb900');
    c.fillStyle=panel;c.fillRect(px+pw*.15,py+ph*.15,pw*.7,ph*.7);
    const worldCenter=x+camera+(tx+tw/2-sx)*rx;
    const near=Math.max(0,Math.min(1,1-Math.abs((hero?.x??-1000)-worldCenter)/175));
    const dt=spiralAt<0?0:Math.max(0,Math.min(.1,time-spiralAt));spiralAt=time;
    spiralAngle+=dt*near*2.3;
    c.save();c.translate(px+pw/2,py+ph/2);c.rotate(spiralAngle);
    c.drawImage(spiralCutout(im,box),-pw/2,-ph/2,pw,ph);c.restore();
   }else{
    c.drawImage(im,tx,ty,tw,th,px,py,pw,ph);
   }
   c.restore();
  }
 }
 function drawSilhouettes(c,images,camera,time,hero){
  // Their own layer remains above every tile, with a tiled wall beneath.
  const heroX=hero?.x??-1000;
  for(let i=0;i<figures.length;i++){
   const f=figures[i],im=images[f.id];if(!im)continue;
   const tilt=silhouetteTilt(f,i,time,heroX);
   const approach=f.id==='mosaic-rabbit-b'?Math.max(0,Math.min(1,(heroX-200)/210)):0;
   const fx=f.x+18*approach;
   c.save();c.translate(fx-camera+f.w/2,310);c.rotate(tilt);
   c.drawImage(im,-f.w/2,-f.h,f.w,f.h);c.restore();
  }
 }
 function rabbitWall(c,im,scan,x,hero){
  const [sx,sy,sw,sh]=scan.crop,rx=scan.width/sw,ry=360/sh;
  const left=x+267*rx,top=165*ry,right=x+1450*rx,bottom=310;
  const width=right-left,height=bottom-top;
  const opening=rabbitOpening(hero?.x??-1000);
  c.save();c.beginPath();c.rect(left,top,width,height);c.clip();
  c.drawImage(im,267,165,1183,1085,left,top,width,height);
  const pitch=90.4*rx,rows=Math.ceil(height/pitch)+1,cols=Math.ceil(width/pitch)+1;
  const midX=left+width/2;
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
   const px=left+col*pitch,py=top+row*pitch;
   // Each complete row opens as two rigid shutters. A ripple delays upper
   // rows, while neighboring squares keep their exact grid spacing.
   const delay=Math.abs(row-(rows-1)/2)/rows*.26;
   const phase=Math.max(0,Math.min(1,(opening-delay)/(1-delay)));
   const spread=phase*phase*(3-2*phase);
   const direction=px+pitch/2<midX?-1:1;
   c.save();c.translate(direction*(width/2+pitch)*spread,0);
   paintedTile(c,px,py,pitch,pitch,row,col);c.restore();
  }
  c.restore();
 }
 function drawRabbitCue(c,camera){
  const x=910-camera;
  if(x<-30||x>670)return;
  c.strokeStyle='#d8b9df';c.lineWidth=1;
  c.strokeRect(x-19.5,301.5,39,7);
  c.fillStyle='#5e2f72';c.fillRect(x-18,303,36,4);
  if(!rabbitState.cleared&&rabbitState.openFor<=0&&rabbitState.charge>0){
   c.fillStyle='#f4d8fb';c.fillRect(x-18,303,36*rabbitState.charge,4);
  }
 }
 function silhouetteTilt(f,i,time,heroX){
  const distance=Math.abs(heroX-(f.x+f.w/2));
  const near=Math.max(0,Math.min(1,1-distance/125));
  const settle=near*near*(3-2*near);
  return(f.lean+Math.sin(time*.65+i)*.009)*(1-settle);
 }
 function draw(c,images,camera,time,hero){
  c.fillStyle='#080b10';c.fillRect(0,0,640,360);let worldX=64,tileOffset=0;
  for(const [section,scan]of (globalThis.BlueMosaicScanLayout||[]).entries()){
   const x=worldX-camera,w=scan.width,firstTile=tileOffset;
   worldX+=w;tileOffset+=scan.tiles.length;
   if(x+w<0||x>640)continue;const im=images['mosaic-'+scan.id];if(!im)continue;
   // The book gutter at the cover/spread joint is replaced by a matching tile column.
   if(section===1){
    for(let row=-1;row<14;row++){
     const swatches=[[1562,20,74,77],[1650,20,72,77],[1741,20,72,77]];
     const sample=swatches[(row+3)%3];
     patch(c,images,2,sample,x-1,4+row*22.45,23,22.45);
    }
   }
   const background=base(scan,im);
   const trim=section===1?22:0;
   c.drawImage(background,trim*3,0,(w-trim)*3,1080,x+trim,0,w-trim,360);
   if(scan.id===0)rabbitWall(c,im,scan,x,hero);
   if(scan.id===0){for(let row=0;row<14;row++)paintedTile(c,x+444,row*22.15,20,22.15,row,20)}
   const atlas=images['mosaic-tile-atlas']||tileAtlas(scan,im),[sx,sy,sw,sh]=scan.crop,rx=w/sw,ry=360/sh;
   c.save();c.beginPath();c.rect(x+trim,0,w-trim,310);c.clip();
   const travel=Math.max(0,(hero?.x||0)/35),step=Math.floor(travel),part=travel-step;
   const ease=part*part*(3-2*part);
   for(const p of puzzle(scan)){
   const now=stateAt(p,step),next=stateAt(p,step+1),moving=next.hole>=0?now.slots[next.hole]:-1;
   for(let slot=0;slot<p.ids.length;slot++){
    let tile=now.slots[slot];if(tile<0)continue;
    const [tx,ty,tw,th]=scan.tiles[p.ids[slot]];
    let px=x+(tx-sx)*rx,py=(ty-sy)*ry,pw=tw*rx,ph=th*ry;
    if(tile===moving&&slot===next.hole){const target=scan.tiles[p.ids[now.hole]];px+=(target[0]-tx)*rx*ease;py+=(target[1]-ty)*ry*ease}
    const square=Math.min(pw,ph)-.4;px+=(pw-square)/2;py+=(ph-square)/2;pw=ph=square;
    if(section===1&&px<x+trim)continue;
    c.save();c.translate(px+pw/2,py+ph/2);
    if(tile===moving&&slot===next.hole){c.shadowColor='#06030c';c.shadowBlur=4;c.shadowOffsetX=2;c.shadowOffsetY=2}
    if(images['mosaic-tile-atlas']){
     const atlasTile=firstTile+tile;
     c.drawImage(atlas,(atlasTile%16)*96,Math.floor(atlasTile/16)*96,96,96,-pw/2,-ph/2,pw,ph);
    }else c.drawImage(atlas,(tile%16)*64,Math.floor(tile/16)*64,pw*2,ph*2,-pw/2,-ph/2,pw,ph);
    c.restore();
   }
   }
   drawWindowTiles(c,images,im,scan,x,camera,hero,time);
   c.restore();
  }
  drawRabbitCue(c,camera);
  hourglass(c,388.5-camera,208,time);
  c.fillStyle='#21142b';c.fillRect(0,310,640,50);c.fillStyle='#b68fbd';c.fillRect(0,310,640,1.3);
  for(let x=Math.floor(camera/32)*32;x<camera+672;x+=32){patch(c,images,0,[2,2,75,74],x-camera,315,31,31);c.fillStyle='#09071088';c.fillRect(x-camera,315,31,31)}
  for(const p of platforms){for(let i=0;i<3;i++)patch(c,images,0,[89,3,79,73],p.x-camera+i*32,p.y,31,24);c.fillStyle='#dcc9df';c.fillRect(p.x-camera,p.y,96,1)}
  // Foreground is always last: no animated tile or platform can cover a shadow.
  drawSilhouettes(c,images,camera,time,hero);
 }
 const tileId=(section,index)=>`tile-${String(section).padStart(2,'0')}-${String(index).padStart(3,'0')}`;
 return{length,platforms,figures,prepare,draw,silhouetteTilt,tileId,rabbitGateX,rabbitStep,rabbitPassable,rabbitBump,resetRabbit,
  tileCount:(globalThis.BlueMosaicScanLayout||[]).reduce((n,s)=>n+s.tiles.length,0)};
})();
