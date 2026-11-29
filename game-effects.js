"use strict";
const $=id=>document.getElementById(id),sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const GameEffects=(()=>{
 const board=$('board'),pawn=$('pawn'),cube=$('cube'),die=$('die'),reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const dots={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
 const faces=['rotateY(0deg)','rotateY(90deg)','rotateY(180deg)','rotateY(-90deg)','rotateX(90deg)','rotateX(-90deg)'];
 const finalAngles=[[0,0],[0,-90],[0,180],[0,90],[-90,0],[90,0]];
 const finalTransform=n=>{const [x,y]=finalAngles[n-1];return 'rotateX('+x+'deg) rotateY('+y+'deg) rotateZ(0deg)'};
 let blinkTimer,blinkRestore,gestureTimer,gestureActive=false,activeParticles=0,shadow=null,modalFx=null,walkCanvas=null,walkContext=null,walkFrames=null,walkRaf=0,blinkSequence=0;
 const walkMs=900;
 const wait=ms=>sleep(reduced?Math.min(ms,180):ms);
 const put=(e,x,y)=>{e.style.left=x/8.5+'%';e.style.top=y/8.5+'%'};
 const add=(tag,cls,x,y,parent=board)=>{const e=document.createElement(tag);e.className=cls;if(x!=null)put(e,x,y);parent.append(e);return e};
 const remove=(e,ms)=>setTimeout(()=>e.remove(),ms);
 const fresh=(e,cls)=>{e.classList.remove(cls);void e.offsetWidth;e.classList.add(cls)};
 function resize(){let z=cube.clientWidth/2;[...cube.children].forEach((f,i)=>f.style.transform=faces[i]+' translateZ('+z+'px)')}
 function init(){
  cube.replaceChildren();for(let n=1;n<=6;n++){let f=add('div','face',null,null,cube);f.dataset.n=n;f.innerHTML=Array.from({length:9},(_,i)=>dots[n].includes(i)?'<i></i>':'<span></span>').join('')}
  resize();window.addEventListener('resize',resize);shadow=add('div','pawnShadow17');shadow.setAttribute('aria-hidden','true');modalFx=add('div','modalFx17',null,null,$('modal'));modalFx.setAttribute('aria-hidden','true');[blinkArt,waveArt].forEach(src=>{const p=new Image();p.src=src});
  const ambient=add('div','ambient16');ambient.setAttribute('aria-hidden','true');
  [[29,24],[72,26],[31,69],[71,65],[45,23],[57,70]].forEach(([x,y],i)=>{const p=add('i','',x*8.5,y*8.5,ambient);p.textContent=i%2?'·':'✧';p.style.animationDelay=(i*.91)+'s'});
  prepareWalkArt();loadPoseImages47();scheduleBlink(650);decorateQuestionFrame();
  // Preserve approved original sprite; do not substitute a procedural character.
 }
 function questionArt(stop){
  let row=$('nuggetQuestionArt');
  if(!row){row=document.createElement('div');row.id='nuggetQuestionArt';row.className='nuggetQuestionArt';row.setAttribute('role','img');row.setAttribute('aria-label','Fire enkle gyldne nuggets i forskellige former.');$('question').after(row);for(let i=0;i<4;i++){const item=document.createElement('span');item.className='nuggetPreview nugShape'+i;row.append(item)}}
  row.hidden=stop?.illustration!=='nuggets';
 }
 function decorateQuestionFrame(){
  const panel=$('modal').querySelector('.panel');if(!panel)return;
  const frame=add('div','questionFrame20',null,null,panel);frame.setAttribute('aria-hidden','true');
  const candy=add('div','candySkin22',null,null,frame);
  ['cane left','cane right','icing top','icing bottom','cluster tl','cluster tr','cluster bl','cluster br','crest','ribbon'].forEach(cls=>add('i',cls,null,null,candy));
  [[12,12],[88,12],[8,39],[92,39],[8,65],[92,65],[18,88],[82,88]].forEach(([x,y],i)=>{const s=add('i','sparkle',null,null,candy);s.textContent=i%2?'✦':'✧';s.style.left=x+'%';s.style.top=y+'%';s.style.animationDelay=-(i%4)*.6+'s'});
  const colors=['#ffe788','#ff8dbb','#a8f5e6','#d7b9ff'];
  const bulb=(x,y,i)=>{const b=add('i','frameBulb20',null,null,frame);b.style.left=x+'%';b.style.top=y+'%';b.style.setProperty('--bulb',colors[i%4]);b.style.animationDelay=-(i%5)*.24+'s'};
  for(let i=0;i<9;i++){bulb(5+i*11.25,0,i);bulb(5+i*11.25,100,i+2)}
  for(let i=1;i<5;i++){bulb(0,i*20,i+1);bulb(100,i*20,i+3)}
  [['🍭',0,0,-18],['⭐',100,0,12],['🍬',0,100,-12],['🍭',100,100,16],['✦',25,0,0],['✦',75,100,0]].forEach(([icon,x,y,angle],i)=>{const d=add('span','frameCandy20',null,null,frame);d.textContent=icon;d.style.left=x+'%';d.style.top=y+'%';d.style.setProperty('--angle',angle+'deg');d.style.animationDelay=-(i%3)*.7+'s'});
 }
 function blinkOnce(double=false){
  if(document.hidden||gestureActive)return;
  clearTimeout(blinkRestore);const token=++blinkSequence,sprite=$('meaSprite');
  sprite.src=blinkArt;
  blinkRestore=setTimeout(()=>{
   if(token!==blinkSequence||gestureActive)return;sprite.src=openArt;
   if(double)blinkRestore=setTimeout(()=>{if(token===blinkSequence&&!gestureActive)blinkOnce(false)},180)
  },155);
 }
 function scheduleBlink(delay=1800+Math.random()*1900){clearTimeout(blinkTimer);blinkTimer=setTimeout(()=>{if(!document.hidden&&!gestureActive)blinkOnce(Math.random()<.28);scheduleBlink()},delay)}
 function stopGesture(){clearTimeout(gestureTimer);clearTimeout(blinkRestore);blinkSequence++;gestureActive=false;pawn.classList.remove('wave','idleJoy');$('meaSprite').src=openArt}
 // Deform the original flat render locally: alternate feet beneath the dress.
 // No new character artwork; the original source is restored on every stop.
 async function prepareWalkArt(){
  if(reduced)return;
  try{
   const images=await Promise.all([openArt,blinkArt].map(src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=src})));
   const cv=document.createElement('canvas'),w=images[0].naturalWidth,h=images[0].naturalHeight;
   if(!w||!h||images.some(i=>i.naturalWidth!==w||i.naturalHeight!==h))return;
   cv.width=w;cv.height=h;cv.className='walkCanvas18';cv.setAttribute('aria-hidden','true');
   const context=cv.getContext('2d',{willReadFrequently:true});if(!context)return;
   const frameData=images.map(i=>{context.clearRect(0,0,w,h);context.drawImage(i,0,0);return context.getImageData(0,0,w,h)});
   const out=context.createImageData(w,h),weights=[];
   const smooth=(v)=>v<=0?0:v>=1?1:v*v*(3-2*v);
   for(let y=Math.floor(h*.65);y<Math.ceil(h*.875);y++)for(let x=Math.floor(w*.15);x<Math.ceil(w*.86);x++){
    const nx=x/w,ny=y/h,env=smooth((ny-.65)/.09)*smooth((.875-ny)/.05);
    const left=Math.exp(-Math.pow((nx-.32)/.15,2)*2)*env,right=Math.exp(-Math.pow((nx-.66)/.16,2)*2)*env;
    if(left+right>.015)weights.push([x,y,left,right]);
   }
   $('pawnArt').append(cv);walkCanvas=cv;walkContext=context;walkFrames={frameData,out,weights,w,h};
  }catch(error){console.warn('Mea walk artwork fallback:',error)}
 }
 function stopWalkArt(){if(walkRaf)cancelAnimationFrame(walkRaf);walkRaf=0;pawn.classList.remove('walkRendered18')}
 function startWalkArt(direction){
  if(pawn.classList.contains('mea3dReady')||!walkFrames||!walkContext||reduced||typeof requestAnimationFrame!=='function')return;
  stopWalkArt();const start=performance.now(),{frameData,out,weights,w,h}=walkFrames;let lastDraw=-Infinity;
  function draw(now){
   if(!pawn.classList.contains('walking18')){stopWalkArt();return}
   if(now-lastDraw<30){walkRaf=requestAnimationFrame(draw);return}lastDraw=now;
   const elapsed=Math.max(0,now-start),phase=Math.sin(elapsed/600*Math.PI*2);
   const fade=Math.min(1,elapsed/95,Math.max(0,(walkMs-elapsed)/120));
   const stride=phase*fade,source=frameData[$('meaSprite').src===blinkArt?1:0].data,dest=out.data;
   dest.set(source);
   for(const [x,y,l,r] of weights){
    const lift=(Math.max(0,stride)*l+Math.max(0,-stride)*r)*h*.038;
    const dx=stride*(l-r)*w*.055*direction;
    const sx=Math.max(0,Math.min(w-1,x-dx)),sy=Math.max(0,Math.min(h-1,y+lift));
    const x0=Math.floor(sx),y0=Math.floor(sy),x1=Math.min(w-1,x0+1),y1=Math.min(h-1,y0+1),fx=sx-x0,fy=sy-y0;
    const i=(y*w+x)*4,p=(y0*w+x0)*4,q=(y0*w+x1)*4,r0=(y1*w+x0)*4,s=(y1*w+x1)*4;
    for(let k=0;k<4;k++)dest[i+k]=(source[p+k]*(1-fx)+source[q+k]*fx)*(1-fy)+(source[r0+k]*(1-fx)+source[s+k]*fx)*fy;
   }
   walkContext.putImageData(out,0,0);pawn.classList.add('walkRendered18');walkRaf=requestAnimationFrame(draw);
  }
  walkRaf=requestAnimationFrame(draw)
 }
 function gesture(wave=true){stopGesture();gestureActive=true;if(wave){$('meaSprite').src=waveArt;fresh(pawn,'wave')}else fresh(pawn,'idleJoy');gestureTimer=setTimeout(stopGesture,1660)}
 function reset(){stopGesture();stopWalkArt();pawn.classList.remove('walking18','walkReady18','walkBrake18');clearModalFx();if(shadow)shadow.classList.remove('jumping');pawn.classList.remove('hop','anticipate','cheer','gentle','victory16','arrival20');$('glow').classList.remove('on','landing');board.classList.remove('camera16');die.classList.remove('landed16','result');cube.classList.remove('landed');cube.style.transform='rotateX(-15deg) rotateY(20deg)';$('dieLabel').hidden=true}
 function pawnPlace(x,y){put(pawn,x,y);if(shadow)put(shadow,x,y);}
 function position(pos,light=true){const [x,y]=xy[pos];pawnPlace(x,y);put($('glow'),x,y);$('glow').classList.toggle('on',light)}
 function burst(x,y,icons=['✦','★','✨'],count=20){
  count=Math.min(count,reduced?4:35,Math.max(0,170-activeParticles));
  for(let i=0;i<count;i++){const e=add('span','spark',x,y);e.setAttribute('aria-hidden','true');e.textContent=icons[i%icons.length];const a=Math.random()*Math.PI*2,r=28+Math.random()*Math.min(135,board.clientWidth*.18);e.style.setProperty('--dx',Math.cos(a)*r+'px');e.style.setProperty('--dy',Math.sin(a)*r+'px');activeParticles++;setTimeout(()=>{e.remove();activeParticles--},reduced?400:1420)}
 }
 function ring(x,y,delay=0){const r=add('div','landing-ring',x,y);r.style.animationDelay=delay+'ms';remove(r,delay+980)}
 function trail(x,y){remove(add('div','trail',x,y),750)}
 function tilePulse(x,y,land=false){
  const t=add('div','tilePulse17'+(land?' arrival':''));
  put(t,x,y);t.setAttribute('aria-hidden','true');remove(t,land?1900:790);
 }
 function clearModalFx(){modalFx?.replaceChildren()}
 function modalBurst(kind='open',target=null){
  if(!modalFx)return;const bounds=modalFx.getBoundingClientRect();if(!bounds.width||!bounds.height)return;
  const panel=$('modal').querySelector('.panel'),rect=(target||panel)?.getBoundingClientRect();if(!rect)return;
  const n=reduced?4:kind==='victory'?36:kind==='answer'?22:26;
  for(let i=0;i<n;i++){const p=add('span','modalSpark17',null,null,modalFx),angle=i/n*Math.PI*2;
   const edge=kind==='open'||kind==='victory',cx=rect.left-bounds.left+rect.width/2+(edge?Math.cos(angle)*rect.width*.47:0),cy=rect.top-bounds.top+rect.height/2+(edge?Math.sin(angle)*rect.height*.43:0);
   p.style.left=cx/bounds.width*100+'%';p.style.top=cy/bounds.height*100+'%';
   p.style.setProperty('--dx',Math.cos(angle)*(26+Math.random()*62)+'px');p.style.setProperty('--dy',Math.sin(angle)*(26+Math.random()*62)-22+'px');p.style.setProperty('--delay',(i%6)*35+'ms');p.style.setProperty('--spin',(-80+Math.random()*160)+'deg');p.textContent=['✦','★','♥','✧'][i%4];remove(p,1500);
  }
 }
 async function correctCelebration(pos,button){
  const modal=$('modal'),panel=modal.querySelector('.panel');modal.classList.add('correctParty');
  const fx=add('div','correctPartyFx',null,null,modal);fx.setAttribute('aria-hidden','true');
  const title=add('div','correctPartyTitle',null,null,fx);title.textContent='★ FANTASTISK! ★';
  const colors=['#ffd45c','#ff8fc9','#a5edc9','#bca5ff','#8adfff'];
  for(let i=0;i<(reduced?8:100);i++){const p=add('i','correctPartyConfetti',null,null,fx);p.style.left=(Math.random()*100)+'%';p.style.setProperty('--c',colors[i%5]);p.style.setProperty('--drift',(Math.random()*180-90)+'px');p.style.animationDelay=(Math.random()*.8)+'s';p.style.animationDuration=(2+Math.random()*1.1)+'s';p.textContent=i%9===0?'★':i%7===0?'♥':'';}
  const [x,y]=xy[pos];
  try{GameAudio.fanfare();modalBurst('victory',button);confetti();await wait(650);modalBurst('victory',panel);burst(x,y,['★','♥','✨'],30);await wait(850);modalBurst('victory',panel);await wait(1700)}finally{fx.remove();modal.classList.remove('correctParty')}
 }
 function banner(text){const b=add('div','eventBanner');b.textContent=text;remove(b,1550)}
 function bubble(pos,text){const [x,y]=xy[pos];const b=add('span','idle-bubble',Math.min(725,Math.max(125,x+(x<425?100:-100))),Math.max(65,y-130));b.textContent=text;remove(b,1850)}
 function animate(e,frames,duration){if(!reduced&&typeof e.animate==='function'){const a=e.animate(frames,{duration,easing:'linear',fill:'none'});a.finished.catch(()=>{});return a}return null}
 async function roll(n){
  die.classList.remove('landed16','result');die.classList.add('tumbling17');cube.classList.remove('landed');$('dieLabel').hidden=true;
  const [x,y]=finalAngles[n-1],end='rotateX('+(2160+x)+'deg) rotateY('+(3600+y)+'deg) rotateZ(1080deg)';
  const frames=[{transform:cube.style.transform||'rotateX(-15deg) rotateY(20deg) rotateZ(0deg)',offset:0},{transform:'rotateX(800deg) rotateY(1320deg) rotateZ(390deg)',offset:.22},{transform:'rotateX(1680deg) rotateY(2780deg) rotateZ(840deg)',offset:.55},{transform:'rotateX('+(2140+x)+'deg) rotateY('+(3570+y)+'deg) rotateZ(1070deg)',offset:.88},{transform:end,offset:1}];
  const a=animate(cube,frames,1950),b=animate(die,[{transform:'translateY(0) scale(1)'},{transform:'translateY(-36px) rotate(-5deg) scale(1.07)',offset:.14},{transform:'translateY(0) scale(1.05,.92)',offset:.27},{transform:'translateY(-26px) rotate(4deg)',offset:.40},{transform:'translateY(0) scale(1.07,.91)',offset:.53},{transform:'translateY(-15px)',offset:.68},{transform:'translateY(0) scale(1.04,.96)',offset:.79},{transform:'translateY(-6px)',offset:.9},{transform:'translateY(0) scale(1)'}],1950);
  const rattles=[0,70,145,230,320,425,540,665,800,950,1115,1290,1485,1690,1870];const timers=reduced?[]:rattles.map(t=>setTimeout(GameAudio.diceRattle,t));
  if(!a&&!reduced)cube.classList.add('rolling');
  try{await wait(1950)}finally{timers.forEach(clearTimeout);a?.cancel();b?.cancel();cube.classList.remove('rolling');die.classList.remove('tumbling17')}
  [...cube.children].forEach(f=>f.classList.toggle('resultFace22',Number(f.dataset.n)===n));
  cube.style.transition='none';cube.style.transform=finalTransform(n);void cube.offsetWidth;cube.style.transition='';cube.classList.add('landed');die.classList.add('landed16');fresh(die,'result');$('dieLabel').textContent=n+' øjne';$('dieLabel').hidden=false;
  for(let i=0;i<(reduced?3:12);i++){const e=add('span','die-star',null,null,die);e.textContent=i%2?'✦':'★';let ang=i*Math.PI*2/12,r=43+Math.random()*35;e.style.setProperty('--dx',Math.cos(ang)*r+'px');e.style.setProperty('--dy',Math.sin(ang)*r+'px');e.style.animationDelay=(i%4)*55+'ms';remove(e,1800)}
  GameAudio.diceResult();
 }
 function cheer(cls='cheer'){stopGesture();fresh(pawn,cls)}
 function uncheer(){pawn.classList.remove('cheer','gentle','victory16','arrival20')}
 async function hop(from,to,j){
  const [ox,oy]=xy[from],[x,y]=xy[to],direction=x<ox?-1:x>ox?1:y<oy?-1:1;
  pawn.classList.remove('hop','settle17','walkBrake18');pawn.style.setProperty('--walk-dir',String(direction));
  fresh(pawn,'walkReady18');await wait(140);pawn.classList.remove('walkReady18');
  fresh(pawn,'walking18');if(shadow)fresh(shadow,'walking18');startWalkArt(direction);
  pawnPlace(x,y);$('glow').classList.remove('on');
  const steps=[150,450,750],timers=reduced?[]:steps.map((t,k)=>setTimeout(()=>{
   GameAudio.footstep(j*3+k);
   if(k===1&&j%2===0)blinkOnce(Math.random()<.18);
   const p=t/walkMs,eased=p*p*(3-2*p),fx=ox+(x-ox)*eased,fy=oy+(y-oy)*eased;
   const step=add('span','stepSpark18',fx,fy);step.textContent=k%2?'·':'✦';step.setAttribute('aria-hidden','true');remove(step,480);
  },t));
  try{await wait(walkMs)}finally{timers.forEach(clearTimeout);stopWalkArt();pawn.classList.remove('walking18');shadow?.classList.remove('walking18')}
  position(to);fresh(pawn,'walkBrake18');tilePulse(x,y);trail(x,y);ring(x,y);burst(x,y,['✦','·','★'],8);GameAudio.hopImpact(j);GameAudio.pass();
  await wait(200);pawn.classList.remove('walkBrake18');
 }
 async function nuggets(){
  banner('NUGGETREGN!');GameAudio.questionSound();
  const count=reduced?12:34;
  const plans=Array.from({length:count},(_,i)=>({
   delay:i===0?0:Math.random()*3800,
   x:65+Math.random()*720,y:90+Math.random()*665,
   fall:reduced?180:1050+Math.random()*650,
   rest:reduced?180:1550+Math.random()*1800,
   fade:reduced?180:1250+Math.random()*550,
   rotation:-175+Math.random()*350,spin:(Math.random()<.5?-1:1)*(150+Math.random()*300),
   size:4.7+Math.random()*4.1,shape:Math.floor(Math.random()*4)
  }));
  const jobs=plans.map(async(p,i)=>{
   await wait(p.delay);
   const e=add('div','nug nugShape'+p.shape,p.x,p.y);
   e.style.setProperty('--fall',p.fall+'ms');e.style.setProperty('--fade',p.fade+'ms');
   e.style.setProperty('--rot',p.rotation+'deg');e.style.setProperty('--spin',p.spin+'deg');
   e.style.setProperty('--size',p.size+'%');
   GameAudio.nugFall();
   await wait(p.fall);
   e.classList.add('rest');GameAudio.nugLand(i);burst(p.x,p.y,['✦','·'],3);
   await wait(p.rest);
   e.classList.remove('rest');e.classList.add('vanish');GameAudio.nugPoof();burst(p.x,p.y,['✦','·','✨'],7);
   for(let k=0;k<(reduced?1:3);k++){
    const steam=add('span','steam',p.x+(Math.random()-.5)*32,p.y+(Math.random()-.5)*24);
    steam.style.setProperty('--puff',(4+Math.random()*5)+'%');steam.style.setProperty('--px',(-38+Math.random()*76)+'px');
    steam.style.animationDelay=k*100+'ms';remove(steam,Math.max(1050,p.fade));
   }
   await wait(p.fade);e.remove();
  });
  await Promise.all(jobs);await wait(350);
 }
 async function landing(pos,stop){
  const [x,y]=xy[pos];$('glow').classList.add('on','landing');tilePulse(x,y,true);ring(x,y);ring(x,y,210);ring(x,y,440);burst(x,y,['✦','★','✨','💗'],32);
  const b=add('span','tile-message',Math.max(125,Math.min(725,x)),Math.max(55,y-48));b.textContent=stop.name+'!';remove(b,1800);
  board.style.setProperty('--camera-x',x/8.5+'%');board.style.setProperty('--camera-y',y/8.5+'%');board.classList.add('camera16');
  GameAudio.land();GameAudio.voice(stop.name==='Få McNuggets'?'laughter':'anime gasp');stopGesture();fresh(pawn,'arrival20');
  await wait(1550);pawn.classList.remove('arrival20');
  if(stop.name==='Få McNuggets')await nuggets();else{const icons=stop.name==='Koloniarn'?['🌱','🌸','🦋']:stop.name==='Drivhus'?['🌿','🌼','✨']:stop.name==='Gamle dage'?['✦','📷','🕰️']:['💗','✨','★'];for(let i=0;i<3;i++){await wait(400);burst(x,y,icons,12)}await wait(350)}
  uncheer();board.classList.remove('camera16');await wait(260);
 }
 function confetti(){for(let i=0;i<(reduced?10:65);i++){const e=add('i','confetti15');e.style.left=Math.random()*100+'%';e.style.setProperty('--c',['#ff79ac','#ffd252','#a9e8bd','#b9a0ff','#7acdec'][i%5]);e.style.setProperty('--drift',(Math.random()*160-80)+'px');e.style.animationDelay=Math.random()*.8+'s';e.style.animationDuration=(2.4+Math.random()*1.4)+'s';remove(e,4900)}}
 function finaleFocus(pos,on){const [x,y]=xy[pos];board.style.setProperty('--camera-x',x/8.5+'%');board.style.setProperty('--camera-y',y/8.5+'%');board.classList.toggle('camera16',on);$('glow').classList.toggle('on',on);if(on){ring(x,y);tilePulse(x,y,true)}}
 let scoreStage=null,scoreSprite=null,scoreEmote=null,scoreBlinkTimer=null,scoreMoodName='wait',scoreCanvas=null,scoreRaf=0,scoreMotionStart=0;
 function endScoreStage(){
  clearTimeout(scoreBlinkTimer);scoreBlinkTimer=null;if(scoreRaf)cancelAnimationFrame(scoreRaf);scoreRaf=0;scoreCanvas=null;scoreStage?.remove();scoreStage=null;scoreSprite=null;scoreEmote=null;
  board.classList.remove('finalStage41');const m=$('modal');m.classList.remove('finalStage41','moodWait41','moodRight41','moodWrong41','moodWin41','moodLoss41','finalResult41','questionStage47');$('question').classList.remove('finalResultPop41');
 }
 // Original 164 x 351 artwork: independently articulate the two extracted arms.
 const armPose47=[
  {pivot:[60,139],points:[[53,132],[65,137],[71,149],[67,166],[63,184],[61,198],[59,213],[54,222],[45,221],[39,216],[40,203],[36,199],[39,183],[44,159]],bg:[6,23],coat:[74,94],seam:56,angle:139},
  {pivot:[118,139],points:[[114,132],[124,135],[133,145],[139,159],[141,171],[138,182],[132,190],[124,194],[117,184],[114,176],[119,166],[114,151]],bg:[145,163],coat:[95,112],seam:125,angle:-137}
 ];
 function poseAmount47(ms,duration=2350){
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  return smooth(ms/470)*smooth((duration-ms)/600);
 }
 function drawMeaPose47(cx,original,blink,mood,p){
  cx.clearRect(0,0,164,351);cx.drawImage(original,0,0,164,351);
  if(p<=0)return;
  const happy=mood==='right'||mood==='win',sad=mood==='wrong'||mood==='loss';
  if(!happy&&!sad)return;
  function clip(points){cx.beginPath();points.forEach(([x,y],i)=>i?cx.lineTo(x,y):cx.moveTo(x,y));cx.closePath();cx.clip()}
  function strip(x0,x1,dx,dw){cx.drawImage(original,x0,132,x1-x0,94,dx,132,dw,94)}
  // Retouch only the original arm silhouettes. Feet, base and the remaining coat stay in place.
  for(let i=0;i<armPose47.length;i++){
   const a=armPose47[i];cx.save();clip(a.points);
   cx.globalAlpha=Math.min(1,p*5);
   if(i===0){strip(...a.bg,35,a.seam-35);strip(...a.coat,a.seam,18)}
   else{strip(...a.coat,112,a.seam-112);strip(...a.bg,a.seam,18)}
   cx.restore();
  }
  if(sad){
   // A local face nod using the original closed-eye frame, with a gentle downturned mouth.
   cx.save();cx.beginPath();cx.ellipse(91,86,42,35,0,0,Math.PI*2);cx.clip();
   cx.globalAlpha=p;cx.translate(91,114);cx.rotate(.045*p);cx.translate(-91,-114+2*p);
   cx.drawImage(blink||original,0,0,164,351);
   cx.fillStyle='#f2b47e';cx.beginPath();cx.ellipse(104,99,10,5,0,0,Math.PI*2);cx.fill();
   cx.strokeStyle='#9e4d31';cx.lineWidth=1.6;cx.lineCap='round';cx.beginPath();cx.moveTo(98,102);cx.quadraticCurveTo(105,95,112,101);cx.stroke();cx.restore();
  }
  for(let i=0;i<armPose47.length;i++){
   const a=armPose47[i], [x,y]=a.pivot;cx.save();cx.translate(x,y);
   cx.rotate((happy?a.angle:(i===0?-5:12))*p*Math.PI/180);
   if(sad)cx.scale(1,1+(i===0?.035:.32)*p);
   cx.translate(-x,-y);clip(a.points);cx.drawImage(original,0,0,164,351);cx.restore();
  }
 }
 let poseImages47=null;
 function loadPoseImages47(){
  if(!poseImages47)poseImages47=Promise.all([openArt,blinkArt].map(src=>new Promise((ok,fail)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=fail;i.src=src}))).then(images=>{
   // Normalize once: source art stays byte-for-byte unchanged in the repository.
   return images.map(img=>{const cv=document.createElement('canvas');cv.width=164;cv.height=351;cv.getContext('2d').drawImage(img,0,0,164,351);return cv});
  }).catch(e=>{console.warn('Mea pose artwork unavailable',e);return null});
  return poseImages47;
 }
 async function startScoreMotion(){
  const stage=scoreStage,sprite=scoreSprite;if(!stage||!sprite)return;
  const images=await loadPoseImages47();if(!images||scoreStage!==stage)return;
  const cv=add('canvas','scoreSprite41 scoreCanvas45 poseCanvas47',null,null,stage);cv.width=164;cv.height=351;cv.setAttribute('aria-hidden','true');
  const cx=cv.getContext('2d');if(!cx){cv.remove();return}
  scoreCanvas=cv;let last=-Infinity;
  function frame(now){
   if(scoreStage!==stage||scoreCanvas!==cv)return;
   if(now-last>=32){
    last=now;const mood=scoreMoodName,reacting=mood!=='wait';
    const p=reacting?(reduced?1:poseAmount47(now-scoreMotionStart)):0;
    if(p>0){drawMeaPose47(cx,images[0],images[1],mood,p);sprite.classList.add('scoreMotionSource45');cv.classList.add('poseVisible47')}
    else{sprite.classList.remove('scoreMotionSource45');cv.classList.remove('poseVisible47')}
   }
   scoreRaf=requestAnimationFrame(frame);
  }
  scoreRaf=requestAnimationFrame(frame);
 }
 function enableScoreClick(handler){
  if(!scoreStage)return;
  scoreStage.classList.add('scoreClickable45');scoreStage.removeAttribute('aria-hidden');scoreStage.setAttribute('role','button');scoreStage.setAttribute('tabindex','0');scoreStage.setAttribute('aria-label','Klik på Mea og hør hende reagere');
  scoreStage.onclick=handler;scoreStage.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();handler()}};
 }
 function stageBlink(){
  clearTimeout(scoreBlinkTimer);
  if(!scoreSprite)return;
  scoreBlinkTimer=setTimeout(()=>{
   if(!scoreSprite)return;
   if(document.hidden){stageBlink();return}
   scoreSprite.src=blinkArt;scoreBlinkTimer=setTimeout(()=>{if(scoreSprite){scoreSprite.src=openArt;stageBlink()}},150);
  },2200+Math.random()*1600);
 }
 function startScoreStage(question=false){
  endScoreStage();const m=$('modal');m.classList.add('finalStage41');if(question)m.classList.add('questionStage47');board.classList.add('finalStage41');
  scoreStage=add('div','scoreMea41',null,null,m);scoreStage.setAttribute('aria-hidden','true');
  const halo=add('div','scoreHalo41',null,null,scoreStage);
  scoreSprite=add('img','scoreSprite41',null,null,scoreStage);scoreSprite.alt='';scoreSprite.src=openArt;
  scoreEmote=add('span','scoreEmote43',null,null,scoreStage);scoreEmote.setAttribute('aria-hidden','true');
  scoreMood('wait');startScoreMotion();
 }
 function scoreMood(mood){
  if(!scoreStage||!scoreSprite)return;
  scoreMoodName=mood;const m=$('modal');
  m.classList.remove('moodWait41','moodRight41','moodWrong41','moodWin41','moodLoss41');
  const names={wait:'Wait',right:'Right',wrong:'Wrong',win:'Win',loss:'Loss'};
  m.classList.add('mood'+names[mood]+'41');
  clearTimeout(scoreBlinkTimer);
  scoreSprite.src=openArt;scoreMotionStart=performance.now();
  if(mood==='wrong'||mood==='loss'){scoreSprite.src=blinkArt;scoreBlinkTimer=setTimeout(()=>{if(scoreSprite){scoreSprite.src=openArt;stageBlink()}},220)}
  if(scoreEmote){scoreEmote.textContent={wait:'',right:'✦',wrong:'💧',win:'★',loss:'💧'}[mood];fresh(scoreEmote,'emotePop43')}
  fresh(scoreStage,'react41');if(mood!=='wrong'&&mood!=='loss')stageBlink();
 }
 function startQuestionStage(){startScoreStage(true)}
 function questionReaction(ok){scoreMood(ok?'right':'wrong')}
 function endQuestionStage(){endScoreStage()}
 function finalScoreReveal(){
  $('modal').classList.add('finalResult41');$('question').classList.remove('scorePop36');fresh($('question'),'finalResultPop41');
 }
 function scorePulse(points){fresh($('question'),'scorePop36');if(points>0)modalBurst('answer',$('question'))}
 async function crownCheer(){cheer();await wait(1450);uncheer();gesture(true);await wait(1650);stopGesture()}
 async function candyFireworks(good){
  const waves=good?5:1,colors=['🍬','🍭','🧁','🍫','★','✦','💗'];
  for(let w=0;w<waves;w++){
   if(good)GameAudio.candyFirework();
   if(modalFx){const cx=[20,80,50,28,73][w],cy=[28,24,43,63,58][w];for(let i=0;i<(reduced?4:good?22:7);i++){
    const p=add('span','candyFirework36',null,null,modalFx);p.textContent=colors[(i+w)%colors.length];p.style.left=cx+'%';p.style.top=cy+'%';const angle=i*2*Math.PI/(reduced?4:good?22:7),r=(good?55:30)+Math.random()*(good?105:40);p.style.setProperty('--dx',Math.cos(angle)*r+'px');p.style.setProperty('--dy',Math.sin(angle)*r+'px');p.style.setProperty('--spin',(i%2?-1:1)*(90+i*13)+'deg');remove(p,1550)
   }}await wait(good?410:700)
  }await wait(850)
 }
 async function victory(pos,quiet=false){const [x,y]=xy[pos];board.style.setProperty('--camera-x',x/8.5+'%');board.style.setProperty('--camera-y',y/8.5+'%');board.classList.add('camera16');$('glow').classList.add('on','landing');banner('HURRA!');confetti();fresh(pawn,'victory16');if(!quiet){GameAudio.fanfare();GameAudio.voice('laughter')}for(let i=0;i<5;i++){burst(i%2?x:130+Math.random()*590,i%2?y:140+Math.random()*480,['★','💗','✦','🎉'],27);await wait(440)}pawn.classList.remove('victory16');gesture(true);await wait(1650);stopGesture();board.classList.remove('camera16');await wait(350);confetti()}
 return {init,reset,position,roll,hop,landing,questionArt,burst,cheer,uncheer,gesture,stopGesture,bubble,confetti,victory,wait,finalTransform,modalBurst,clearModalFx,correctCelebration,finaleFocus,scorePulse,startScoreStage,endScoreStage,startQuestionStage,questionReaction,endQuestionStage,enableScoreClick,scoreMood,finalScoreReveal,crownCheer,candyFireworks};
})();
