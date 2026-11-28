"use strict";
const $=id=>document.getElementById(id),sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const GameEffects=(()=>{
 const board=$('board'),pawn=$('pawn'),cube=$('cube'),die=$('die'),reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const dots={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
 const faces=['rotateY(0deg)','rotateY(90deg)','rotateY(180deg)','rotateY(-90deg)','rotateX(90deg)','rotateX(-90deg)'];
 const finalAngles=[[0,0],[0,-90],[0,180],[0,90],[-90,0],[90,0]];
 const finalTransform=n=>{const [x,y]=finalAngles[n-1];return 'rotateX('+x+'deg) rotateY('+y+'deg) rotateZ(0deg)'};
 let blinkTimer,blinkRestore,gestureTimer,gestureActive=false,activeParticles=0,shadow=null,modalFx=null;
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
  scheduleBlink();
 }
 function scheduleBlink(){clearTimeout(blinkTimer);blinkTimer=setTimeout(()=>{if(!document.hidden&&!gestureActive&&!pawn.classList.contains('hop')&&!pawn.classList.contains('anticipate')){$('meaSprite').src=blinkArt;clearTimeout(blinkRestore);blinkRestore=setTimeout(()=>{if(!gestureActive)$('meaSprite').src=openArt},135)}scheduleBlink()},2400+Math.random()*2900)}
 function stopGesture(){clearTimeout(gestureTimer);clearTimeout(blinkRestore);gestureActive=false;pawn.classList.remove('wave','idleJoy');$('meaSprite').src=openArt}
 function gesture(wave=true){stopGesture();gestureActive=true;if(wave){$('meaSprite').src=waveArt;fresh(pawn,'wave')}else fresh(pawn,'idleJoy');gestureTimer=setTimeout(stopGesture,1660)}
 function reset(){stopGesture();clearModalFx();if(shadow)shadow.classList.remove('jumping');pawn.classList.remove('hop','anticipate','cheer','gentle','victory16');$('glow').classList.remove('on','landing');board.classList.remove('camera16');die.classList.remove('landed16','result');cube.classList.remove('landed');cube.style.transform='rotateX(-15deg) rotateY(20deg)';$('dieLabel').hidden=true}
 function position(pos,light=true){const [x,y]=xy[pos];put(pawn,x,y-23);if(shadow)put(shadow,x,y);put($('glow'),x,y);$('glow').classList.toggle('on',light)}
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
 function banner(text){const b=add('div','eventBanner');b.textContent=text;remove(b,1550)}
 function bubble(pos,text){const [x,y]=xy[pos];const b=add('span','idle-bubble',Math.min(725,Math.max(125,x+(x<425?100:-100))),Math.max(65,y-130));b.textContent=text;remove(b,1850)}
 function animate(e,frames,duration){if(!reduced&&typeof e.animate==='function'){const a=e.animate(frames,{duration,easing:'linear',fill:'none'});a.finished.catch(()=>{});return a}return null}
 async function roll(n){
  die.classList.remove('landed16','result');die.classList.add('tumbling17');cube.classList.remove('landed');$('dieLabel').hidden=true;
  const [x,y]=finalAngles[n-1],end='rotateX('+(720+x)+'deg) rotateY('+(1080+y)+'deg) rotateZ(360deg)';
  const frames=[{transform:getComputedStyle(cube).transform,offset:0},{transform:'rotateX(235deg) rotateY(420deg) rotateZ(90deg)',offset:.22},{transform:'rotateX(510deg) rotateY(810deg) rotateZ(235deg)',offset:.55},{transform:'rotateX('+(700+x)+'deg) rotateY('+(1050+y)+'deg) rotateZ(350deg)',offset:.88},{transform:end,offset:1}];
  const a=animate(cube,frames,3000),b=animate(die,[{transform:'translateY(0) scale(1)'},{transform:'translateY(-36px) rotate(-5deg) scale(1.07)',offset:.14},{transform:'translateY(0) scale(1.05,.92)',offset:.27},{transform:'translateY(-26px) rotate(4deg)',offset:.40},{transform:'translateY(0) scale(1.07,.91)',offset:.53},{transform:'translateY(-15px)',offset:.68},{transform:'translateY(0) scale(1.04,.96)',offset:.79},{transform:'translateY(-6px)',offset:.9},{transform:'translateY(0) scale(1)'}],3000);
  const rattles=[0,105,225,355,490,650,820,990,1180,1370,1560,1750,1960,2180,2430,2680,2860];const timers=reduced?[]:rattles.map(t=>setTimeout(GameAudio.diceRattle,t));
  if(!a&&!reduced)cube.classList.add('rolling');
  try{await wait(3000)}finally{timers.forEach(clearTimeout);a?.cancel();b?.cancel();cube.classList.remove('rolling');die.classList.remove('tumbling17')}
  cube.style.transform=finalTransform(n);cube.classList.add('landed');die.classList.add('landed16');fresh(die,'result');$('dieLabel').textContent=n+' øjne';$('dieLabel').hidden=false;
  for(let i=0;i<(reduced?3:12);i++){const e=add('span','die-star',null,null,die);e.textContent=i%2?'✦':'★';let ang=i*Math.PI*2/12,r=43+Math.random()*35;e.style.setProperty('--dx',Math.cos(ang)*r+'px');e.style.setProperty('--dy',Math.sin(ang)*r+'px');e.style.animationDelay=(i%4)*55+'ms';remove(e,1800)}
  GameAudio.diceResult();
 }
 function cheer(cls='cheer'){stopGesture();fresh(pawn,cls)}
 function uncheer(){pawn.classList.remove('cheer','gentle','victory16')}
 async function hop(from,to,j){
  const [ox,oy]=xy[from],[x,y]=xy[to];pawn.classList.remove('hop','settle17');fresh(pawn,'anticipate');await wait(160);
  pawn.classList.remove('anticipate');pawn.style.setProperty('--lean',x<ox?'-12deg':x>ox?'12deg':y<oy?'-5deg':'5deg');
  if(shadow)fresh(shadow,'jumping');fresh(pawn,'hop');position(to);GameAudio.hopSound(j);
  await wait(610);tilePulse(x,y);trail(x,y);ring(x,y);burst(x,y,['✦','·','★'],8);GameAudio.hopImpact(j);GameAudio.pass();
  await wait(90);pawn.classList.remove('hop');shadow?.classList.remove('jumping');fresh(pawn,'settle17');await wait(100);pawn.classList.remove('settle17');
 }
 async function nuggets(){
  banner('NUGGETREGN!');GameAudio.questionSound();
  const jobs=Array.from({length:reduced?12:34},(_,i)=>(async()=>{await wait(i*67+Math.random()*35);const x=45+Math.random()*755,y=100+Math.random()*675,fall=660+Math.random()*280,e=add('div','nug',x,y);e.style.setProperty('--fall',fall+'ms');e.style.setProperty('--rot',(-165+Math.random()*330)+'deg');e.style.setProperty('--size',(4.7+Math.random()*4.1)+'%');GameAudio.nugFall();await wait(fall);e.classList.add('rest');GameAudio.nugLand();burst(x,y,['✦','·'],3);await wait(760+Math.random()*720);e.classList.remove('rest');e.classList.add('vanish');GameAudio.nugPoof();burst(x,y,['✦','·','✨'],7);
  for(let k=0;k<(reduced?1:3);k++){const p=add('span','steam',x+(Math.random()-.5)*32,y+(Math.random()-.5)*24);p.style.setProperty('--puff',(4+Math.random()*5)+'%');p.style.setProperty('--px',(-38+Math.random()*76)+'px');p.style.animationDelay=k*50+'ms';remove(p,1050)}await wait(760);e.remove()})());await Promise.all(jobs);await wait(350)
 }
 async function landing(pos,stop){
  const [x,y]=xy[pos];$('glow').classList.add('on','landing');tilePulse(x,y,true);ring(x,y);ring(x,y,210);ring(x,y,440);burst(x,y,['✦','★','✨','💗'],32);
  const b=add('span','tile-message',Math.max(125,Math.min(725,x)),Math.max(55,y-48));b.textContent=stop.name+'!';remove(b,1800);
  board.style.setProperty('--camera-x',x/8.5+'%');board.style.setProperty('--camera-y',y/8.5+'%');board.classList.add('camera16');
  GameAudio.land();GameAudio.voice(stop.name==='Få McNuggets'?'laughter':'anime gasp');cheer();
  if(stop.name==='Få McNuggets')await nuggets();else{const icons=stop.name==='Havearbejde'?['🌱','🌸','🦋']:stop.name==='Drivhus'?['🌿','🌼','✨']:stop.name==='Gamle dage'?['✦','📷','🕰️']:['💗','✨','★'];for(let i=0;i<3;i++){await wait(400);burst(x,y,icons,12)}await wait(350)}
  uncheer();board.classList.remove('camera16');await wait(260);
 }
 function confetti(){for(let i=0;i<(reduced?10:65);i++){const e=add('i','confetti15');e.style.left=Math.random()*100+'%';e.style.setProperty('--c',['#ff79ac','#ffd252','#a9e8bd','#b9a0ff','#7acdec'][i%5]);e.style.setProperty('--drift',(Math.random()*160-80)+'px');e.style.animationDelay=Math.random()*.8+'s';e.style.animationDuration=(2.4+Math.random()*1.4)+'s';remove(e,4900)}}
 async function victory(pos){const [x,y]=xy[pos];board.style.setProperty('--camera-x',x/8.5+'%');board.style.setProperty('--camera-y',y/8.5+'%');board.classList.add('camera16');$('glow').classList.add('on','landing');banner('HURRA!');confetti();fresh(pawn,'victory16');GameAudio.fanfare();GameAudio.voice('laughter');for(let i=0;i<5;i++){burst(i%2?x:130+Math.random()*590,i%2?y:140+Math.random()*480,['★','💗','✦','🎉'],27);await wait(440)}pawn.classList.remove('victory16');gesture(true);await wait(1650);stopGesture();board.classList.remove('camera16');await wait(350);confetti()}
 return {init,reset,position,roll,hop,landing,burst,cheer,uncheer,gesture,stopGesture,bubble,confetti,victory,wait,finalTransform,modalBurst,clearModalFx};
})();
