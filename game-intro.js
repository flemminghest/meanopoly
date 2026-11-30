"use strict";

// Original short tropical overture. The existing Steelpan Island track is untouched.
function introOverture(){
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
 const c=new AC(),master=c.createGain(),musicBus=c.createGain(),effectsBus=c.createGain();master.gain.value=.72;musicBus.gain.value=.72;effectsBus.gain.value=.85;const comp=c.createDynamicsCompressor();musicBus.connect(master);effectsBus.connect(master);master.connect(comp).connect(c.destination);
 const start=c.currentTime+.08,beat=.44;
 const hz=n=>440*2**((n-69)/12);
 function pan(n,t,v=.11,d=.6,bus=musicBus){
  const f=hz(n);for(const [ratio,amp,decay] of [[1,1,1],[2,.32,.55],[3.01,.12,.28],[4.06,.05,.16]]){
   const o=c.createOscillator(),g=c.createGain();o.frequency.value=f*ratio;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v*amp,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d*decay);o.connect(g);g.connect(bus);o.start(t);o.stop(t+d*decay+.02)
  }
 }
 const chords=[[60,64,67,72],[57,60,64,69],[65,69,72,77],[67,71,74,79],[60,64,67,76]];
 const melody=[72,76,79,81,79,76,74,72,69,72,76,79,81,84,81,79,77,81,84,86,84,83,79,84,88,91];
 melody.forEach((n,i)=>pan(n,start+i*.32,.09+i*.001,.55));
 for(let i=0;i<20;i++){const chord=chords[Math.floor(i/4)];const t=start+i*beat;pan(chord[0]-12,t,.10,.45);chord.slice(1).forEach((n,j)=>pan(n,t+.16+j*.025,.033,.55))}
 [60,64,67,72,76,79,84].forEach((n,i)=>pan(n,start+8.85+i*.045,.085,1.05));
 // Lower the background before the final logo and let the last notes dissolve.
 musicBus.gain.setValueAtTime(.72,start+7.05);musicBus.gain.linearRampToValueAtTime(.18,start+8.25);musicBus.gain.linearRampToValueAtTime(.035,start+9.35);musicBus.gain.linearRampToValueAtTime(0,start+10.02);
 effectsBus.gain.setValueAtTime(.85,start+8.75);effectsBus.gain.linearRampToValueAtTime(.35,start+9.65);effectsBus.gain.linearRampToValueAtTime(0,start+10.22);
 // Musical accents synchronized with the flowers, winks, thumbs-up and sign.
 for(const [at,notes] of [[.35,[84,88,91]],[1.65,[79,84,88]],[2.9,[88,91]],[4.15,[84,91]],[5.3,[86,89,93]],[6.4,[79,84,88,91,96]],[7.1,[91,96]],[8.05,[67,72,76,79,84]],[9.35,[84,88,91,96]]])notes.forEach((n,j)=>pan(n,start+at+j*.055,.10,.55,effectsBus));
 // Separate sound effects: soft movement, sparkling magic and the final logo fanfare.
 const noise=c.createBuffer(1,Math.ceil(c.sampleRate*.7),c.sampleRate),samples=noise.getChannelData(0);
 for(let k=0;k<samples.length;k++)samples[k]=Math.random()*2-1;
 function whoosh(at,d,volume,from,to){
  const t=start+at,s=c.createBufferSource(),filter=c.createBiquadFilter(),g=c.createGain();s.buffer=noise;filter.type='bandpass';filter.Q.value=.9;
  filter.frequency.setValueAtTime(from,t);filter.frequency.exponentialRampToValueAtTime(to,t+d);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(volume,t+d*.22);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  s.connect(filter).connect(g).connect(effectsBus);s.start(t);s.stop(t+d+.01);
 }
 [[.18,.58,.12,450,2200],[.95,.28,.045,1600,4300],[2.85,.55,.10,700,2800],[4.05,.25,.045,1000,3100],[5.65,.32,.045,2200,800],[6.15,.48,.22,750,4500],[6.45,.24,.14,3900,1000],[7.25,.42,.055,1000,3600],[8.08,.62,.18,500,3400],[8.78,.30,.085,1800,600],[9.3,.52,.11,1600,6000]].forEach(a=>whoosh(...a));
 // Tiny candy pops, flutter chimes, wink sparkle and the logo's soft landing.
 for(const [at,n] of [[.62,84],[1.12,88],[1.45,79],[1.96,86],[2.35,91],[3.22,76],[3.85,81],[4.45,88],[5.15,84],[5.72,91],[6.55,96],[7.4,88],[7.76,93],[8.42,72],[8.8,84],[9.52,91]])pan(n,start+at,.042,.25,effectsBus);
 [91,96,100].forEach((n,j)=>pan(n,start+6.65+j*.065,.075,.36,effectsBus));
 [60,67,72].forEach((n,j)=>pan(n,start+8.42+j*.055,.08,.42,effectsBus));
 for(const at of [2.1,6.35,8.25])for(let j=0;j<8;j++)pan(79+j*2,start+at+j*.06,.065,.32,effectsBus);
 [67,72,76,79,84,88].forEach((n,j)=>pan(n,start+8.65+j*.09,.12,.85,effectsBus));
 let stopped=false,closeTimer=null;
 function stop(seconds=.55){if(stopped||c.state==='closed')return;stopped=true;clearTimeout(closeTimer);
  if(c.state!=='running'){c.close().catch(()=>{});return}
  const t=c.currentTime,g=master.gain;if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t);else{g.cancelScheduledValues(t);g.setValueAtTime(g.value,t)}
  g.linearRampToValueAtTime(0,t+seconds);closeTimer=setTimeout(()=>c.close().catch(()=>{}),seconds*1000+70);
 }
 return {context:c,resume:()=>c.resume().catch(()=>{}),stop};
}

window.MeaIntro=function(onPlay,onTest){
 const main=document.querySelector('main'),source=$('meaSprite');
 const root=document.createElement('section');root.className='meaIntro heroIntro26';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Velkommen til MeaNopoli');
 root.innerHTML=`<div class="introSky" aria-hidden="true"><div class="introRainbow"></div><div class="heroSun"></div></div>
 <div class="heroGarden" aria-hidden="true"></div><div class="introSweets" aria-hidden="true"></div><div class="heroButterflies46" aria-hidden="true"></div>
 <div class="heroScene"><div class="heroHalo"></div><div class="heroPortrait" aria-label="Mea">
 <div class="heroFigure"><img class="heroOriginal" alt="Mea i sin sorte kjole"><img class="heroWink" alt="" aria-hidden="true"><img class="heroBlink30" alt="" aria-hidden="true">
 <svg class="heroThumb" viewBox="0 0 164 351" aria-hidden="true">
 <defs><linearGradient id="heroSleeve" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#62554e"/><stop offset=".48" stop-color="#302924"/><stop offset="1" stop-color="#171514"/></linearGradient><linearGradient id="heroSkin" x1="0" y1="0" x2="1" y2=".8"><stop stop-color="#ffe1ac"/><stop offset=".55" stop-color="#f6af74"/><stop offset="1" stop-color="#bc7048"/></linearGradient></defs>
 <g stroke-linejoin="round"><path d="M66 137 Q59 131 51 139 L35 155 Q30 159 25 151 L20 129 L35 124 L44 140 L58 132 Q64 130 66 137Z" fill="url(#heroSleeve)" stroke="#382b26" stroke-width="1.4"/>
 <path d="M20 132 Q27 135 36 130 L34 123 L19 124Z" fill="#51423a" stroke="#382b26"/>
 <path d="M20 126 Q14 124 13 118 L11 106 Q10 101 14 98 Q17 96 21 100 L22 91 Q23 86 27 87 Q31 88 30 94 L29 101 Q39 98 41 104 Q44 109 41 112 Q44 117 39 120 Q38 125 32 125 L24 128Z" fill="url(#heroSkin)" stroke="#a96843" stroke-width="1.15"/>
 <path d="M24 104 Q31 101 37 104 M25 110 Q34 106 40 110 M26 116 Q34 112 39 115" fill="none" stroke="#d88c59" stroke-linecap="round" stroke-width="1.15"/>
 <path d="M16 104 Q14 110 17 116 M25 91 L24 98" fill="none" stroke="#ffe4bb" stroke-linecap="round" stroke-width="1.8"/></g></svg>
 </div><div class="heroTwinkle" aria-hidden="true">✦</div></div>
 <div class="heroReveal"><div class="heroSign heroBoardLogo46"><h1><img src="./intro-logo.svg?v=4.6" alt="MeaNopoli"></h1><p>Et magisk eventyr venter!</p></div></div><button class="introPlay heroPlay28" type="button" hidden>SPIL <span aria-hidden="true">★</span></button></div>
 <div class="heroBurst" aria-hidden="true"></div><section class="introFinaleTests42" aria-label="Test af afslutning"><strong>Test afslutningen direkte</strong><div class="introFinaleGrid42"><button type="button" data-finale-score="0">0 point</button><button type="button" data-finale-score="1">1 point</button><button type="button" data-finale-score="2">2 point</button><button type="button" data-finale-score="3">3 point</button><button type="button" data-finale-score="4">4 point</button><button type="button" data-finale-score="5">5 point</button></div></section><div class="introControls"><button type="button" id="introFull" aria-pressed="false">⛶ Fuld skærm</button><button type="button" class="introSkip">Spring intro over</button></div>`;
 document.body.append(root);main.inert=true;
 root.querySelector('.heroOriginal').src=source.src;root.querySelector('.heroWink').src=blinkArt;root.querySelector('.heroBlink30').src=blinkArt;

 const icons=['🍭','🍬','🌸','🌼','⭐','🧁','🌺','🍩','💗','✨','🌷','🍒'];
 const sweets=root.querySelector('.introSweets'),garden=root.querySelector('.heroGarden'),burst=root.querySelector('.heroBurst');
 for(let i=0;i<76;i++){const el=document.createElement('span');el.textContent=icons[i%icons.length];const side=i%2;el.style.setProperty('--x',(side?68+(i*17)%31:(i*17)%32)+'%');el.style.setProperty('--y',((i*29)%94)+'%');el.style.setProperty('--delay',((i%13)*.19)+'s');el.style.setProperty('--size',(1.3+(i%5)*.65)+'rem');sweets.append(el)}
 for(let i=0;i<32;i++){const el=document.createElement('span');el.textContent=['🌸','🌷','🍭','🌺','🌼','🍬'][i%6];el.style.setProperty('--x',(i*3.2)+'%');el.style.setProperty('--size',(2.6+(i%4)*.85)+'rem');el.style.setProperty('--delay',((i%8)*.12)+'s');garden.append(el)}
 for(let i=0;i<72;i++){const el=document.createElement('i');el.textContent=['★','✦','💗','✧'][i%4];const a=i*Math.PI*2/24;el.style.setProperty('--dx',Math.cos(a)*(140+i%5*35)+'px');el.style.setProperty('--dy',Math.sin(a)*(120+i%6*27)+'px');el.style.setProperty('--delay',([2.1,6.35,8.25][Math.floor(i/24)]+i%5*.09)+'s');burst.append(el)}
 const play=root.querySelector('.introPlay'),skip=root.querySelector('.introSkip');
 const butterflies=root.querySelector('.heroButterflies46');
 const plans=[
  ['depart','10%','94%','#ff8eb9',.45,5.3,1],
  ['depart','86%','92%','#ffd46b',1.6,5.6,-1],
  ['land','18%','91%','#c6a1f5',2.0,5.4,1],
  ['land','83%','91%','#8dddc9',3.2,5.9,-1],
  ['depart','6%','90%','#f7c885',6.35,3.0,1],
  ['land','67%','91%','#f39ecb',6.9,3.0,-1]
 ];
 plans.forEach(([kind,x,y,color,delay,duration,dir])=>{
  const b=document.createElement('span');b.className='heroButterfly46 '+kind;
  for(const [k,v] of Object.entries({x,y,color,delay:delay+'s',duration:duration+'s',dir}))b.style.setProperty('--'+k,String(v));
  b.innerHTML='<i class="butterWing46 left"></i><i class="butterWing46 right"></i><i class="butterBody46"></i>';
  butterflies.append(b);
 });
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;let timer,finished=false,closed=false,overture=null,running=false,releaseTimer;
 const startGate=document.createElement('button');startGate.type='button';startGate.className='introStart48';startGate.textContent='Start intro ✨';startGate.setAttribute('aria-label','Start intro');startGate.hidden=true;root.append(startGate);
 function reveal(){if(finished)return;finished=true;clearTimeout(timer);startGate.hidden=true;root.classList.add('introReady');play.hidden=false;skip.hidden=true;play.focus({preventScroll:true});if(running)releaseTimer=setTimeout(()=>overture?.stop(.24),reduced?10500:500)}
 function run(){if(running||finished||closed)return;running=true;startGate.hidden=true;root.classList.remove('heroRunning');void root.offsetWidth;root.classList.add('heroRunning');timer=setTimeout(reveal,reduced?0:10000)}
 function startAudio(){
  if(finished||closed||running)return;
  try{
   if(!overture){overture=introOverture();if(!overture){run();return}
    overture.context.addEventListener('statechange',()=>{if(overture.context.state==='running')run()});
   }
   if(overture.context.state==='running'){run();return}
   startGate.hidden=false;overture.resume().then(()=>{if(overture.context.state==='running')run()});
  }catch(e){console.warn('Intro audio unavailable',e);run()}
 }
 function unlock(e){if(finished||closed||running||e.target===skip||e.target?.closest?.('[data-finale-score]'))return;startAudio()}
 startGate.onclick=startAudio;
 root.addEventListener('pointerdown',unlock);root.addEventListener('keydown',e=>{if(e.key!=='Escape'&&e.key!=='Tab')unlock(e)});
 function closeIntro(){
  if(closed)return false;
  closed=true;finished=true;clearTimeout(timer);clearTimeout(releaseTimer);overture?.stop(.55);root.remove();main.inert=false;return true;
 }
 skip.onclick=()=>{overture?.stop(.55);reveal()};
 play.onclick=()=>{if(closeIntro())return onPlay()};
 for(const button of root.querySelectorAll('[data-finale-score]')){
  button.onclick=()=>{const count=Number(button.dataset.finaleScore);if(typeof onTest==='function'&&Number.isInteger(count)&&count>=0&&count<=5&&closeIntro())return onTest(count)};
 }
 root.addEventListener('keydown',e=>{if(e.key==='Tab'){
   const buttons=[...root.querySelectorAll('button:not([hidden]):not([disabled])')];
   if(!buttons.length)return;
   const current=buttons.indexOf(document.activeElement);
   const next=current<0?(e.shiftKey?buttons.length-1:0):(current+(e.shiftKey?-1:1)+buttons.length)%buttons.length;
   e.preventDefault();buttons[next].focus();
  }
  if(e.key==='Escape'&&!document.fullscreenElement)skip.click()});
 startAudio();if(!running)startGate.focus({preventScroll:true});else skip.focus({preventScroll:true});
};
