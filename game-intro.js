"use strict";

// Original short tropical overture. The existing Steelpan Island track is untouched.
function introOverture(){
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
 const c=new AC(),master=c.createGain();master.gain.value=.32;master.connect(c.destination);
 const start=c.currentTime+.08,beat=.44;
 const hz=n=>440*2**((n-69)/12);
 function pan(n,t,v=.11,d=.6){
  const f=hz(n);for(const [ratio,amp,decay] of [[1,1,1],[2,.32,.55],[3.01,.12,.28],[4.06,.05,.16]]){
   const o=c.createOscillator(),g=c.createGain();o.frequency.value=f*ratio;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v*amp,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d*decay);o.connect(g);g.connect(master);o.start(t);o.stop(t+d*decay+.02)
  }
 }
 const chords=[[60,64,67,72],[57,60,64,69],[65,69,72,77],[67,71,74,79],[60,64,67,76]];
 const melody=[72,76,79,81,79,76,74,72,69,72,76,79,81,84,81,79,77,81,84,86,84,83,79,84,88,91];
 melody.forEach((n,i)=>pan(n,start+i*.32,.09+i*.001,.55));
 for(let i=0;i<20;i++){const chord=chords[Math.floor(i/4)];const t=start+i*beat;pan(chord[0]-12,t,.10,.45);chord.slice(1).forEach((n,j)=>pan(n,t+.16+j*.025,.033,.55))}
 [60,64,67,72,76,79,84].forEach((n,i)=>pan(n,start+8.85+i*.045,.085,1.05));
 c.resume().catch(()=>{});
 return {stop(){if(c.state==='closed')return;const t=c.currentTime;master.gain.cancelScheduledValues(t);master.gain.setTargetAtTime(.0001,t,.045);setTimeout(()=>c.close().catch(()=>{}),220)}};
}

window.MeaIntro=function(onPlay){
 const main=document.querySelector('main'),board=document.getElementById('board'),source=document.getElementById('meaSprite');
 const root=document.createElement('section');root.className='meaIntro';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Velkommen til MeaNopoli');
 root.innerHTML='<div class="introSky" aria-hidden="true"><div class="introRainbow"></div></div><div class="introSweets" aria-hidden="true"></div><div class="introStage"><h1>MeaNopoli</h1><p>En magisk verden venter!</p><div class="introBoard"><div class="introMea"></div></div><button class="introPlay" type="button" hidden>SPIL <span aria-hidden="true">★</span></button></div><button type="button" class="introSkip">Spring intro over</button>';
 document.body.append(root);main.inert=true;
 const art=root.querySelector('.introBoard');art.style.backgroundImage=getComputedStyle(board).backgroundImage;
 const mea=source.cloneNode(false);mea.removeAttribute('id');mea.alt='';root.querySelector('.introMea').append(mea);
 const sweets=root.querySelector('.introSweets'),icons=['🍭','🍬','⭐','🌸','🌼','✨','💗','🧁','🌺','🍩'];
 for(let i=0;i<46;i++){const s=document.createElement('span');s.textContent=icons[i%icons.length];s.style.setProperty('--x',((i*37)%100)+'%');s.style.setProperty('--y',((i*23)%96)+'%');s.style.setProperty('--delay',((i%13)*.21)+'s');s.style.setProperty('--size',(1.3+(i%5)*.54)+'rem');sweets.append(s)}
 const play=root.querySelector('.introPlay'),skip=root.querySelector('.introSkip');
 let timer,finished=false,overture=null;const sound=document.createElement('button');sound.type='button';sound.className='introSound';sound.textContent='♫ Intro med lyd';root.append(sound);
 function startMusic(){if(finished||overture)return;try{overture=introOverture();sound.hidden=true}catch(e){console.warn('Intro audio unavailable',e)}}
 sound.onclick=()=>{startMusic();};
 function reveal(){if(finished)return;finished=true;clearTimeout(timer);sound.hidden=true;root.classList.add('introReady');play.hidden=false;skip.hidden=true;play.focus({preventScroll:true})}
 skip.onclick=()=>{overture?.stop();reveal()};play.onclick=()=>{overture?.stop();root.remove();main.inert=false;onPlay()};
 root.addEventListener('keydown',e=>{if(e.key==='Tab'){e.preventDefault();(finished?play:document.activeElement===skip&&!sound.hidden?sound:skip).focus()}if(e.key==='Escape')reveal()});
 skip.focus({preventScroll:true});timer=setTimeout(reveal,matchMedia('(prefers-reduced-motion: reduce)').matches?0:10000);
};
