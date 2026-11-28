"use strict";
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
 let timer,finished=false;
 function reveal(){if(finished)return;finished=true;clearTimeout(timer);root.classList.add('introReady');play.hidden=false;skip.hidden=true;play.focus({preventScroll:true})}
 skip.onclick=reveal;play.onclick=()=>{root.remove();main.inert=false;onPlay()};
 root.addEventListener('keydown',e=>{if(e.key==='Tab'){e.preventDefault();(finished?play:skip).focus()}if(e.key==='Escape')reveal()});
 skip.focus({preventScroll:true});timer=setTimeout(reveal,matchMedia('(prefers-reduced-motion: reduce)').matches?0:10000);
};
