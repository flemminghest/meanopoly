"use strict";
// Single-player state machine. Config controls exactly five question stops.
(()=>{
 const E=GameEffects,A=GameAudio,rollButton=$('roll'),modal=$('modal'),answers=$('answers');
 const route=stops.filter(s=>typeof s.q==='string');
 let lastMeaClick=-Infinity;
 const pawn=$('pawn');
 let turn=0,pos=0,score=0,answerHistory=[],phase='ready',idleTimer=null,idleFirst=true,started=false,idleSpeaking=false;
 const valid=route.length===5&&xy.length>0&&route.every(s=>Number.isInteger(s.roll)&&s.roll>=1&&s.roll<=6&&Array.isArray(s.a)&&s.a.length===3&&Number.isInteger(s.correct)&&s.correct>=0&&s.correct<3)&&xy.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite));
 const waiting=()=>phase==='ready'||phase==='question';
 function clickMea(){
  if(phase!=='ready'&&phase!=='finished')return false;
  const now=Date.now();if(now-lastMeaClick<1900)return false;
  lastMeaClick=now;A.init();A.greetVoice();
  if(phase==='ready'){stopIdle();E.gesture(false);E.bubble(pos,'♥');scheduleIdle()}
  else E.scoreMood(score>=3?'win':'loss');
  return true;
 }
 function enableMea(on){pawn.classList.toggle?.('meaClickable45',on);if(on)pawn.classList.add('meaClickable45');else pawn.classList.remove('meaClickable45');pawn.setAttribute('aria-disabled',String(!on));pawn.setAttribute('tabindex',on?'0':'-1')}
 pawn.setAttribute('role','button');pawn.setAttribute('aria-label','Klik på Mea og hør hende reagere');
 pawn.onclick=clickMea;
 pawn.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();clickMea()}};
 enableMea(false);
 function progress(){ $('progress').innerHTML=Array.from({length:route.length},(_,i)=>'<span class="'+(i<turn?'done':'')+'"></span>').join('');$('progress').setAttribute('aria-label',turn+' af '+route.length+' besvarede spørgsmål')}
 function stopIdle(){clearTimeout(idleTimer);E.stopGesture();if(idleSpeaking){A.stopVoice();idleSpeaking=false}}
 function scheduleIdle(delay=10000,first=true){clearTimeout(idleTimer);if(!waiting()||document.hidden)return;idleFirst=first;idleTimer=setTimeout(()=>{if(!waiting()||document.hidden)return;const wave=idleFirst||Math.random()<.55;E.gesture(wave);E.bubble(pos,wave?'Hej! ✨':'Hehe! ♥');if(started){idleSpeaking=true;A.voice(wave?'hey':'laughter')}scheduleIdle(19000+Math.random()*8000,false)},delay)}
 function activity(){if(waiting()){stopIdle();scheduleIdle()}}
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stopIdle()}else if(waiting())scheduleIdle()});
 document.addEventListener('pointerdown',activity,{passive:true});document.addEventListener('keydown',activity);
 function fail(error){console.error('MeaNopoli:',error);stopIdle();E.uncheer();E.endScoreStage();A.finaleMusic(false);phase='error';enableMea(false);rollButton.disabled=true;$('status').textContent='Der opstod en fejl. Genindlæs spillet for at prøve igen.'}
 async function roll(){
  if(phase!=='ready'||!valid||turn>=route.length)return;
  phase='rolling';enableMea(false);stopIdle();rollButton.disabled=true;rollButton.textContent='Terningen ruller…';$('status').textContent='Held og lykke!';
  A.init();A.click();if(!started){started=true;A.voice('hello')}
  try{
   const stop=route[turn];await E.roll(stop.roll);$('status').textContent=stop.roll+' øjne!';E.cheer();A.voice('anime gasp');await E.wait(1750);E.uncheer();
   phase='moving';$('status').textContent='Så går Mea afsted!';A.voice('okay');$('glow').classList.remove('landing');
   for(let j=0;j<stop.roll;j++){const next=(pos+1)%xy.length;await E.hop(pos,next,j);pos=next}
   phase='landing';$('status').textContent='Mea landede på '+stop.name+'!';await E.landing(pos,stop);openQuestion(stop);
  }catch(e){fail(e)}
 }
 function openQuestion(stop){
  phase='question';modal.classList.remove('closing','victory');$('counter').textContent='';$('counter').hidden=true;$('heading').textContent='Spørg Mea';$('theme').textContent=(stop.icon||'✦')+' '+stop.name;$('question').textContent=stop.q;E.questionArt(stop);$('feedback').textContent='';$('feedback').classList.remove('answerCorrect29','answerWrong29');answers.replaceChildren();
  stop.a.forEach((answer,i)=>{const b=document.createElement('button');b.type='button';b.textContent=answer;b.onclick=()=>choose(stop,i,b);answers.append(b)});
  E.clearModalFx();E.startQuestionStage();modal.hidden=false;A.questionTheme();E.modalBurst('open');setTimeout(()=>{if(phase==='question')A.voice('hey')},900);
  setTimeout(()=>{if(phase==='question')answers.firstElementChild?.focus({preventScroll:true})},650);scheduleIdle()
 }
 async function choose(stop,index,button){
  if(phase!=='question')return;phase='answering';stopIdle();
  try{
   const correct=index===stop.correct;answerHistory.push(correct);if(correct)score++;[...answers.children].forEach(b=>b.disabled=true);button.classList.add('chosen',correct?'correct':'incorrect');A.click();A.answer(correct);A.answerVoice(correct);E.questionReaction(correct);const feedback=$('feedback');feedback.classList.add(correct?'answerCorrect29':'answerWrong29');feedback.textContent=correct?'★ Rigtigt! ★':'Ikke helt rigtigt. Det rigtige svar er: '+stop.a[stop.correct];if(correct)E.modalBurst('answer',button);
   if(correct){await E.correctCelebration(pos,button)}else await E.wait(2700);E.uncheer();modal.classList.add('closing');A.close();await E.wait(350);modal.hidden=true;E.endQuestionStage();E.clearModalFx();modal.classList.remove('closing');turn++;progress();$('glow').classList.remove('on','landing');
   if(turn===route.length){await finale();return}
   phase='ready';enableMea(true);$('status').textContent='Klar til næste stop?';rollButton.textContent='Rul med Tha ternings';rollButton.disabled=false;rollButton.focus({preventScroll:true});scheduleIdle();
  }catch(e){fail(e)}
 }
 async function finale(){
  phase='returning';stopIdle();A.stopVoice();A.finaleMusic(true);
  $('status').textContent='Mea går tilbage til START…';
  rollButton.textContent='På vej til START…';
  for(let step=0;pos!==0;step++){
   const next=(pos+1)%xy.length;
   await E.hop(pos,next,step);
   pos=next;
  }
  phase='revealing';
  const reduced=typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  A.stopVoice();A.outroCue('home');
  $('status').textContent='Mea er tilbage på START… Hvad mon resultatet bliver?';
  rollButton.textContent='Vent på resultatet…';
  E.finaleFocus(pos,true);await E.wait(2350);A.scorePrelude(reduced);await E.wait(4200);E.finaleFocus(pos,false);
  $('counter').textContent='';$('counter').hidden=true;
  $('heading').textContent='MeaNopoli';
  $('theme').textContent='✦';
  E.questionArt(null);
  const result=$('question'),feedback=$('feedback');
  result.textContent='Hvad mon scoren bliver?';
  feedback.classList.remove('answerCorrect29','answerWrong29');
  feedback.textContent='';
  answers.replaceChildren();
  modal.classList.add('victory','scoreSuspense36');
  E.startScoreStage();modal.hidden=false;A.outroCue('stage');
  A.scoreBuild(reduced);
  await E.wait(3900);
  let revealed=0;
  result.textContent='0 / '+route.length+' point';E.scorePulse(0);
  const markers=document.createElement('div');markers.className='finalScoreMarks39';markers.setAttribute('aria-label','Svar afsløres ét ad gangen');
  const dots=answerHistory.map(()=>{const dot=document.createElement('span');dot.textContent='?';dot.className='finalScoreMark39';markers.append(dot);return dot});
  answers.append(markers);A.outroCue('markers');
  await E.wait(1150);
  for(let i=0;i<answerHistory.length;i++){
   const ok=answerHistory[i],dot=dots[i];
   feedback.textContent='Hvad mon det næste svar giver…';
   dot.classList.add('anticipating39');E.scoreMood('wait');A.scoreAnticipation(i,reduced);
   await E.wait(i===answerHistory.length-1?2450:1550);
   dot.classList.remove('anticipating39');dot.classList.add(ok?'right39':'wrong39');dot.textContent=ok?'✓':'×';A.outroCue('reveal',i);A.outroCue(ok?'right':'wrong',i);
   if(ok){revealed++;result.textContent=revealed+' / '+route.length+' point';E.scorePulse(revealed);A.scoreTick(revealed)}
   else{A.scoreMiss(i)}
   E.scoreMood(ok?'right':'wrong');A.scoreVoice(ok,i);
   feedback.textContent=ok?'★ YEAAH! +1 point':'Ikke helt – ingen point denne gang ♥';
   await E.wait(2400);
  }
  feedback.textContent='Og det endelige resultat er…';E.scoreMood('wait');
  A.outroCue('pause');A.scoreLastDrum(reduced);await E.wait(2900);
  result.textContent='Du fik '+score+' af '+route.length+' rigtige!';
  rollButton.textContent='Gennemført!';
  const good=score>=3;
  modal.classList.remove('scoreSuspense36');modal.classList.add(good?'scoreGood36':'scoreLow36');
  $('theme').textContent=score===route.length?'🏆':good?'🎉':'💗';
  feedback.textContent=score===route.length?'Fantastisk! Alle svar var rigtige!':good?'★ YEAH! Godt gået! ★':'Øv! Måske næste gang. ♥';
  E.scoreMood(good?'win':'loss');E.finalScoreReveal();A.scoreResult(good,score);A.finaleVoice(good,score);
  if(good){E.modalBurst('victory');await E.candyFireworks(true)}
  else{await E.candyFireworks(false)}
  A.outroCue(good?'endWin':'endLoss');
  const replay=document.createElement('button');replay.type='button';replay.textContent='Spil igen ✨';replay.onclick=restart;answers.append(replay);modal.classList.add('victory');modal.hidden=false;phase='finished';E.enableScoreClick(clickMea);setTimeout(()=>{if(phase==='finished')replay.focus({preventScroll:true})},600)
 }
 function restart(){if(phase!=='finished')return;stopIdle();A.stopVoice();A.finaleMusic(false);A.click();modal.hidden=true;modal.classList.remove('victory','closing','scoreSuspense36','scoreGood36','scoreLow36');E.endScoreStage();E.clearModalFx();turn=0;pos=0;score=0;answerHistory=[];started=false;E.reset();E.position(0,false);progress();phase='ready';enableMea(true);lastMeaClick=-Infinity;$('status').textContent='Klar til en ny magisk omgang?';rollButton.textContent='Rul med Tha ternings';rollButton.disabled=false;rollButton.focus({preventScroll:true});scheduleIdle()}
 E.init();E.position(0,false);progress();if(!valid){phase='error';rollButton.disabled=true;$('status').textContent='Konfigurationen skal have fem gyldige spørgsmål og terningkast.'}else {phase='intro';rollButton.disabled=true;window.MeaIntro(()=>{phase='ready';enableMea(true);rollButton.disabled=false;A.init();A.voice('hello');started=true;rollButton.focus({preventScroll:true});scheduleIdle()},count=>{if(phase!=='intro')return;phase='ready';return testFinale(count)})}
 const gear=$('settingsToggle'),settings=$('settingsPanel'),settingsClose=$('settingsClose');
 function setSettings(open,restore=false){settings.hidden=!open;for(let i=0;i<=route.length;i++){const testButton=$('testFinale'+i);if(testButton)testButton.disabled=phase!=='ready'||turn!==0;}gear.setAttribute('aria-expanded',String(open));if(open)settingsClose.focus({preventScroll:true});else if(restore)gear.focus({preventScroll:true})}
 gear.onclick=()=>{A.click();setSettings(settings.hidden,!settings.hidden)};settingsClose.onclick=()=>{A.click();setSettings(false,true)};
 async function testFinale(count){
  if(phase!=='ready'||turn!==0||!valid||!Number.isInteger(count)||count<0||count>route.length)return;
  phase='returning';enableMea(false);stopIdle();setSettings(false);rollButton.disabled=true;A.init();A.click();
  answerHistory=route.map((_,i)=>[0,2,4,1,3].slice(0,count).includes(i));
  score=count;turn=route.length;pos=0;E.position(0,false);progress();
  try{await finale()}catch(e){fail(e)}
 }
 for(let i=0;i<=route.length;i++){const testButton=$('testFinale'+i);if(testButton)testButton.onclick=()=>testFinale(i);}
 document.addEventListener('pointerdown',e=>{if(!settings.hidden&&!settings.contains(e.target)&&!gear.contains(e.target))setSettings(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!settings.hidden){e.preventDefault();setSettings(false,true)}});
 rollButton.onclick=()=>{setSettings(false);return roll()};$('mute').onclick=A.toggleSfx;$('musicMute').onclick=A.toggleMusic;
 function syncFullscreen(){
  const active=Boolean(document.fullscreenElement);
  for(const button of [$('full'),$('introFull')].filter(Boolean)){
   button.disabled=!document.fullscreenEnabled;
   button.setAttribute('aria-pressed',String(active));
   button.textContent=active?'⛶ Afslut fuld skærm':'⛶ Fuld skærm';
  }
 }
 async function toggleFullscreen(){
  A.click();
  try{
   if(document.fullscreenElement)await document.exitFullscreen();
   else await document.documentElement.requestFullscreen();
  }catch(error){
   console.warn('Fuld skærm kunne ikke skiftes:',error);
  }
 }
 $('full').onclick=toggleFullscreen;
 const introFull=$('introFull');
 if(introFull)introFull.onclick=toggleFullscreen;
 document.addEventListener('fullscreenchange',syncFullscreen);
 syncFullscreen();
 $('load').onclick=()=>{A.click();$('file').click()};$('file').onchange=()=>A.replaceMusic($('file').files[0]);
 modal.addEventListener('keydown',e=>{if(e.key!=='Tab'||modal.hidden)return;const buttons=[...answers.children].filter(b=>!b.disabled);if(!buttons.length){e.preventDefault();return}const first=buttons[0],last=buttons[buttons.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}});
})();
