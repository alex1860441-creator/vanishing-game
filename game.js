'use strict';
const canvas=document.querySelector('#game');let ctx=canvas.getContext('2d');
ctx.imageSmoothingEnabled=true;
ctx.imageSmoothingQuality='high';
ctx.setTransform(2,0,0,2,0,0);
const W=640,H=360,LENGTH=3600,GRAVITY=680,SPEED=145,JUMP=330;
const DOOR_X=LENGTH-180,DOOR_CENTER=DOOR_X+56;
const HERO_W=24,HERO_H=94,HERO_FRAME_W=64,HERO_FRAME_H=112,HERO_SCALE=1.11;
const TOY_EDGE=861,TOY_ACTIONS=5,TOY_RELEASE=.49;
const TOY_PILE_SCALES=[1,.83,.67];
const $=s=>document.querySelector(s);
const images={},held=new Set(),particles=[];
const heroMotion=BlueHeroMotion.create();
let rescue=BlueRescue.create(),world='room',doorOpen=false,doorOpenedAt=-1;
let toysCleared=0,toyThrowAt=-1,toysThrown=[],winterSceneAt=-1,chairHintShown=false;
const MOSAIC_START=LENGTH,NEVERMIND_START=MOSAIC_START;
const CLASSROOM_START=NEVERMIND_START+BlueNevermind.length,CLOCK_START=CLASSROOM_START+BlueClassroom.length;
const LOCKERS_START=CLASSROOM_START+1475;
const WINTER_START=CLOCK_START+BlueClock.length,CAVE_START=WINTER_START+BlueWinter.length;
const BEYOND_START=CAVE_START+BlueCave.length,SUPERSTITION_START=BEYOND_START+BlueBeyond.length;
const SPELL_START=SUPERSTITION_START+BlueSuperstition.length,TOTAL_LENGTH=SPELL_START+BlueUnderYourSpell.length;
const scenes=[
 {id:'room',start:0,end:MOSAIC_START},
 {id:'nevermind',start:NEVERMIND_START,end:CLASSROOM_START,render:BlueNevermind,outfit:'nevermind'},
 {id:'classroom',start:CLASSROOM_START,end:CLOCK_START,render:BlueClassroom,outfit:'class-uniform',separateEntry:true},
 {id:'clock',start:CLOCK_START,end:WINTER_START,render:BlueClock,outfit:'clock-red-dress',separateEntry:true},
 {id:'winter',start:WINTER_START,end:CAVE_START,render:BlueWinter,outfit:'winter-dress'},
 {id:'cave',start:CAVE_START,end:BEYOND_START,render:BlueCave,outfit:'cave-dress'},
 {id:'beyond',start:BEYOND_START,end:SUPERSTITION_START,render:BlueBeyond,outfit:'bride'},
 {id:'superstition',start:SUPERSTITION_START,end:SPELL_START,render:BlueSuperstition,outfit:'bride'},
 {id:'under-your-spell',start:SPELL_START,end:TOTAL_LENGTH,render:BlueUnderYourSpell,outfit:'bride'}
];
const sceneAt=x=>scenes.find(scene=>x<scene.end)||scenes.at(-1);
const currentLength=()=>TOTAL_LENGTH;
const sceneLength=()=>sceneAt(player.x).end-sceneAt(player.x).start;
const chapterStarts={
 mosaic3d:MOSAIC_START,nevermind:NEVERMIND_START,
 walking3d:CLASSROOM_START,classroom:CLASSROOM_START,lockers:LOCKERS_START,clock:CLOCK_START,
 winter:WINTER_START,cave:CAVE_START,beyond:BEYOND_START,
 superstition:SUPERSTITION_START,'under-your-spell':SPELL_START,
};
const chapterOrder=Object.keys(chapterStarts);
const saveKey='vanishing-game.chapter.v1';
let savedChapter=null,usingTeleport=false,gameReady=false;
try{
 const saved=localStorage.getItem(saveKey);
 if(saved==='forest')savedChapter='walking3d';
 else if(chapterOrder.includes(saved))savedChapter=saved;
}catch{}
function saveChapter(chapter){
 if(usingTeleport||!Object.hasOwn(chapterStarts,chapter))return;
 if(chapterOrder.indexOf(chapter)<=chapterOrder.indexOf(savedChapter))return;
 savedChapter=chapter;
 try{localStorage.setItem(saveKey,chapter)}catch{}
}
function clearCheckpoint(){
 savedChapter=null;
 try{localStorage.removeItem(saveKey)}catch{}
}
function syncWorld(){
 const next=sceneAt(player.x).id;
 if(document.body.dataset.scene!==next)document.body.dataset.scene=next;
 if(next===world)return;
 world=next;
 const inRoom=world==='room';
 $('#hud').hidden=!inRoom;$('.chapter').hidden=!inRoom;
 $('#toast').classList.remove('show');toastTimer=0;
 if(inRoom)updateHud();
 if(mode==='playing'){
  if(next==='classroom'&&!walkingCompleted)enterWalking3D();
  else saveChapter(next);
 }
}
let mode='intro',time=0,last=0,acc=0,camera=0,jumpBuffer=0,coyote=0,toastTimer=0,sound=false,audio=null,checkpoint=210,flash=0,scissorVision=0,arrivalTime=0,hatchTime=0,hatchX=0,pauseReturn='playing',lighterCollected=false,lighterCollectedAt=-1,lighterOutAt=-1;
const mosaicFrame=$('#mosaic3d-frame'),mosaicCurtain=$('#mosaic-transition');
const walkingFrame=$('#walking3d-frame'),lockersFrame=$('#lockers-frame');
const clockBackdrop=$('#clock-backdrop');
let clockBackdropReady=false;
window.addEventListener('message',event=>{
 if(event.source!==clockBackdrop.contentWindow||event.data?.type!=='vanishing-clock-ready')return;
 clockBackdropReady=true;
 syncClockPlayback();
});
function syncClockPlayback(){
 if(!clockBackdropReady)return;
 clockBackdrop.contentWindow.postMessage({
  type:'vanishing-clock-pause',paused:clockBackdrop.hidden||mode==='paused'||document.hidden
 },'*');
}
let mosaicExitTimer=null,nevermindArrival=false,walkingCompleted=false,walkingExitTimer=null;
let lockersCompleted=false,lockersExitTimer=null;
function resetLockers(){
 if(lockersExitTimer!==null){clearTimeout(lockersExitTimer);lockersExitTimer=null}
 lockersFrame.hidden=true;lockersFrame.removeAttribute('src');document.body.classList.remove('lockers-active');
}
function enterLockers(){
 saveChapter('lockers');
 mode='lockers';held.clear();player.vx=0;
 mosaicCurtain.hidden=false;mosaicCurtain.classList.remove('clear');
 lockersFrame.hidden=false;document.body.classList.add('lockers-active');
 lockersFrame.src='locker-runner/index.html?embedded=1&v=3';
}
function exitLockers(){
 if(mode!=='lockers')return;
 mode='lockers-exit';mosaicCurtain.classList.remove('clear');
 lockersExitTimer=setTimeout(()=>withGameScene('clock',()=>{
  resetLockers();lockersCompleted=true;
  player.x=CLOCK_START+25;player.y=310-HERO_H;player.vx=player.vy=0;player.grounded=true;player.face=1;
  camera=CLOCK_START;mode='playing';syncWorld();canvas.focus();
  requestAnimationFrame(()=>requestAnimationFrame(()=>mosaicCurtain.classList.add('clear')));
  setTimeout(()=>{if(mode==='playing')mosaicCurtain.hidden=true},700);
 }),600);
}
function resetMosaic3D(){
 if(mosaicExitTimer!==null){clearTimeout(mosaicExitTimer);mosaicExitTimer=null}
 mosaicFrame.hidden=true;mosaicFrame.removeAttribute('src');mosaicCurtain.hidden=true;
 mosaicCurtain.classList.remove('clear');document.body.classList.remove('mosaic-active');
}
function enterMosaic3D(){
 saveChapter('mosaic3d');
 mode='mosaic3d';held.clear();player.vx=0;$('#hud').hidden=true;$('.chapter').hidden=true;
 mosaicCurtain.hidden=false;mosaicCurtain.classList.remove('clear');
 mosaicFrame.hidden=false;document.body.classList.add('mosaic-active');
 mosaicFrame.src='mosaic-3d/index.html?embedded=1&v=3';
}
function resetWalking3D(){
 if(walkingExitTimer!==null){clearTimeout(walkingExitTimer);walkingExitTimer=null}
 walkingFrame.hidden=true;walkingFrame.removeAttribute('src');document.body.classList.remove('walking-active');
}
function enterWalking3D(){
 saveChapter('walking3d');
 mode='walking3d';held.clear();player.vx=0;$('#hud').hidden=true;$('.chapter').hidden=true;
 mosaicCurtain.hidden=false;mosaicCurtain.classList.remove('clear');
 walkingFrame.hidden=false;document.body.classList.add('walking-active');
 walkingFrame.src='walking-strangers-3d/index.html?embedded=1&v=5';
}
function exitWalking3D(){
 if(mode!=='walking3d')return;
 mode='walking3d-exit';mosaicCurtain.classList.remove('clear');
 walkingExitTimer=setTimeout(()=>withGameScene('classroom',()=>{
  walkingExitTimer=null;resetWalking3D();walkingCompleted=true;
  player.x=CLASSROOM_START+34;player.y=310-HERO_H;player.vx=player.vy=0;player.grounded=true;player.face=1;
  camera=CLASSROOM_START;mode='playing';syncWorld();saveChapter('classroom');canvas.focus();
  requestAnimationFrame(()=>requestAnimationFrame(()=>mosaicCurtain.classList.add('clear')));
  setTimeout(()=>{if(mode==='playing')mosaicCurtain.hidden=true},700);
 }),600);
}
function exitMosaic3D(){
 if(mode!=='mosaic3d')return;
 mode='mosaic3d-exit';mosaicCurtain.classList.remove('clear');
 mosaicExitTimer=setTimeout(()=>withGameScene('nevermind',()=>{
  mosaicExitTimer=null;mosaicFrame.hidden=true;mosaicFrame.removeAttribute('src');
  document.body.classList.remove('mosaic-active');
  player.x=NEVERMIND_START+110;player.y=-130;player.vx=0;player.vy=100;nevermindArrival=true;
  player.grounded=false;player.face=1;camera=NEVERMIND_START;
  mode='playing';syncWorld();canvas.focus();
  requestAnimationFrame(()=>requestAnimationFrame(()=>mosaicCurtain.classList.add('clear')));
  setTimeout(()=>{if(mode==='playing')mosaicCurtain.hidden=true},700);
 }),600);
}
window.addEventListener('message',event=>{
 if(event.source!==mosaicFrame.contentWindow||!event.data||typeof event.data!=='object')return;
 if(event.data.type==='vanishing-mosaic-ready'&&mode==='mosaic3d'){
  mosaicCurtain.classList.add('clear');mosaicFrame.focus();
  loadGameScene('nevermind','low');
 }
 if(event.data.type==='vanishing-mosaic-complete'){
  if(mode==='paused'&&pauseReturn==='mosaic3d')pause();
  exitMosaic3D();
 }
 if(event.data.type==='vanishing-pause-request'&&mode==='mosaic3d')pause();
});
window.addEventListener('message',event=>{
 if(event.source!==walkingFrame.contentWindow||!event.data||typeof event.data!=='object')return;
 if(event.data.type==='vanishing-walking-ready'&&mode==='walking3d'){
  mosaicCurtain.classList.add('clear');walkingFrame.focus();
  loadGameScene('classroom','low');
 }
 if(event.data.type==='vanishing-walking-complete'){
  if(mode==='paused'&&pauseReturn==='walking3d')pause();
  exitWalking3D();
 }
 if(event.data.type==='vanishing-pause-request'&&mode==='walking3d')pause();
});
walkingFrame.addEventListener('load',()=>{
 if(mode==='walking3d')setTimeout(()=>{if(mode==='walking3d')mosaicCurtain.classList.add('clear')},1400);
});
window.addEventListener('message',event=>{
 if(event.source!==lockersFrame.contentWindow||!event.data||typeof event.data!=='object')return;
 if(event.data.type==='vanishing-lockers-ready'&&mode==='lockers'){
  mosaicCurtain.classList.add('clear');lockersFrame.focus();
  loadGameScene('clock','low');
 }
 if(event.data.type==='vanishing-lockers-complete'){
  if(mode==='paused'&&pauseReturn==='lockers')pause();
  exitLockers();
 }
 if(event.data.type==='vanishing-lockers-pause-request'&&mode==='lockers')pause();
});
lockersFrame.addEventListener('load',()=>{
 if(mode==='lockers')setTimeout(()=>{if(mode==='lockers')mosaicCurtain.classList.add('clear')},1400);
});
mosaicFrame.addEventListener('load',()=>{
 if(mode==='mosaic3d')setTimeout(()=>{
  if(mode==='mosaic3d')mosaicCurtain.classList.add('clear');
 },1400);
});
let player={x:120,y:310-HERO_H,vx:0,vy:0,w:HERO_W,h:HERO_H,grounded:false,face:1};
const floors=[[0,LENGTH]];
const stairPlatforms=Array.from({length:16},(_,i)=>({x:65+i*9,y:150+i*10,w:9,h:4}));
const platforms=[
 {x:1040,y:270,w:80,h:40,a:'trunk'},
 {x:615,y:265,w:72,h:36,a:'books'},
 {x:1900,y:174,w:72,h:36,a:'books'},
 {x:2610,y:274,w:72,h:36,a:'books'},
 {x:3130,y:244,w:80,h:40,a:'trunk'},
 {x:3550,y:246,w:72,h:36,a:'books'},{x:3680,y:282,w:80,h:40,a:'trunk'}
];
// Keep one visit to each guest and every key inside a compact room.
platforms.splice(0,platforms.length,...platforms.filter(p=>p.x<LENGTH-250));
const roomBookLocations=[];
const variantNumbers={books:0};
for(const p of platforms){
 p.h=p.a==='trunk'?60:50;
 p.y=310-p.h;
 if(p.a==='books'){
  const number=++variantNumbers.books;
  const variant={1:1,2:3,3:4}[number]??number;
  p.render=`room-furniture-${variant+1}`;
  roomBookLocations.push({x:[180,1950,2670][number-1],id:`room-books-${variant}`,w:50+(number%3)*4,h:22+(number%2)*5});
 }else if(p.a==='trunk'){
  p.render=`room-trunk-${({1040:1,1300:2,2310:5,2780:6,3130:7})[p.x]}`;
 }
}
const keys=[{x:3170,y:265,got:false,active:false,spawnAt:-1}];
const keyElevation=k=>{
 const lift=Math.max(0,Math.min(1,(time-k.spawnAt-.22)/.72));
 return k.y-lift*(31+8*Math.sin((time-k.spawnAt)*2.8));
};
const shadows=[{x:2400,min:2320,max:2530,v:25}];
const npcs=[
 {x:1550,kind:'npc-standing-1',launchedAt:-1},
 {x:1970,kind:'npc-standing-2',launchedAt:-1},
 {x:2460,kind:'npc-standing-3',launchedAt:-1},
 {x:3000,kind:'npc-standing-4',launchedAt:-1}
];
const poseAssets=(outfit,variants)=>variants.map(variant=>`hero-${outfit}-${variant}`);
const regularPoses=['sheet','idle-sheet','jump-sheet','run24','walk24','idle8'];
const brideAssets=poseAssets('bride',['idle8','walk24','run24','jump8']);
const roomAssets=[
 'labyrinth-door','key','floor','birthday-banner',...['red','violet','black','blue'].map(color=>`balloon-${color}`),
 'birthday-cake','queen-card','door-rug','toy-mountain','room-trunk-front','room-trunk-7','room-trunk-7-open',
 'stair-left-legs',...npcs.map(guest=>guest.kind),'carved-chair','rescue-doll','doll-profile-walk','cake-knife',
 'hero-red-cut8','painted-sconce','painted-stair-panel','painted-staircase-v2','hero-stairs-sheet','door-doll-closeup',
 'painting','painting-before','cake-table',...Array.from({length:5},(_,i)=>`painting-figure-${i+1}`),
 ...poseAssets('red',regularPoses),...poseAssets('white',regularPoses),'hero-red-overhead6','room-tossed-toy',
 ...roomBookLocations.map(book=>book.id),...platforms.filter(platform=>platform.a==='books').map(platform=>platform.render),
 'wallpaper'
];
const paintedRoomProps={
 'labyrinth-door':'painted-door','cake-table':'painted-table',
 'carved-chair':'painted-chair-front','worn-books':'painted-books','trunk':'painted-trunk',
 'winter-dress':'winter-dress-motion','class-slatted-window':'class-slatted-window-v2','key':'painted-key'
};
const imageName=id=>paintedRoomProps[id]||id;
const sceneAssets={
 room:roomAssets,
 nevermind:[...BlueNevermind.assets,...poseAssets('mosaic',regularPoses.filter(p=>p!=='idle8'))],
 classroom:[...BlueClassroom.assets,...poseAssets('class',regularPoses),'hero-class-idle8-hd'],
 clock:poseAssets('clock',['walk24','run24','jump8']),
 winter:[...BlueWinter.assets,...poseAssets('winter',regularPoses),'winter-panorama','mirror-creature','key','lighter-frames',
  'hero-winter-hand-lighter12','hero-winter-lighter-walk24','hero-winter-lighter-run24',
  'winter-heart-exchange6','winter-heart-flee','winter-heart-flee4'],
 cave:['cave-panorama',...poseAssets('cave',regularPoses),'lighter-frames',
  'hero-cave-lighter-walk24','hero-cave-lighter-idle8','hero-cave-lighter-run24'],
 beyond:[...BlueBeyond.assets,...brideAssets,'beyond-forest-day','beyond-forest-evening'],
 superstition:[...BlueSuperstition.assets,...brideAssets],
 'under-your-spell':[...BlueUnderYourSpell.assets,...brideAssets],
};
const jpgAssets={wallpaper:'wall-reference.jpg',
 ...Object.fromEntries(['beyond-forest-day','beyond-forest-evening','winter-panorama','cave-panorama']
  .map(name=>[name,`${name}.jpg`]))};
const svgAssets=new Set(['superstition-cover-silhouettes',...Array.from({length:5},(_,i)=>`painting-figure-${i+1}`)]);
const versionedAsset=(file,version='202612')=>`assets/${globalThis.VanishingAssetPaths?.[file]||file}?v=${version}`;
const sceneLoads=new Map(),loadedScenes=new Set(),assetLoads=new Map();
function loadGameAsset(name,priority){
 if(!assetLoads.has(name)){
  assetLoads.set(name,new Promise(resolve=>{
   const image=new Image();
   if('fetchPriority' in image)image.fetchPriority=priority;
   image.onload=()=>{images[name]=image;resolve(true)};
   image.onerror=()=>{assetLoads.delete(name);resolve(false)};
   image.src=versionedAsset(jpgAssets[name]||`${imageName(name)}.${svgAssets.has(name)?'svg':'png'}`);
  }));
 }
 return assetLoads.get(name);
}
function loadGameScene(id,priority='auto'){
 if(id==='clock'&&!clockBackdrop.hasAttribute('src'))clockBackdrop.src=versionedAsset('clock-spiral.svg','202612c');
 if(!sceneLoads.has(id)){
  const files=[...new Set(sceneAssets[id])];
  sceneLoads.set(id,Promise.all(files.map(name=>loadGameAsset(name,priority))).then(results=>{
   if(!results.every(Boolean))return false;
   loadedScenes.add(id);
   return true;
  }));
 }
 return sceneLoads.get(id);
}
const loadScreen=$('#asset-loading'),loadMessage=$('#asset-loading-message'),loadRetry=$('#asset-loading-retry');
let pendingScene=null;
function withGameScene(id,finish){
 if(!id||loadedScenes.has(id)){finish();return}
 const request={id,finish};
 pendingScene=request;held.clear();jumpBuffer=0;
 document.body.classList.add('assets-loading');
 async function attempt(retry=false){
  loadScreen.hidden=mode==='intro'&&!gameReady;loadRetry.hidden=true;
  loadMessage.textContent='Loading the scene…';
  if(retry)sceneLoads.delete(id);
  const ok=await loadGameScene(id);
  if(pendingScene!==request)return;
  if(!ok){
   loadScreen.hidden=false;
   loadMessage.textContent='Some game images could not load.';
   loadRetry.hidden=false;loadRetry.focus();
   return;
  }
  pendingScene=null;loadScreen.hidden=true;
  document.body.classList.remove('assets-loading');
  finish();
 }
 loadRetry.onclick=()=>attempt(true);
 attempt();
}
function preloadNextScene(){
 if(world==='room'||world==='nevermind')return;
 const current=sceneAt(player.x);
 if(current.end-player.x>1400)return;
 const next=scenes[scenes.indexOf(current)+1];
 if(next&&!sceneLoads.has(next.id))loadGameScene(next.id,'low');
}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
function sprite(name,x,y,w,h){const a=images[name];if(a)ctx.drawImage(a,Math.round(x),Math.round(y),w||a.width,h||a.height)}
function tone(f,d=.1,type='sine',volume=.05){if(!sound)return;audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(f,audio.currentTime);g.gain.setValueAtTime(volume,audio.currentTime);g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+d);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+d)}
const touchLayout=matchMedia('(pointer: coarse), (max-width: 760px)');
const touchDeck=$('#touch-deck'),touchHint=$('#touch-hint'),actButton=$('[data-key="KeyE"]');
let viewWidth=0,viewHeight=0;
new ResizeObserver(([{contentRect}])=>{
 viewWidth=contentRect.width;
 viewHeight=contentRect.height;
 updateSceneFraming();
}).observe($('#viewport'));
function mobileSceneCrop(){
 if(!touchLayout.matches||!viewWidth||!viewHeight)return null;
 const width=Math.min(W,H*viewWidth/viewHeight),height=Math.min(H,W*viewHeight/viewWidth);
 const x=player.x+player.w/2-camera;
 return {x:Math.max(0,Math.min(W-width,x-width/2)),y:(H-height)/2,width,height};
}
function updateSceneFraming(){
 const crop=mobileSceneCrop();
 if(crop&&W-crop.width>=1){
  canvas.style.setProperty('--scene-focus',`${(100*crop.x/(W-crop.width)).toFixed(2)}%`);
 }
}
function showClockBackdrop(lift){
 const visible=clockBackdropReady&&viewWidth>0&&viewHeight>0&&
  (world==='clock'||world==='winter'&&camera<=WINTER_START+80);
 if(clockBackdrop.hidden===visible){
  clockBackdrop.hidden=!visible;
  syncClockPlayback();
 }
 if(!visible)return false;
 const scale=touchLayout.matches?Math.max(viewWidth/W,viewHeight/H):Math.min(viewWidth/W,viewHeight/H);
 const width=W*scale,height=H*scale;
 const left=(viewWidth-width)/2;
 const top=(viewHeight-height)/2-lift*scale;
 const style=clockBackdrop.style;
 for(const [key,value] of Object.entries({width,height,left,top})){
  const px=`${value.toFixed(2)}px`;
  if(style[key]!==px)style[key]=px;
 }
 return true;
}
function chairObjective(){
 const jump=touchLayout.matches?'tap Jump':'press Space';
 const raised=npcs.filter(chair=>chair.launchedAt>=0).length;
 return `Stand under a floating chair and ${jump}. Raise all four to reveal the key (${raised}/${npcs.length}).`;
}
function nearWinterMirror(){
 const center=player.x-WINTER_START+player.w/2;
 return [635,1778].some(x=>Math.abs(center-x)<88);
}
function currentObjective(){
 const chapter=activeFrame() ? mode : mode==='paused'&&activeFrame(pauseReturn) ? pauseReturn : world;
 const hints={
  mosaic3d:'Follow the compass and awaken the four icons in order. Then climb the steps to the rabbit.',
  walking3d:'Collect four rabbits to open the house. Stop near a rising shadow to read its clue.',
  lockers:'Switch lanes to collect ten black apples. Jump over cases and chairs. Follow the silver marks to the exit.',
  nevermind:'Walk through all five panels of light.',
  classroom:'Approach the seated girl and help her up, then follow the corridor.',
  clock:'Follow the passage toward the winter woods.',
  winter:lighterCollected?'Follow the woods to the cave.':'Find a tall mirror and look inside to take the lighter.',
  cave:'Follow the light at the far end of the tunnel.',
  beyond:'Follow the procession through the trees.',
  superstition:'Continue along the shore past the silhouettes.',
  'under-your-spell':'Find the gravestone in the mist.'
 };
 if(chapter!=='room')return hints[chapter]||'Follow the path to the right.';
 if(!rescue.knife)return rescue.candleLit?'Approach the cake table and blow out the candle.':'Take the knife from the cake table.';
 if(toysCleared<TOY_ACTIONS||mode==='toy-clear')return `Clear the toy pile with five throws (${toysCleared}/${TOY_ACTIONS}).`;
 if(!rescue.done)return player.x+player.w/2<rescue.x-82
  ?'Walk right to the hanging doll.' : 'Stand near the hanging doll and cut its rope.';
 if(!keys[0].active)return chairObjective();
 if(!keys[0].got)return 'Take the floating key from the open chest.';
 return 'Open the door at the end of the room.';
}
function nearbyAction(){
 const center=player.x+player.w/2;
 if(world==='winter'&&!lighterCollected&&nearWinterMirror())return 'Look into the mirror';
 if(world==='classroom'&&BlueClassroom.canHelp(player.x-CLASSROOM_START))return 'Help her stand';
 if(world!=='room')return '';
 if(player.grounded&&!rescue.knife&&Math.abs(center-BlueRescue.tableX)<=72){
  return rescue.candleLit?'Blow out the candle':'Take the knife';
 }
 if(player.grounded&&toysCleared<TOY_ACTIONS&&Math.abs(center-TOY_EDGE)<84)return `Clear the toys (${toysCleared}/${TOY_ACTIONS})`;
 if(player.grounded&&rescue.knife&&rescue.state==='hanging'&&Math.abs(center-rescue.x)<=82)return 'Cut the rope';
 if(!doorOpen&&keys[0].got&&Math.abs(center-DOOR_CENTER)<90)return 'Open the door';
 return '';
}
function updateTouchDeck(){
 const visible=!pendingScene&&touchLayout.matches&&['playing','toy-clear','rescue','winter-reach'].includes(mode);
 touchDeck.hidden=!visible;
 if(mode!=='playing')roomStick.reset();
 if(!visible)return;
 const action=mode==='playing' ? nearbyAction() : '';
 const label=action ? `Tap · ${action}` : currentObjective();
 if(touchHint.textContent!==label)touchHint.textContent=label;
 actButton.toggleAttribute('data-available', Boolean(action));
}
function toast(t){$('#toast').textContent=t;$('#toast').classList.add('show');toastTimer=3.5}
function count(){return keys.filter(k=>k.got).length}
function updateHud(){const n=count();$('#key-count').textContent=`${n} / ${keys.length}`;$('#chapter').textContent=n===keys.length?'THE DOOR IS CLOSE':'ROOM OF FORGOTTEN TOYS'}
function start(){
 if(!gameReady)return;
 clearCheckpoint();
 beginDream();
}
function beginDream(){
 pendingScene=null;loadScreen.hidden=true;document.body.classList.remove('assets-loading');
 document.body.dataset.scene='room';
 clockBackdrop.hidden=true;syncClockPlayback();
 usingTeleport=false;
 resetMosaic3D();
 resetWalking3D();walkingCompleted=false;resetLockers();lockersCompleted=false;
 nevermindArrival=false;
 keys.forEach(k=>{k.got=false;k.active=false;k.spawnAt=-1;k.y=265});npcs.forEach(n=>n.launchedAt=-1);checkpoint=210;world='room';doorOpen=false;doorOpenedAt=-1;rescue=BlueRescue.create();Object.assign(heroMotion,BlueHeroMotion.create());
 BlueSuperstition.reset();BlueClassroom.reset();
 scissorVision=0;hatchTime=0;hatchX=0;lighterCollected=false;lighterCollectedAt=-1;lighterOutAt=-1;coyote=0;
 toysCleared=0;toyThrowAt=-1;toysThrown=[];winterSceneAt=-1;chairHintShown=false;BlueWinter.reset();
 shadows[0].x=2400;shadows[0].v=25;
 player={x:34,y:145-HERO_H,vx:0,vy:0,w:HERO_W,h:HERO_H,grounded:true,face:1};camera=0;particles.length=0;mode='arrival';arrivalTime=0;held.clear();jumpBuffer=0;acc=0;
 $('#intro').hidden=true;$('#win').hidden=true;$('#pause').hidden=true;$('#hud').hidden=false;$('.chapter').hidden=false;$('#room-tag').hidden=false;$('#tool-status').hidden=false;$('#key-count').parentElement.hidden=false;$('#pause-btn').hidden=false;$('#pause-btn').textContent='Ⅱ';updateHud();canvas.focus();toast('Blow out the candle and take the knife from the table.');tone(220,.7)
}
function activeFrame(state=mode){
 if(state==='mosaic3d')return mosaicFrame;
 if(state==='walking3d')return walkingFrame;
 if(state==='lockers')return lockersFrame;
 return null;
}
function pause(){
 if(pendingScene)return;
 if(mode==='paused'){
  mode=pauseReturn;$('#pause').hidden=true;$('#pause-btn').textContent='Ⅱ';
  syncClockPlayback();
  const frame=activeFrame();
  if(frame){
   frame.contentWindow.postMessage({type:'vanishing-pause-state',paused:false},'*');
   frame.focus();
  }else canvas.focus();
  return;
 }
 const frame=activeFrame();
 if(!['playing','arrival','rescue','toy-clear','winter-reach'].includes(mode)&&!frame)return;
 if(frame&&!mosaicCurtain.classList.contains('clear'))return;
 pauseReturn=mode;mode='paused';held.clear();jumpBuffer=0;acc=0;
 syncClockPlayback();
 if(frame)frame.contentWindow.postMessage({type:'vanishing-pause-state',paused:true},'*');
 $('#pause').hidden=false;$('#pause-btn').textContent='▶';$('#resume-btn').focus();
}
function respawn(){player.x=world==='room'?checkpoint:Math.max(100,player.x-80);player.y=310-HERO_H;player.vx=player.vy=0;player.grounded=true;camera=Math.max(0,Math.min(currentLength()-W,player.x-210));flash=.3;held.clear();tone(90,.3,'triangle');toast('The light returned you to the floor.')}
function interact(){if(mode!=='playing')return;
 if(world==='classroom'){
  if(BlueClassroom.interact(player.x-CLASSROOM_START,time))toast('Help her stand. Walk together to the board.');
  return;
 }
 if(world==='winter'){
  if(nearWinterMirror()&&!lighterCollected){lighterCollected=true;lighterCollectedAt=time;tone(500,.22);toast('You found a lighter in the mirror. It will light the cave.')}
  else if(!lighterCollected)toast('Find one of the tall mirrors in the woods.');
  return;
 }
 if(world!=='room')return;
 if(BlueRescue.tableInteract(rescue,player,time,toast,burst)){if(rescue.knife)scissorVision=1.25;return}
 if(toysCleared<TOY_ACTIONS&&player.grounded&&Math.abs(player.x+player.w/2-TOY_EDGE)<84){
  toyThrowAt=time;mode='toy-clear';player.vx=0;player.face=1;held.clear();return;
 }
 if(BlueRescue.interact(rescue,player,camera,toast)){if(rescue.state==='cutting'){mode='rescue';held.clear();player.vx=0;tone(430,.15,'triangle')}return}
 const chair=npcs.find(n=>n.launchedAt<0&&Math.abs(player.x+player.w/2-n.x)<68);
 if(chair){toast(chairObjective());return}
 if(Math.abs(player.x+player.w/2-DOOR_CENTER)<90){
  if(count()!==keys.length){toast('The door needs the room key.');return}
  if(!doorOpen){doorOpen=true;doorOpenedAt=time;hatchTime=0;hatchX=Math.max(DOOR_X-96,Math.min(DOOR_X+55,player.x+player.w/2));player.vx=0;mode='hatch';held.clear();tone(220,.6);toast('The key turned. Dolls behind the door open a hatch.')}
 }else toast('Find the door at the end of the room.');
}
function burst(x,y){for(let i=0;i<20;i++)particles.push({x,y,vx:(Math.random()-.5)*70,vy:-Math.random()*75,life:.5+Math.random()*.6})}
function step(dt){
 if(mode==='paused'||pendingScene)return;
 time+=dt;scissorVision=Math.max(0,scissorVision-dt);
 if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$('#toast').classList.remove('show')}flash=Math.max(0,flash-dt);
 if(mode==='toy-clear'){
  const age=time-toyThrowAt;
  if(age>=TOY_RELEASE&&toysThrown.at(-1)?.started!==toyThrowAt){
   toysThrown.push({x:player.x+player.w/2-22,started:toyThrowAt});
   toysCleared++;tone(160+toysCleared*17,.16,'triangle',.035);
   toast(toysCleared===TOY_ACTIONS?'The way to the doll is clear.':`Toys cleared ${toysCleared} / ${TOY_ACTIONS}`);
  }
  if(age>=.98){mode='playing';canvas.focus()}
  return;
 }
 if(mode==='winter-reach'){
  if(time-winterSceneAt>=BlueWinter.exchangeDuration){mode='playing';canvas.focus()}
  return;
 }
 if(mode==='hatch'){
  hatchTime+=dt;player.vx=0;
  if(hatchTime>1.08)player.y+=Math.min(350,60+(hatchTime-1.08)*330)*dt;
  if(hatchTime>=2.15)enterMosaic3D();
  return;
 }
 if(world==='room'&&(mode==='playing'||mode==='rescue')){
  BlueRescue.update(rescue,dt,time,player,camera,toast,burst);
  $('#knife-status').textContent=rescue.done?'The dolls are free':rescue.knife?'Knife taken':rescue.candleLit?'Blow out candle':'Take knife';
 }
 if(mode==='rescue'){if(rescue.done){mode='playing';canvas.focus()}return}
 if(mode==='arrival'){
  arrivalTime+=dt;const pose=BlueHeroMotion.stairs(arrivalTime);
  player.x=pose.center-HERO_W/2;player.y=pose.baseline-HERO_H;player.vx=11/.26;player.face=1;heroMotion.stairs=pose;
  BlueHeroMotion.advance(heroMotion,dt,player.vx);
  if(pose.done){player.x=pose.center-HERO_W/2;player.y=310-HERO_H;player.vx=player.vy=0;player.grounded=true;mode='playing';heroMotion.stairs=null;heroMotion.blend=0;held.clear();toast('Approach the cake table. Blow out the candle and take the knife.')}
  return;
 }
 if(mode!=='playing')return;
 jumpBuffer=Math.max(0,jumpBuffer-dt);coyote=Math.max(0,coyote-dt);
 const keyboardDirection=Number(held.has('ArrowRight')||held.has('KeyD'))-Number(held.has('ArrowLeft')||held.has('KeyA'));
 const {x:touchX,sprinting}=roomStick.axis;
 const direction=(sprinting?Math.sign(touchX):touchX)||keyboardDirection;
 const sprint=sprinting||held.has('ShiftLeft')||held.has('ShiftRight');
 const targetSpeed=direction*(sprint?245:SPEED);
 const change=(direction?1100:1500)*dt;
 player.vx+=Math.max(-change,Math.min(change,targetSpeed-player.vx));
 if(Math.abs(player.vx)>8)player.face=Math.sign(player.vx);
 heroMotion.stairs=null;BlueHeroMotion.advance(heroMotion,dt,player.vx);
 if(player.grounded)coyote=.1;
 if(jumpBuffer>0&&coyote>0){player.vy=-JUMP;player.grounded=false;coyote=0;jumpBuffer=0;heroMotion.jumpStarted=time;tone(180,.12,'triangle',.025)}
 const wasGrounded=player.grounded,previousY=player.y,previousX=player.x;player.x+=player.vx*dt;player.x=Math.max(0,Math.min(currentLength()-player.w,player.x));if(!doorOpen)player.x=Math.min(player.x,DOOR_X+50-player.w);
 if(world==='room'&&toysCleared<TOY_ACTIONS&&player.x>TOY_EDGE-player.w){
  player.x=TOY_EDGE-player.w;player.vx=0;
  if(toastTimer<=0&&!touchLayout.matches)toast(`E — clear the toys (${toysCleared} / ${TOY_ACTIONS})`);
 }
 if(previousX>=NEVERMIND_START&&player.x<NEVERMIND_START){player.x=NEVERMIND_START;player.vx=0}
 if(previousX>=CLASSROOM_START&&player.x<CLASSROOM_START){player.x=CLASSROOM_START;player.vx=0}
 if(lockersCompleted&&previousX>=CLOCK_START&&player.x<CLOCK_START){player.x=CLOCK_START;player.vx=0}
 if(!lighterCollected&&previousX<CAVE_START&&player.x>CAVE_START-player.w-8){
  player.x=CAVE_START-player.w-8;player.vx=0;
  if(toastTimer<=0)toast('The cave is dark. Find the lighter in a mirror.');
 }
 const nextWorld=sceneAt(player.x).id;
 if(nextWorld!==world&&!loadedScenes.has(nextWorld)&&!(nextWorld==='classroom'&&!walkingCompleted)){
  player.x=previousX;player.vx=0;
  withGameScene(nextWorld,()=>{});
  return;
 }
 syncWorld();preloadNextScene();player.vy=Math.min(500,player.vy+GRAVITY*dt);player.y+=player.vy*dt;player.grounded=false;
 if(mode==='playing'&&world==='classroom'&&!lockersCompleted&&player.x>=LOCKERS_START){enterLockers();return}
 const solids=platforms.concat(stairPlatforms,[{x:0,y:310,w:TOTAL_LENGTH,h:50}]);
 for(const p of solids){if(player.x+player.w>p.x+1&&player.x<p.x+p.w-1&&player.vy>=0&&previousY+player.h<=p.y+2&&player.y+player.h>=p.y){player.y=p.y-player.h;player.vy=0;player.grounded=true}}
 if(player.grounded&&!wasGrounded)heroMotion.landUntil=time+.13;
 if(player.y>430){respawn();return}
 if(world==='winter'&&winterSceneAt<0&&player.grounded&&Math.abs(player.x+player.w/2-WINTER_START-BlueWinter.exchangeX)<28){
  winterSceneAt=time;BlueWinter.beginExchange(time);
  mode='winter-reach';player.x=WINTER_START+BlueWinter.exchangeX-player.w/2;player.vx=player.vy=0;player.face=1;
  held.clear();toast('The pendant fits the heart-shaped lock.');return;
 }

 if(world==='room'&&rescue.done&&!touchLayout.matches&&!chairHintShown&&toastTimer<=0&&
    npcs.some(n=>n.launchedAt<0&&Math.abs(player.x+player.w/2-n.x)<110)){
  chairHintShown=true;toast(chairObjective());
 }
 if(world==='room'&&!player.grounded&&player.vy<0&&player.y<175){
  for(let i=0;i<npcs.length;i++){
   const n=npcs[i];if(n.launchedAt>=0||Math.abs(player.x+player.w/2-n.x)>47)continue;
   n.launchedAt=time;burst(n.x,193);tone(310+i*55,.34,'sine',.035);
   toast('The chair and its guest rose to the ceiling.');
   if(!keys[0].active&&npcs.every(guest=>guest.launchedAt>=0)){
    keys[0].active=true;keys[0].spawnAt=time;toast('All four chairs have risen. Take the key from the open chest.');
   }
  }
 }
 if(world==='under-your-spell'&&player.grounded&&Math.abs(player.x+player.w/2-(SPELL_START+BlueUnderYourSpell.stoneX+59))<75){
  mode='won';$('#win').hidden=false;held.clear();if(!usingTeleport)clearCheckpoint();
  $('#pause-btn').hidden=true;$('#again-btn').focus();return;
 }
 if(world==='cave'&&lighterCollected&&lighterOutAt<0&&player.x>CAVE_START+BlueCave.length-235){lighterOutAt=time;toast('The lighter went out near the light.');tone(110,.25,'triangle',.025)}
 if(world==='room'&&player.grounded&&player.y+player.h===310){const light=Math.floor(player.x/1600)*1600+30;if(light>checkpoint&&light<LENGTH-300){checkpoint=light;toast('The light remembers you.');burst(player.x,290)}}
 if(world==='room')for(const k of keys){if(!k.active||k.got||time-k.spawnAt<.65)continue;const y=keyElevation(k);if(Math.abs(player.x+player.w/2-k.x)<player.w/2+15&&y>player.y-12&&y<player.y+player.h+12){k.got=true;burst(k.x,y);updateHud();tone(660,.4);setTimeout(()=>tone(880,.5),80);toast('Key found in the chest. Open the door.')}}
 if(world==='room')for(const s of shadows){s.x+=s.v*dt;if(s.x>s.max){s.x=s.max;s.v=-Math.abs(s.v)}if(s.x<s.min){s.x=s.min;s.v=Math.abs(s.v)}if(Math.abs(player.x+player.w/2-s.x)<player.w/2+9&&player.y+player.h>299){respawn();return}}
 for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=90*dt;p.life-=dt;if(p.life<=0)particles.splice(i,1)}
 const currentScene=sceneAt(player.x),leftLimit=currentScene.separateEntry?currentScene.start:0;
 camera+=(Math.max(leftLimit,Math.min(world==='room'?LENGTH-W:currentLength()-W,player.x-225))-camera)*Math.min(1,dt*5);
 $('#room-tag').textContent=`ONE CONTINUOUS LEVEL · ${Math.round(player.x/LENGTH*100)}%`;
 if(!touchLayout.matches&&toastTimer<=0){
  const action=nearbyAction();
  if(action)toast(`E — ${action}`);
 }
}
function wallpaper(){
 rect(0,0,W,H,'#14263e');
 if(images.wallpaper){
  // Original damask wallpaper, sampled away from the damaged patch and frames.
  const width=144,offset=-(camera*.22)%(width*2);
  for(let i=-2;i<7;i++){ctx.save();ctx.translate(offset+i*width,0);if(Math.abs(i)%2){ctx.translate(width,0);ctx.scale(-1,1)}ctx.drawImage(images.wallpaper,128,0,284,540,0,-28,width,285);ctx.restore()}
  const shade=ctx.createLinearGradient(0,0,0,310);shade.addColorStop(0,'#020b1655');shade.addColorStop(.6,'#06152522');shade.addColorStop(1,'#08182ae0');ctx.fillStyle=shade;ctx.fillRect(0,0,W,310);
 }else{
  for(let y=8;y<240;y+=27)for(let x=-40;x<W+40;x+=26){const px=x-Math.round(camera*.2)%26;ctx.fillStyle='#33536b';ctx.fillRect(px+11,y,3,3);ctx.fillRect(px+5,y+7,3,8);ctx.fillRect(px+19,y+7,3,8);ctx.fillRect(px+8,y+18,12,2)}
 }
 rect(0,247,W,63,'#14283c');rect(0,245,W,4,'#52697a');rect(0,251,W,2,'#09182a');for(let x=-110;x<W+110;x+=108){const px=x-Math.round(camera*.22)%108;rect(px,256,78,49,'#0c1c30');rect(px+4,260,70,1,'#3c5368')}
}
function drawHero(x,y,frame,face=1){
 const center=x+HERO_W/2,feet=y+HERO_H;
 ctx.save();ctx.translate(center,feet);ctx.scale(HERO_SCALE,HERO_SCALE);ctx.translate(-center,-feet);
 try{
 if(mode==='toy-clear'&&images['hero-red-overhead6']){
  const age=time-toyThrowAt;
  const throwFrame=age<.16?0:age<.31?1:age<TOY_RELEASE?2:age<.66?3:age<.81?4:5;
  if(throwFrame<3){
   const [handX,handY,angle]=[[27,-10,-.38],[20,-44,.21],[33,-94,.42]][throwFrame];
   drawRoomToy(toysCleared,center+handX,feet+handY,angle,23);
  }
  ctx.drawImage(images['hero-red-overhead6'],throwFrame*160,0,160,128,center-79,feet-124,160,128);
  return;
 }
 if(world==='winter'&&lighterCollected&&lighterOutAt<0&&images['hero-winter-hand-lighter12']){
  const row=Math.abs(player.vx)<8?0:heroMotion.run>.52?2:1;
  const f=row?Math.floor(heroMotion.phase/(Math.PI*2)*4)%4:Math.floor(time*4)%4;
  ctx.save();ctx.translate(center,feet);ctx.scale(face,1);
  ctx.drawImage(images['hero-winter-hand-lighter12'],(row*4+f)*160,0,160,112,-77,-110,160,112);
  ctx.restore();
  if(winterSceneAt<0)winterPendant(center,feet,face,true);
  return;
 }
 if(sceneAt(player.x).id==='clock'&&images['hero-clock-walk24']){
  const phase=((heroMotion.phase/(Math.PI*2))%1+1)%1;
  const index=mode==='playing'&&Math.abs(player.vx)>8?Math.floor(phase*24)%24:6;
  const running=mode==='playing'&&player.grounded&&heroMotion.run>.52&&Math.abs(player.vx)>8&&images['hero-clock-run24'];
  const jumping=mode==='playing'&&(!player.grounded||time<heroMotion.landUntil)&&images['hero-clock-jump8'];
  ctx.save();ctx.translate(x+HERO_W/2,y+HERO_H-112);ctx.scale(face,1);
  if(jumping){
   const jumpIndex=player.grounded?(heroMotion.landUntil-time>.065?6:7):
    time-heroMotion.jumpStarted<.07?0:player.vy<-260?1:player.vy<-100?2:player.vy<80?3:player.vy<230?4:5;
   ctx.drawImage(images['hero-clock-jump8'],jumpIndex*160,0,160,112,-80,0,160,112);
  }else if(running)ctx.drawImage(images['hero-clock-run24'],index*160,0,160,112,-80,0,160,112);
  else ctx.drawImage(images['hero-clock-walk24'],index*96,0,96,112,-48,0,96,112);
  ctx.restore();return;
 }
 if(['beyond','superstition','under-your-spell'].includes(sceneAt(player.x).id)){
  const a=BlueHeroMotion.sample(heroMotion,mode==='playing'?acc:0);
  let state='idle8',index=Math.floor(time*8)%8;
  if(!player.grounded){state='jump8';index=time-heroMotion.jumpStarted<.08?0:player.vy<-255?1:player.vy<-85?2:player.vy<90?3:player.vy<255?4:5}
  else if(Math.abs(player.vx)>8){state=a.run>.52?'run24':'walk24';index=Math.floor((((a.phase/(Math.PI*2))%1+1)%1)*24)%24}
  const sheet=images[`hero-bride-${state}`];
  if(sheet){ctx.save();ctx.translate(x+HERO_W/2,y+HERO_H-112+(state==='jump8'?0:3));ctx.scale(face,1);
   ctx.drawImage(sheet,index*160,0,160,112,-80,0,160,112);ctx.restore();return}
 }
 if(sceneAt(player.x).id==='nevermind'){
  const currentMember=BlueNevermind.memberAt(player.x-NEVERMIND_START);
  const member=currentMember<0&&nevermindArrival?4:currentMember;
  const figure=images[`nevermind-member-${member+1}`];
  if(figure){ctx.save();ctx.translate(Math.round(x+HERO_W/2),Math.round(y+HERO_H));ctx.scale(face,1);
   const walk=images[`nevermind-member-${member+1}-walk24`];
   if(mode==='playing'&&Math.abs(player.vx)>12&&player.grounded&&walk){
    const frame=Math.floor((heroMotion.phase/(Math.PI*2))*24)%24;
    ctx.drawImage(walk,frame*96,0,96,112,-48,-112,96,112);
   }else ctx.drawImage(figure,-figure.width/2,-figure.height,figure.width,figure.height);
   ctx.restore();return}
 }
 const a=BlueHeroMotion.sample(heroMotion,mode==='playing'?acc:0);
 if(mode==='arrival')a.stairs=BlueHeroMotion.stairs(arrivalTime+acc);
 a.airborne=mode==='playing'&&!player.grounded;a.verticalSpeed=player.vy;
 const outfit=sceneAt(player.x).outfit||(!rescue.done?'red-outfit':null);
 const base=({
  'red-outfit':'hero-red-sheet','mosaic-outfit':'hero-mosaic-sheet','class-uniform':'hero-class-sheet',
  'winter-dress':'hero-winter-sheet','cave-dress':'hero-cave-sheet','nevermind':'hero-mosaic-sheet'
 }[outfit]||'hero-white-sheet');
 let sheet=mode==='arrival'?'hero-stairs-sheet':mode==='intro'?'hero-red-idle-sheet':base;
 if(mode==='intro')a.idle=true;
 if(mode==='arrival'&&a.stairs?.approach){sheet='hero-red-idle-sheet';a.stairs=null;a.idle=true}
 if(mode==='rescue'||mode==='hatch'){sheet=`${base.slice(0,-6)}-idle-sheet`;a.idle=true;a.speed=0;a.blend=0}
 if(mode==='rescue'&&rescue.state==='cutting'){
  sheet='hero-red-cut8';a.idle=false;a.jumpIndex=Math.min(7,Math.floor(rescue.timer/.52*8));
 }
 if(mode==='playing'){
  const kind=base.slice(0,-6);
  if(!player.grounded){
   sheet=`${kind}-jump-sheet`;
   a.jumpIndex=kind==='hero-white'
    ?time-heroMotion.jumpStarted<.06?2:player.vy<-290?3:player.vy<-160?4:player.vy<-25?5:player.vy<120?6:player.vy<260?7:8
    :time-heroMotion.jumpStarted<.08?1:player.vy<-255?2:player.vy<-85?3:player.vy<90?4:player.vy<255?5:6;
  }else if(time<heroMotion.landUntil){
   sheet=`${kind}-jump-sheet`;a.jumpIndex=kind==='hero-white'?(heroMotion.landUntil-time>.065?9:10):7;
  }else if(Math.abs(player.vx)<8){
   sheet=`${kind}-idle-sheet`;a.idle=true;
  }else if(a.run>.52){sheet=`${kind}-run24`;a.run24=true}
  else if(images[`${kind}-walk24`]){sheet=`${kind}-walk24`;a.walk24=true}
 }
 if(sheet.endsWith('-idle-sheet')&&images[sheet.replace('-idle-sheet','-idle8')]){sheet=sheet.replace('-idle-sheet','-idle8');a.idle8=true}
 if(sheet==='hero-mosaic-idle-sheet')a.idle8=true;
 if(sheet==='hero-cave-idle8'&&lighterCollected&&lighterOutAt<0)sheet='hero-cave-lighter-idle8';
 if(sheet==='hero-cave-walk24'&&lighterCollected&&lighterOutAt<0)sheet='hero-cave-lighter-walk24';
 if(sheet==='hero-cave-run24'&&lighterCollected&&lighterOutAt<0)sheet='hero-cave-lighter-run24';
 if(sheet==='hero-winter-walk24'&&lighterCollected&&lighterOutAt<0)sheet='hero-winter-lighter-walk24';
 if(sheet==='hero-winter-run24'&&lighterCollected&&lighterOutAt<0)sheet='hero-winter-lighter-run24';
 a.time=time;
 const soleInset={
  'hero-cave-lighter-idle8':7,'hero-cave-lighter-walk24':3,
  'hero-cave-lighter-run24':1,'hero-winter-lighter-run24':4,
 }[sheet]??(outfit==='mosaic-outfit'?5:0);
 ctx.save();ctx.translate(x+HERO_W/2,y+HERO_H-HERO_FRAME_H+soleInset);ctx.scale(face,1);
 ctx.translate(a.run24?-80:-48,0);
 if(sheet==='hero-red-sheet'&&images[sheet]){
  const cleanWalk=[0,1,2,3,4,3],index=BlueHeroMotion.frame(a);
  ctx.drawImage(images[sheet],cleanWalk[index%6]*96,0,96,112,0,0,96,112);
 }else if(sheet==='hero-class-idle8'&&images['hero-class-idle8-hd']){
  const index=BlueHeroMotion.frame(a);
  ctx.drawImage(images['hero-class-idle8-hd'],index*192,0,192,224,0,0,96,112);
 }else BlueHeroMotion.draw(ctx,images[sheet],a);
 ctx.restore();
 }finally{ctx.restore()}
}
function winterPendant(x,feet,face,raised=false){
 const chest=x+face*(raised?4:5),height=feet-79;
 ctx.save();ctx.strokeStyle='#bda170';ctx.lineWidth=.65;ctx.beginPath();
 ctx.moveTo(chest-face*5,height-4);ctx.quadraticCurveTo(chest-face*2,height+5,chest+face*2,height+3);ctx.stroke();
 sprite('key',chest+face*2-2,height+2,4.5,9);ctx.restore();
}
const portalShadows=new Map();
function drawPortalShadow(){
 const local=player.x-NEVERMIND_START,center=BlueNevermind.centers.find(x=>Math.abs(local-x)<74);
 if(center===undefined)return;
 const currentMember=BlueNevermind.memberAt(local);
 const member=currentMember<0&&nevermindArrival?4:currentMember;
 const walking=mode==='playing'&&player.grounded&&Math.abs(player.vx)>8;
 const frame=walking?Math.floor((((heroMotion.phase/(Math.PI*2))%1+1)%1)*24)%24:0;
 const id=`${member<0?'mosaic':`member-${member+1}`}-${walking?'walk':'idle'}-${frame}`;
 let shadow=portalShadows.get(id);
 if(!shadow){
  const source=member<0?images[walking?'hero-mosaic-walk24':'hero-mosaic-idle-sheet']:
   images[`nevermind-member-${member+1}${walking?'-walk24':''}`];
  if(!source)return;
  shadow=document.createElement('canvas');shadow.width=96;shadow.height=112;
  const g=shadow.getContext('2d');
  if(walking)g.drawImage(source,frame*96,0,96,112,0,0,96,112);
  else if(member<0)g.drawImage(source,0,0,96,112,0,0,96,112);
  else g.drawImage(source,(96-source.width)/2,112-source.height);
  g.globalCompositeOperation='source-in';g.fillStyle='#17111e';g.fillRect(0,0,96,112);
  portalShadows.set(id,shadow);
 }
 ctx.save();ctx.globalAlpha=.72;ctx.translate(player.x-camera+player.w/2+player.vx*acc,player.y+player.h-5);
 ctx.scale(player.face*HERO_SCALE,HERO_SCALE);ctx.drawImage(shadow,-48,-112);ctx.restore();
}
function drawPlayer(){if(mode==='intro')drawHero(34,145-HERO_H,0);else{
 if(mode==='winter-reach')return;
 let x=player.x,y=player.y;
 if(mode==='playing'){x+=player.vx*acc;if(!player.grounded)y+=player.vy*acc}
 if(mode==='arrival'){const p=BlueHeroMotion.stairs(arrivalTime+acc);x=p.center-HERO_W/2;y=p.baseline-HERO_H}
 if(mode==='rescue'&&rescue.state==='cutting')y-=98*Math.sin(Math.PI*Math.min(1,rescue.timer/.52));
 if(world==='nevermind'&&BlueNevermind.inPortal(player.x-NEVERMIND_START)){drawPortalShadow();return}
 if(player.grounded&&['winter','cave','beyond','superstition','under-your-spell'].includes(world)){
  ctx.save();ctx.translate(x-camera+player.w/2,y+player.h);ctx.scale(1,.24);
  const contact=ctx.createRadialGradient(0,0,2,0,0,14);
  contact.addColorStop(0,'#111023a3');contact.addColorStop(1,'#11102300');
  ctx.fillStyle=contact;ctx.fillRect(-14,-14,28,28);ctx.restore();
 }
 if(mode==='arrival'){
  // Keep the descending boots above the actual tread silhouette.
  ctx.save();ctx.beginPath();ctx.moveTo(-camera,-20);ctx.lineTo(W,-20);
  ctx.lineTo(W,310);ctx.lineTo(236-camera,310);ctx.lineTo(70-camera,150);
  ctx.lineTo(-camera,150);ctx.closePath();ctx.clip();
  drawHero(x-camera,y,0,player.face);ctx.restore();
 }else drawHero(x-camera,y,0,player.face);
 if(world==='winter'&&winterSceneAt<0&&!lighterCollected)winterPendant(x-camera+player.w/2,y+player.h,player.face);
}}
// Each neighboring scene is drawn into its own layer. A spatial blend joins
// scenery while the single player, camera, velocity and floor never reset.
const sceneBuffers=new Map();
function sceneLayer(id){if(!sceneBuffers.has(id)){const c=document.createElement('canvas');c.width=1280;c.height=720;sceneBuffers.set(id,c)}return sceneBuffers.get(id)}
function draw(){
 updateSceneFraming();
 const screen=ctx,lift=touchLayout.matches?16:0;
 const vectorClock=showClockBackdrop(lift);
 const activeScene=sceneAt(player.x);
 screen.clearRect(0,0,W,H);screen.save();screen.translate(0,-lift);
 for(const scene of scenes){
  if(!loadedScenes.has(scene.id))continue;
  if((world==='room'||mode==='hatch')&&scene.start>=MOSAIC_START)continue;
  if(world==='nevermind'&&scene.id==='room')continue;
  if(activeScene.separateEntry&&scene.start<activeScene.start)continue;
  if(scene.separateEntry&&scene.start>activeScene.start)continue;
  if(camera+W<scene.start-80||camera>scene.end+80)continue;
  const layer=sceneLayer(scene.id),g=layer.getContext('2d');g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,W,H);
  if(scene.id==='room'){ctx=g;try{drawRoom()}finally{ctx=screen}}
  else if(scene.id==='clock'&&vectorClock)BlueClock.drawFloor(g);
  else scene.render.draw(g,images,camera-scene.start,time,{x:player.x-scene.start,y:player.y,w:player.w,h:player.h,vx:player.vx,face:player.face});
  if(scene.start>0&&!scene.separateEntry&&!(world==='nevermind'&&scene.id==='nevermind')){const mask=g.createLinearGradient(scene.start-camera-80,0,scene.start-camera+80,0);mask.addColorStop(0,'#0000');mask.addColorStop(1,'#000');g.globalCompositeOperation='destination-in';g.fillStyle=mask;g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over'}
  screen.drawImage(layer,0,0,W,H);
  if(lift)screen.drawImage(layer,0,layer.height-2,layer.width,2,0,H,W,lift);
 }
 drawLighter(false);drawPlayer();drawLighter(true);
 if(mode==='rescue')BlueRescue.drawCut(ctx,rescue,player,camera,images);if(mode==='hatch')drawHatchFront();if(mode==='intro'||mode==='arrival')drawStairRail();
 if(world==='room')drawLeftStairLegs();
 screen.restore();drawScissorVision();
 if(mode==='hatch'&&hatchTime>1.55)rect(0,0,W,H,`rgba(2,3,10,${Math.min(1,(hatchTime-1.55)/.6)})`);
 if(flash>0)rect(0,0,W,H,`rgba(170,195,225,${flash})`);
}
function drawLighter(drawProp){
 if(!lighterCollected||!['winter','cave'].includes(world))return;
 if(world==='winter'&&images['hero-winter-hand-lighter12'])return;
 const paintedLighter=mode==='playing'&&player.grounded&&time>=heroMotion.landUntil&&lighterOutAt<0&&(world==='cave'||world==='winter'&&Math.abs(player.vx)>8);
 const fade=lighterOutAt<0?1:Math.max(0,1-(time-lighterOutAt)/.9);
 if(fade<=0)return;
 const stepOffset=mode==='playing'?player.vx*acc:0;
 const handX=player.x+stepOffset-camera+player.w/2+player.face*(paintedLighter?20:14)*HERO_SCALE;
 const handHeight=world==='winter'&&!paintedLighter?43:65;
 const handY=player.y+player.h-handHeight*HERO_SCALE+(player.grounded?Math.sin(heroMotion.phase)*1.5:player.vy*acc);
 if(!drawProp&&world==='cave'){
  const radius=148+Math.sin(time*13)*3;
  const shade=ctx.createRadialGradient(handX,handY,10,handX,handY,radius);
  shade.addColorStop(0,'rgba(2,2,9,0)');shade.addColorStop(.3,`rgba(2,2,9,${.16*fade})`);shade.addColorStop(.65,`rgba(2,2,9,${.72*fade})`);shade.addColorStop(1,`rgba(2,2,9,${.96*fade})`);
  ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
  const glow=ctx.createRadialGradient(handX,handY,1,handX,handY,76);
  glow.addColorStop(0,`rgba(255,191,103,${.26*fade})`);glow.addColorStop(1,'rgba(255,191,103,0)');ctx.fillStyle=glow;ctx.fillRect(handX-76,handY-76,152,152);
 }
 if(!drawProp||paintedLighter||world==='winter'&&player.grounded&&time-lighterCollectedAt>1.15)return;
 const sheet=images['lighter-frames'];if(!sheet)return;
 const age=time-lighterCollectedAt;
 const index=lighterOutAt>=0?(fade>.65?3:fade>.3?2:fade>0?1:0):Math.min(3,Math.floor(age*9));
 ctx.save();ctx.globalAlpha=fade;
 ctx.drawImage(sheet,index*48,0,48,48,handX-9*HERO_SCALE,handY-17*HERO_SCALE,18*HERO_SCALE,18*HERO_SCALE);ctx.restore();
}
function drawStairRail(){
 // The opaque stair body stays behind the heroine. Only the open balustrade
 // returns in front, so she passes behind its posts while descending.
 const x=-camera;ctx.save();ctx.beginPath();ctx.moveTo(x,74);ctx.lineTo(x+236,74);
 ctx.lineTo(x+236,310);ctx.lineTo(x,143);ctx.closePath();ctx.clip();
 sprite('painted-staircase-v2',x,74,236,236);ctx.restore();
}
function drawLeftStairLegs(){
 // The doll's legs lie along the floor against the left wall.
 const x=-camera;if(x+74<0||x>W)return;
 ctx.save();ctx.globalAlpha=.62;ctx.filter='brightness(1.7)';ctx.translate(x+42,0);ctx.scale(-1,1);sprite('stair-left-legs',0,279,112,30);ctx.restore();
}
function drawScissorVision(){
 if(scissorVision<=0)return;
 const elapsed=1.25-scissorVision,index=Math.min(4,Math.floor(elapsed/.25));
 const image=images[`painting-figure-${index+1}`];if(!image)return;
 const local=(elapsed% .25)/.25,opacity=.65+.35*Math.sin(Math.PI*local);
 ctx.save();ctx.fillStyle=`rgba(204,183,220,${.52*opacity})`;ctx.fillRect(0,0,W,H);
 const crop=mobileSceneCrop()||{x:0,y:0,width:W,height:H};
 const rabbit=index===4;
 const scale=touchLayout.matches||rabbit
  ?Math.min(crop.width*.86/image.width,crop.height*(rabbit?.85:.90)/image.height)
  :H*1.04/image.height;
 const width=image.width*scale,height=image.height*scale;
 ctx.globalAlpha=opacity;ctx.drawImage(image,crop.x+(crop.width-width)/2,crop.y+(crop.height-height)/2,width,height);
 ctx.restore();
}
function drawDoor(){
 const x=DOOR_X-camera,y=90,h=220;
 if(x+112<0||x>W)return;
 ctx.save();ctx.translate(x,y);
 rect(-3,0,119,h,'#0c1723');
 const passage=ctx.createLinearGradient(3,0,110,0);
 passage.addColorStop(0,'#081421');passage.addColorStop(1,'#281d35');
 ctx.fillStyle=passage;ctx.fillRect(2,3,110,215);
 sprite('labyrinth-door',5,2,103,216);
 ctx.beginPath();ctx.moveTo(0,219);ctx.lineTo(0,0);ctx.lineTo(114,0);ctx.lineTo(114,219);
 ctx.lineWidth=3;ctx.strokeStyle='#354d5d';ctx.stroke();
 ctx.beginPath();ctx.moveTo(2,217);ctx.lineTo(2,2);ctx.lineTo(112,2);
 ctx.lineWidth=1;ctx.strokeStyle='#87999b';ctx.stroke();
 if(!doorOpen&&count()===keys.length){
  ctx.globalAlpha=.32+.14*Math.sin(time*2);
  rect(109,7,1,207,'#b9c7df');
 }
 if(doorOpen){
  const appear=Math.min(1,Math.max(0,(hatchTime-.12)/.38));
  const doll=images['door-doll-closeup'];
  // The doll appears inside the door's existing central glass inset.
  ctx.save();ctx.beginPath();ctx.rect(44,90,27,49);ctx.clip();
  rect(44,90,27,49,`rgba(5,8,17,${.72*appear})`);
  if(doll){ctx.globalAlpha=appear;ctx.drawImage(doll,44,90,27,49)}
  ctx.globalAlpha=.23*appear;rect(54,90,5,49,'#d3e3f0');
  ctx.restore();
 }
 ctx.restore();
}
function drawHatch(){
 if(mode!=='hatch')return;
 const x=hatchX-camera,w=108,open=Math.max(0,Math.min(1,(hatchTime-.78)/.46));
 if(x<-120||x>W+120)return;
 rect(x-w/2-6,304,w+12,7,'#152430');
 rect(x-w/2,308,w,52,'#05070f');
 // The two heavy floor leaves fold away from the centre.
 const leaf=(w/2)*(1-open);
 rect(x-w/2,307,leaf,5,'#667689');rect(x+w/2-leaf,307,leaf,5,'#667689');
 rect(x-w/2-6,304,5,48,'#465969');rect(x+w/2+1,304,5,48,'#465969');
}
function drawHatchFront(){
 const x=hatchX-camera,w=108;
 ctx.fillStyle='#172631';ctx.fillRect(0,312,Math.max(0,x-w/2),48);
 ctx.fillRect(Math.min(W,x+w/2),312,Math.max(0,W-(x+w/2)),48);
 rect(x-w/2-7,307,w+14,4,'#8b91a0');
 rect(x-w/2-7,311,w+14,3,'#15212e');
}
function roomLights(reflections=false){
 // Stable world positions: never wrap the fixture offset at a panel boundary.
 const parallax=camera*.22;
 const first=Math.floor((parallax-65+17)/216),last=Math.ceil((parallax+W+65+17)/216);
 for(let i=first;i<=last;i++){
  // Each fixture is centered in a 30-pixel gap between wall panels.
  const x=-17+i*216-parallax,y=279;
  if(x<-65||x>W+65)continue;
  ctx.save();
  if(reflections){
   ctx.beginPath();ctx.rect(x-43,307,86,5);ctx.clip();
   ctx.translate(x+3,315);ctx.scale(1,.26);
   const light=ctx.createRadialGradient(0,0,1,0,0,43);
   light.addColorStop(0,'#d6dcb868');light.addColorStop(1,'#d6dcb800');
   ctx.fillStyle=light;ctx.fillRect(-43,-43,86,86);
  }else{
   const halo=ctx.createRadialGradient(x,y-3,1,x,y-3,43);
   halo.addColorStop(0,'#faf0b87d');halo.addColorStop(.32,'#d7dcb835');halo.addColorStop(1,'#cfdbbf00');
   ctx.fillStyle=halo;ctx.fillRect(x-43,y-46,86,86);
   sprite('painted-sconce',x-7,y-13,14,26);
  }
  ctx.restore();
 }
}
function keySpotlight(){
 if(!keys[0].active||keys[0].got)return;
 const x=keys[0].x-camera,y=keyElevation(keys[0]);
 if(x < -100 || x > W+100)return;
 ctx.save();
 const ray=ctx.createLinearGradient(0,0,0,y+22);
 ray.addColorStop(0,'#c4defc6a');ray.addColorStop(.62,'#9cafec57');ray.addColorStop(1,'#d2ddff0b');
 ctx.fillStyle=ray;
 for(const [left,right] of [[-59,-26],[-38,-12],[-74,-64]]){
  ctx.beginPath();ctx.moveTo(x+left,0);ctx.lineTo(x+right,0);ctx.lineTo(x+21,y+22);ctx.lineTo(x-17,y+22);ctx.closePath();ctx.fill();
 }
 for(let i=0;i<18;i++){
  const u=(i*.137+time*(.078+i%3*.043))%1;
  const dx=(i*19%29-14)*(1.6-u),px=x-38*(1-u)+dx;
  ctx.fillStyle=`rgba(218,232,255,${.18+.34*Math.sin(u*Math.PI)})`;
  ctx.fillRect(px,y*u,i%4===0?1.6:.9,i%4===0?1.6:.9);
 }
 ctx.restore();
}
function drawFloatingKey(){
 const key=keys[0];
 if(!key.active||key.got||time-key.spawnAt<.26)return;
 const x=key.x-camera,y=keyElevation(key);
 if(x<-60||x>W+60)return;
 const glow=ctx.createRadialGradient(x,y,2,x,y,47);
 glow.addColorStop(0,'#e4ecffbf');glow.addColorStop(.28,'#a9b6f47c');glow.addColorStop(1,'#8d8df300');
 ctx.save();ctx.fillStyle=glow;ctx.fillRect(x-47,y-47,94,94);
 ctx.translate(x,y);ctx.rotate(Math.sin(time*2.8)*.20);
 ctx.shadowColor='#c6dcff';ctx.shadowBlur=9;sprite('key',-9,-14,18,29);
 ctx.restore();
}
function drawToyPile(){
 const front=TOY_EDGE-11-camera;
 const scale=TOY_PILE_SCALES[toysCleared];
 if(scale){
  const w=228*scale,h=89*scale;
  ctx.save();ctx.globalAlpha=.92;sprite('toy-mountain',front,310-h,w,h);ctx.restore();
 }else if(toysCleared<TOY_ACTIONS){
  const lastToy=TOY_ACTIONS-1;
  for(let i=toysCleared;i<TOY_ACTIONS;i++){
   const x=front+28+(i-toysCleared)*34;
   const size=i===lastToy?42:36;
   ctx.fillStyle='#0309128c';
   ctx.beginPath();ctx.ellipse(x,308,size*.33,3,0,0,Math.PI*2);ctx.fill();
   drawRoomToy(i,x,310-size*.41,0,size);
  }
 }
 for(const [i,entry] of toysThrown.entries()){
  const t=Math.max(0,Math.min(.94,time-entry.started-TOY_RELEASE));
  const x=entry.x-camera-(122+i*14)*t,y=Math.min(303,189-112*t+252*t*t);
  drawRoomToy(i,x,y,-t*(4.4+i*.33),24);
 }
}
function drawRoomToy(index,x,y,angle,size){
 const sheet=images['room-tossed-toy'];
 if(!sheet||index>=TOY_ACTIONS)return;
 const cell=sheet.width/TOY_ACTIONS;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 ctx.drawImage(sheet,index*cell,0,cell,sheet.height,-size/2,-size/2,size,size);
 ctx.restore();
}
function coldRoomLight(){
 const x=182-camera;
 if(x<-220||x>W)return;
 const light=ctx.createLinearGradient(0,0,0,310);
 light.addColorStop(0,'#97c7ee65');light.addColorStop(.8,'#84bad527');light.addColorStop(1,'#84bad50d');
 ctx.fillStyle=light;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+67,0);
 ctx.lineTo(x+182,307);ctx.lineTo(x+122,307);ctx.closePath();ctx.fill();
}
function drawStairs(){
 if(camera>243)return;
 sprite('painted-staircase-v2',-camera,74,236,236);
}
function drawDoorRug(){
 const im=images['door-rug'];if(!im)return;
 const x=DOOR_CENTER-127-camera,y=296,w=254,h=24;
 if(x+w<0||x>W)return;
 ctx.save();
 if(mode==='hatch'){
  const open=Math.max(0,Math.min(1,(hatchTime-.78)/.46));
  if(open>0){const center=hatchX-camera,gap=54*open;
   ctx.beginPath();ctx.rect(x,y,Math.max(0,center-gap-x),h);
   ctx.rect(center+gap,y,Math.max(0,x+w-center-gap),h);ctx.clip()}
 }
 ctx.drawImage(im,x,y,w,h);ctx.restore();
}
function drawRoom(){
 wallpaper();
 keySpotlight();
 roomLights();
 sprite('birthday-banner',300-camera,46,300,84);
 for(const [i,color] of ['red','violet','black','blue'].entries()){
  const tie=538-camera,drift=Math.sin(time*1.35+i*1.2)*(5+i),x=[533,554,576,598][i]-camera+drift;
  if(x<-110||x>W+110)continue;
  const top=[147,129,143,121][i],balloon=images[`balloon-${color}`];
  ctx.save();ctx.strokeStyle='#a295a5';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(tie,239);ctx.quadraticCurveTo(x+Math.sin(time+i)*7,206,x,top+38);ctx.stroke();
  if(balloon)ctx.drawImage(balloon,0,0,balloon.width,174,x-15,top,30,41);
  ctx.restore();
 }
 drawStairs();
 // A continuous patterned floor connects the entire room.
 for(const [a,b]of floors){for(let x=a;x<b;x+=64){const px=x-camera;if(px>-64&&px<W){const w=Math.min(64,b-x);if(images.floor)ctx.drawImage(images.floor,0,0,w,24,Math.floor(px),310,w,24);rect(px,334,w,26,'#0b192c');rect(px,307,w,3,'#756c8177');for(let j=0;j<w;j+=12){rect(px+j,307,5,1,'#a4a1ad');rect(px+j+2,309,1,2,'#b4a7b5')}}}}
 drawDoorRug();
 drawToyPile();
 roomLights(true);
 // Table, photograph, cake, card and knife are independent layered props.
 ctx.save();ctx.translate(452-camera,308);ctx.scale(1,.085);
 const tableContact=ctx.createRadialGradient(0,0,12,0,0,80);
 tableContact.addColorStop(0,'#030812b5');tableContact.addColorStop(1,'#03081200');
 ctx.fillStyle=tableContact;ctx.fillRect(-80,-80,160,160);ctx.restore();
 sprite('cake-table',360-camera,226,184,84);
 ctx.save();ctx.strokeStyle='#b7a5b3';ctx.lineWidth=.7;ctx.beginPath();
 ctx.moveTo(534-camera,234);ctx.quadraticCurveTo(536-camera,241,541-camera,240);
 ctx.moveTo(538-camera,238);ctx.lineTo(536-camera,243);ctx.stroke();ctx.restore();
 sprite(rescue.knife?'painting':'painting-before',474-camera,183,46,53);
 sprite('birthday-cake',382-camera,203,61,47);
 ctx.save();ctx.translate(463-camera,248);ctx.transform(1,.02,-.28,.38,0,0);ctx.rotate(-.04);sprite('queen-card',-12,-16.5,24,33);ctx.restore();
 for(const p of platforms){const x=p.x-camera;if(x>-110&&x<W+110){
  rect(x+3,p.y+p.h-2,p.w,4,'#030b1866');
  sprite(p.a==='trunk'&&p.render==='room-trunk-1'?'room-trunk-front':p.render||p.a,x,p.y,p.w,p.h);
  if(p.x===3130&&keys[0].active){
   const opened=Math.max(0,Math.min(1,(time-keys[0].spawnAt)/.65));
   ctx.save();ctx.globalAlpha=opened;sprite('room-trunk-7-open',x-4,250,88,60);ctx.restore();
  }
  if(p.x!==3130||!keys[0].active)rect(x+4,p.y,p.w-8,1,'#b9d3d56a');
 }}
 drawFloatingKey();
 sprite('carved-chair',3268-camera,230,58,80);
 for(const b of roomBookLocations){const x=b.x-camera;if(x>-65&&x<W+65){rect(x+3,307,b.w-6,3,'#02091677');sprite(b.id,x,310-b.h,b.w,b.h)}}
 // Two persistent checkpoint lanterns.
 for(const x of [3230]){const px=x-camera;if(px>-20&&px<W+20){rect(px,295,12,15,'#3b526d');rect(px+3,287,6,11,x<=checkpoint?'#bedbd9':'#7288a0');rect(px+5,290,2,6,'#eaf1d5')}}
 for(const s of shadows){const x=s.x-camera;if(x>-30&&x<W+30){ctx.fillStyle='#040817';ctx.beginPath();ctx.ellipse(x,307,17,5,0,0,Math.PI*2);ctx.fill();rect(x-11,301,23,7,'#0a0e21');rect(x-7,299,15,3,'#151429');rect(x-6,302,3,2,'#b38aa9');rect(x+4,302,3,2,'#b38aa9')}}
 for(let i=0;i<npcs.length;i++){
  const n=npcs[i],x=n.x-camera;if(x<-100||x>W+100)continue;
  const elapsed=n.launchedAt<0?-1:time-n.launchedAt;
  if(elapsed>1.85)continue;
  const launch=elapsed<0?0:elapsed<.18?11*Math.sin(elapsed/.18*Math.PI):elapsed<.38?-30*Math.sin((elapsed-.18)/.2*Math.PI/2):-30-315*Math.min(1,(elapsed-.38)/1.24)**2;
  const lift=Math.sin(time*1.15+i*1.7)*5+launch;
  ctx.save();ctx.fillStyle='#040a1588';ctx.beginPath();ctx.ellipse(x,307,33,4,0,0,Math.PI*2);ctx.fill();ctx.restore();
  // The impact compresses the chair, then chair and guest recoil and rise together.
  const impact=elapsed>=0&&elapsed<.45?1-elapsed/.45:0;
  ctx.save();ctx.translate(x,119+lift);ctx.rotate(Math.sin(elapsed*42)*impact*.045);
  sprite('carved-chair',-37,0,74,103);
  const h=128,w=images[n.kind]?h*images[n.kind].width/images[n.kind].height:35;
  sprite(n.kind,-w/2,51-h,w,h);
  ctx.restore();
  if(impact>0){
   ctx.save();ctx.globalAlpha=impact*.8;ctx.strokeStyle='#d9c5cf';ctx.lineWidth=1.4;
   for(const side of [-1,1]){ctx.beginPath();ctx.moveTo(x+side*28,218+lift);ctx.lineTo(x+side*(35+16*(1-impact)),223+lift+8*(1-impact));ctx.stroke()}
   ctx.restore();
  }
 }
 drawDoor();
 BlueRescue.draw(ctx,rescue,time,camera,images);
 drawHatch();
 for(const p of particles){ctx.globalAlpha=Math.min(1,p.life*2);rect(p.x-camera,p.y,2,2,'#c8e1eb')}ctx.globalAlpha=1;
 for(let i=0;i<30;i++){const x=((i*97+Math.sin(time*.2+i)*10-camera*.12)%W+W)%W,y=(i*43+time*(2+i%3))%H;ctx.globalAlpha=.12+(Math.sin(time+i)+1)*.08;rect(x,y,1,1,'#d8e4ee')}ctx.globalAlpha=1;
}
function loop(stamp){
 const dt=Math.min(.05,(stamp-last)/1000||0);last=stamp;
 updateTouchDeck();
 if(pendingScene||activeFrame()||['mosaic3d-exit','walking3d-exit','lockers-exit','paused'].includes(mode)){
  acc=0;requestAnimationFrame(loop);return;
 }
 acc+=dt;while(acc>=1/120){step(1/120);acc-=1/120}draw();requestAnimationFrame(loop);
}
const teleportTargets=[
 ['room','Blue room'],['mosaic3d','The Mosaic 3D'],['nevermind','Nevermind'],
 ['walking3d','Walking with Strangers 3D'],['classroom','Looking Glass'],['lockers','Black Apples · Locker Hall'],['clock','Clock spiral'],
 ['winter','Winter forest'],['cave','In the Dark'],['beyond','Beyond'],
 ['superstition','Superstition'],['under-your-spell','Under Your Spell']
];
function enterChapter(id,test=false){
 if(!gameReady||(id!=='room'&&!Object.hasOwn(chapterStarts,id)))return;
 withGameScene(['mosaic3d','walking3d','lockers'].includes(id)?null:id,()=>jumpToChapter(id,test));
}
function jumpToChapter(id,test){
 beginDream();
 usingTeleport=test;
 if(id==='room')return;
 const startX=chapterStarts[id];
 doorOpen=true;rescue.done=true;rescue.state='gone';
 lighterCollected=['cave','beyond','superstition','under-your-spell'].includes(id);
 lighterCollectedAt=lighterCollected?time-1:-1;lighterOutAt=-1;
 walkingCompleted=chapterOrder.indexOf(id)>=chapterOrder.indexOf('classroom');
 lockersCompleted=chapterOrder.indexOf(id)>=chapterOrder.indexOf('clock');
 player.x=startX+(id==='winter'?30:110);player.y=310-HERO_H;player.vx=player.vy=0;
 player.grounded=true;player.face=1;camera=startX;mode='playing';
 if(id==='mosaic3d'){world='mosaic3d';enterMosaic3D()}
 else if(id==='walking3d'){world='classroom';enterWalking3D()}
 else if(id==='lockers'){world='classroom';enterLockers()}
 else{world='teleport';syncWorld();canvas.focus()}
}
function continueDream(){
 if(savedChapter)enterChapter(savedChapter);
}
const teleportDialog=$('#teleport-dialog');
const helpDialog=$('#help-dialog');
const teleportGrid=$('#teleport-grid');
let resumeAfterTeleport=false;
for(const [id,label]of teleportTargets){
 const button=document.createElement('button');button.type='button';button.textContent=label;
 button.onclick=()=>{
  resumeAfterTeleport=false;teleportDialog.close();enterChapter(id,true);
 };
 teleportGrid.append(button);
}
$('#teleport-btn').onclick=()=>teleportDialog.showModal();
$('#close-teleport').onclick=()=>teleportDialog.close();
teleportDialog.addEventListener('close',()=>{
 if(resumeAfterTeleport&&mode==='paused')pause();
 resumeAfterTeleport=false;
});
document.addEventListener('keydown',e=>{
 if(pendingScene||$('#asset-dialog').open||teleportDialog.open||helpDialog.open)return;
 if(e.code==='Escape'&&!e.repeat){pause();return}
 if(e.code==='Enter'&&!e.repeat&&(mode==='intro'||mode==='won')&&!e.target.closest?.('button,a')){
  if(mode==='intro'&&savedChapter)continueDream();else start();
  return;
 }
 if(mode!=='playing')return;
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
 held.add(e.code);
 if((e.code==='Space'||e.code==='ArrowUp'||e.code==='KeyW')&&!e.repeat)jumpBuffer=.14;
 if(e.code==='KeyE'&&!e.repeat)interact();
});
document.addEventListener('keyup',e=>{held.delete(e.code);if(['Space','ArrowUp','KeyW'].includes(e.code)&&player.vy<-150)player.vy=-150});
function clearTouchInput(){
 held.clear();
 roomStick.reset();
 for(const button of touchDeck.querySelectorAll('[data-active]'))button.removeAttribute('data-active');
}
function backgroundGame(){
 clearTouchInput();
 if(mode!=='paused')pause();
}
window.addEventListener('blur',clearTouchInput);
window.addEventListener('vanishing-background',backgroundGame);
document.addEventListener('visibilitychange',()=>{if(document.hidden)backgroundGame()});
window.addEventListener('resize',clearTouchInput);
$('#start-btn').onclick=start;$('#continue-btn').onclick=continueDream;
$('#again-btn').onclick=start;$('#restart-btn').onclick=start;$('#pause-btn').onclick=pause;$('#resume-btn').onclick=pause;
const soundButtons=[$('#sound-btn'),$('#settings-sound')];
for(const button of soundButtons)button.onclick=()=>{
 sound=!sound;
 for(const control of soundButtons){
  control.textContent=sound?'Sound on':'Sound off';
  control.setAttribute('aria-pressed',String(sound));
 }
 if(sound)tone(330,.5);
};
let resumeAfterHelp=false;
$('#settings-btn').onclick=$('#help-btn').onclick=()=>{
 const previousMode=mode;
 $('#help-objective').textContent=currentObjective();
 const chapter=mode==='paused' ? pauseReturn : mode;
 $('.touch-instruction').textContent=chapter==='lockers'
  ? 'Swipe left or right to switch lanes. Swipe up or tap Jump to clear chairs and cases.'
  : activeFrame(chapter)
   ? 'Drag your finger to move. Push the joystick to the edge to sprint. Tap the scene when an action appears.'
   : 'Drag to move. Push the joystick to the edge to sprint. Swipe up to jump. Tap the scene when an action appears.';
 if(mode!=='paused')pause();
 resumeAfterHelp=previousMode!=='paused'&&mode==='paused';
 helpDialog.showModal();
};
$('#close-help').onclick=()=>helpDialog.close();
$('#settings-teleport').onclick=()=>{
 resumeAfterTeleport=resumeAfterHelp;
 resumeAfterHelp=false;
 helpDialog.close();teleportDialog.showModal();
};
helpDialog.addEventListener('close',()=>{
 if(resumeAfterHelp&&mode==='paused')pause();
 resumeAfterHelp=false;
});
let resumeAfterAssets=false;
$('#assets-btn').onclick=()=>{
 const grid=$('#asset-grid');
 if(!grid.hasChildNodes())grid.innerHTML=assetInfo.map(([id,name,caption])=>
  `<div class="asset-card"><img src="${versionedAsset(`${imageName(id)}.png`)}" alt="${name}"><span>${name}</span><small>${caption}</small>${id==='girl-idle'?'<a class="hero-link" href="hero.html" target="_blank">View larger</a>':''}</div>`
 ).join('');
 resumeAfterAssets=mode!=='paused';
 if(resumeAfterAssets)pause();
 $('#asset-dialog').showModal();
};
$('#close-assets').onclick=()=>$('#asset-dialog').close();
$('#asset-dialog').addEventListener('close',()=>{
 if(resumeAfterAssets&&mode==='paused')pause();
 resumeAfterAssets=false;
});
const assetInfo=[
 ['girl-idle','Heroine','Walk and run'],['staircase','Staircase','Landing and 16 steps'],
 ['birthday-banner','Birthday banner','HAPPY / BIRTHDAY'],['cake-table','Birthday table','Plate and cake remains'],
 ['doll','Doll head','02:36'],
 ['trunk','Chest','Platform'],
 ['worn-books','Stack of books','Platform'],
 ['labyrinth-door','Maze door','Opens with key'],['carved-chair','Carved chair','Inspired by the video'],
 ['npc-dark','Dark-haired guest','Floats above chair'],['npc-blond','Blond guest','Floats above chair'],
 ['rescue-doll','Twin dolls','Ceiling walk'],['cake-knife','Cake knife','Take after extinguishing candle'],
 ['painted-sconce','Wall sconce','Blue room'],
 ['red-outfit','Red outfit','Before the sisters escape'],['class-uniform','School uniform','Classroom'],['class-desk','Desk','Classroom'],['class-chair','School chair','Classroom'],
 ['class-projector','Projector','Classroom'],['class-cabinet','Metal cabinet','Classroom'],
 ['class-mannequin','Porcelain mannequin','Classroom'],['class-books','Notebooks','Classroom'],
 ...['19','6','11','7','10'].map((number,i)=>[`class-doll-${i+1}`,`Student No. ${number}`,'Turns head on approach']),
 ...BlueClassroom.catalog.map(([id,label])=>['class-'+id,label,'Looking Glass']),
 ...[['Singer','Voice'],['Guitarist','Guitar'],['Drummer','Sticks'],['Bassist','Bass'],['Keyboardist','Synth']].map(([name,caption],i)=>[`nevermind-member-${i+1}`,name,`Nevermind · ${caption}`]),
 ['winter-dress','Lilac dress','Winter forest'],['mirror-creature','Mirror creature','In the Dark'],
 ['hero-bride-idle8','Bride','Beyond · idle'],['beyond-procession','Procession','Beyond · forest']
];
const movePad=touchDeck.querySelector('[data-move-pad]');
const roomStick=window.VanishingGesture.stick([canvas,movePad],movePad,
 ()=>touchLayout.matches&&mode==='playing'&&!pendingScene,{
  horizontal:true,
  jump:()=>{jumpBuffer=.14},
  tap:()=>{if(nearbyAction())interact()}
 });
for(const button of touchDeck.querySelectorAll('[data-key]')){
 const key=button.dataset.key;
 const press=()=>{
  if(mode!=='playing')return;
  held.add(key);button.setAttribute('data-active','');
  if(key==='KeyE')interact();
  if(key==='Space')jumpBuffer=.14;
 };
 const release=()=>{held.delete(key);button.removeAttribute('data-active')};
 button.addEventListener('pointerdown',event=>{
  event.preventDefault();
  button.setPointerCapture(event.pointerId);
  press();
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,release);
 button.addEventListener('click',event=>{if(event.detail===0){press();release()}});
}
// Read-only state is useful for accessibility tools and local verification.
window.blueState=()=>({mode,world,length:sceneLength(),routeLength:TOTAL_LENGTH,origins:{mosaic:MOSAIC_START,nevermind:NEVERMIND_START,walk:CLASSROOM_START,lockers:LOCKERS_START,classroom:CLASSROOM_START,clock:CLOCK_START,winter:WINTER_START,cave:CAVE_START,beyond:BEYOND_START,superstition:SUPERSTITION_START,'under-your-spell':SPELL_START},outfit:sceneAt(player.x).outfit||(!rescue.done?'red-outfit':'blue'),doorOpen,npcHeight:128,continuousFloor:true,player:{...player},camera,keys:keys.map(k=>({...k})),checkpoint,rescue:{...rescue},npcCount:npcs.length,animation:{phase:heroMotion.phase,blend:heroMotion.blend,run:heroMotion.run,stairs:!!heroMotion.stairs},assetsLoaded:Object.keys(images)});
withGameScene('room',()=>{
 gameReady=true;
 $('#start-btn').disabled=false;
 $('#start-btn').firstChild.textContent=savedChapter?'New dream ':'Enter the dream ';
 $('#continue-btn').hidden=!savedChapter;
 requestAnimationFrame(loop);document.body.dataset.ready='true';
});




