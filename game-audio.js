"use strict";
// Audio engine: original organic synthesis and original recordings, separate buses.
const GameAudio=(()=>{
let muted=false,musicMuted=false,gameStarted=false,ctx=null,sfxBus=null,voiceNow=null,voiceToken=0,duckTimer=null,voiceTimer=null,lastEnd=-Infinity,pending=null,localMusicUrl=null;
const music=$('custom'),lastVoice={},pool={},decoded=new Map(),musicTracks={steelpan:'./music/steelpan-island.mp3',classic:'./music/original.mp3'},embeddedMusic=music.getAttribute('src');
let finaleQuiet=false;
let selectedTrack='steelpan',musicSelect=null,musicSwitch=0,musicError=null;
function setupMusic(){
 const tools=$('load').parentElement,wrap=document.createElement('label');wrap.className='musicChoice18';wrap.textContent='Baggrundsmusik';
 musicSelect=document.createElement('select');musicSelect.id='musicTrack18';musicSelect.setAttribute('aria-label','Vælg baggrundsmusik');
 for(const [value,label] of [['steelpan','Steelpan Island'],['classic','Original musik']]){const option=document.createElement('option');option.value=value;option.textContent=label;musicSelect.append(option)}
 musicSelect.value='steelpan';musicSelect.onchange=()=>selectMusic(musicSelect.value);wrap.append(musicSelect);tools.insertBefore(wrap,$('load'));
 $('load').textContent='Egen musik…';
 music.loop=true;selectMusic('steelpan');
}
function selectMusic(track,customUrl=null){
 if(!musicTracks[track]&&!(track==='custom'&&customUrl))return;
 const token=++musicSwitch;music.pause();clearInterval(duckTimer);if(musicError)music.removeEventListener('error',musicError);selectedTrack=track;
 if(musicSelect){musicSelect.value=track}
 musicError=()=>{if(token!==musicSwitch)return;music.removeEventListener('error',musicError);if(track==='steelpan'){if(embeddedMusic){music.src=embeddedMusic;music.load();if(gameStarted&&!musicMuted)music.play().catch(()=>{})}else{console.warn('Steelpan Island kunne ikke indlæses')}}else{selectMusic('steelpan')}};
 music.addEventListener('error',musicError);music.src=track==='custom'?customUrl:musicTracks[track];music.loop=true;music.volume=finaleQuiet?0:voiceNow?.12:.34;music.load();
 if(gameStarted&&!musicMuted)music.play().catch(()=>{});
}
for(const [group,urls] of Object.entries(voiceBank))pool[group]=urls.slice();
const voicePlayer=new Audio();voicePlayer.preload='auto';
let voiceWatchdog=null;
function decodeVoice(url){
 if(!decoded.has(url)){
  const promise=Promise.resolve().then(()=>{
   const binary=atob(url.slice(url.indexOf(',')+1)),bytes=new Uint8Array(binary.length);
   for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
   return ctx.decodeAudioData(bytes.buffer);
  }).catch(error=>{decoded.delete(url);throw error});
  decoded.set(url,promise);
 }
 return decoded.get(url);
}
function tone(f,d=.15,v=.09,when=0,kind='sine'){if(muted||!ctx||!sfxBus)return;let t=ctx.currentTime+when,o=ctx.createOscillator(),g=ctx.createGain();o.type=kind;o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(sfxBus);o.start(t);o.stop(t+d+.03)}function pan(n,d=.48,v=.035){let f=440*2**((n-69)/12);[1,2.01,3.02,4.18].forEach((h,i)=>tone(f*h,d/(1+i*.65),v/(1+i*2)))}let noiseBuffer;function noise(d=.12,v=.04,f=1000,when=0,type='bandpass',endF=f){if(muted||!ctx)return;if(!noiseBuffer){noiseBuffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);let a=noiseBuffer.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}let t=ctx.currentTime+when,b=ctx.createBufferSource(),g=ctx.createGain(),filter=ctx.createBiquadFilter();b.buffer=noiseBuffer;filter.type=type;filter.Q.value=.8;filter.frequency.setValueAtTime(f,t);filter.frequency.exponentialRampToValueAtTime(Math.max(40,endF),t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+d);b.connect(filter).connect(g).connect(sfxBus);b.start(t,Math.random()*.5);b.stop(t+d+.015)}
function slide(from,to,d=.17,v=.05,when=0){if(muted||!ctx)return;let t=ctx.currentTime+when,o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(sfxBus);o.start(t);o.stop(t+d+.02)}
function bell(f,d=.45,v=.055,when=0){[1,2.01,3.98].forEach((h,i)=>tone(f*h,d/(1+i*.7),v/(1+i*3),when))}
function hopPitch(j){return [360,405,455,405,510,455][j%6]}
function hopSound(j){let f=hopPitch(j);noise(.15,.032,1200,0,'bandpass',2700);slide(f*.77,f*1.35,.19,.068)}
function footstep(j){const f=[192,215,204,228,200,219][j%6];noise(.065,.025,660+(j%3)*160,0,'lowpass',230);slide(f*1.2,f,.075,.019);bell(520+(j%4)*40,.12,.012,.012)}
function hopImpact(j){let f=hopPitch(j);noise(.09,.047,560,0,'lowpass',260);bell(f*.8,.15,.038,.025)}
function nugLand(index=0){const f=155+(index%7)*19;noise(.13,.13,850,0,'lowpass',210);slide(f*1.85,f,.14,.12);noise(.09,.048,2400,.015,'bandpass',780);tone(f*2,.13,.04,.035)}
function nugPoof(){noise(.32,.035,1600,0,'bandpass',420);slide(310+Math.random()*130,155,.13,.022);bell(700+Math.random()*300,.22,.018,.055)}
function questionSound(){noise(.24,.06,850,0,'bandpass',4000);[523.25,659.25,783.99,1046.5,1318.5].forEach((f,i)=>bell(f,.55,.055,i*.075));[784,988,1175].forEach((f,i)=>bell(f,.32,.026,.42+i*.12))}
// Dedicated original candy-quiz motif; separate from nugget and landing sounds.
function questionTheme(){if(muted||!ctx)return;
 const melody=[[76,0,.19],[79,.13,.2],[81,.26,.2],[84,.40,.28],[79,.60,.19],[84,.74,.42]];
 melody.forEach(([n,t,d])=>{const f=440*2**((n-69)/12);tone(f,d,.037,t);tone(f*2.01,d*.62,.014,t);tone(f*3.02,d*.4,.005,t)});
 [[60,.0],[65,.26],[67,.48],[60,.74]].forEach(([n,t])=>bell(440*2**((n-69)/12),.36,.019,t));
 bell(1318.51,.47,.022,.78);bell(1567.98,.35,.012,.87);
}
function finaleMusic(quiet){finaleQuiet=quiet;rampMusic(quiet?0:.34,quiet?2200:650)}
function drumHit(at=0,power=.6,bass=false){
 noise(.115,.095*power,1850,at,'bandpass',900);
 noise(.07,.055*power,5200,at,'highpass',2500);
 slide(bass?135:225,bass?52:115,.13,.095*power,at);
}
// CC0 recorded acoustic snare, same-origin asset prepared during the Pages build.
let recordedSnare=null,snareLoad=null,recordedRolls=[],recordedBuzz=[],rollVariant=0;
const drumSource48='https://raw.githubusercontent.com/sfzinstruments/virtuosity_drums/9f04cf9a734527edfbb0a4eee1f674e45bbf71bc/Samples/mid/snare/';
async function decodeDrum48(urls){
 for(const url of urls){try{const r=await fetch(url,{cache:'force-cache'});if(!r.ok)throw Error('Missing drum asset');return await ctx.decodeAudioData(await r.arrayBuffer())}catch(e){}}
 return null;
}
function loadRecordedSnare(){
 if(!ctx)return Promise.resolve();
 if(!snareLoad){
  const hit=decodeDrum48(['./music/finale-snare.wav','./music/finale-snare.flac?v=4.7']).then(b=>{recordedSnare=b});
  const buzz=Promise.all([4,9].map(n=>decodeDrum48(['./music/finale-buzz-'+n+'.wav','./music/finale-buzz-'+n+'.flac?v=4.8']))).then(b=>{recordedBuzz=b.filter(Boolean)});
  const roll=Promise.all([2,5].map(n=>decodeDrum48(['./music/finale-roll-'+n+'.wav?v=4.8',drumSource48+'mid_snare_roll_vl'+n+'.wav']))).then(b=>{recordedRolls=b.filter(Boolean)});
  snareLoad=Promise.all([hit,buzz,roll]).then(()=>{if(!recordedRolls.length)console.warn('Full acoustic roll unavailable; using recorded buzz strokes')});
 }
 return snareLoad;
}
function recordedRoll48(duration,from,to,short){
 if(muted||!ctx||!sfxBus)return true;
 const b=recordedRolls.length?recordedRolls[rollVariant++%recordedRolls.length]:null;
 if(!b)return false;
 const t=ctx.currentTime+.008,d=short?.15:duration-.065,source=ctx.createBufferSource(),g=ctx.createGain();
 source.buffer=b;source.playbackRate.value=1;
 if(b.duration<d+.03){source.loop=true;source.loopStart=Math.min(.12,b.duration*.15);source.loopEnd=Math.max(source.loopStart+.02,b.duration-.05)}
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(Math.max(.06,from*.65),t+.025);
 g.gain.linearRampToValueAtTime(Math.max(.08,to*.85),t+d*.91);g.gain.linearRampToValueAtTime(.0001,t+d);
 source.connect(g).connect(sfxBus);source.start(t);source.stop(t+d+.015);return true;
}
function acousticSnare(at,power,hand=0){
 if(muted||!ctx||!sfxBus)return;
 const sample=recordedBuzz.length?recordedBuzz[hand%recordedBuzz.length]:recordedSnare;
 if(!sample){drumHit(at,power,false);return}
 const t=ctx.currentTime+at,source=ctx.createBufferSource(),g=ctx.createGain();
 source.buffer=sample;source.playbackRate.value=(hand%2===0?1:.985)+(Math.random()-.5)*.02;
 g.gain.setValueAtTime(power*.34,t);g.gain.setTargetAtTime(.0001,t+.12,.07);
 source.connect(g).connect(sfxBus);source.start(t);source.stop(t+.38);
}
function snareRoll(duration,from=.2,to=.8,short=false){
 if(recordedRoll48(duration,from,to,short))return;
 if(short){acousticSnare(0,.65,0);return}
 let at=0,i=0;
 while(at<duration-.20){
  const p=at/duration,accent=i%4===0?1:.79,hand=i%2===0?1:.85;
  acousticSnare(at,(from+(to-from)*p)*accent*hand,i);
  at+=(.078-.045*p)*(1+(Math.random()-.5)*.13);i++;
 }
 acousticSnare(duration-.11,to,0);
}
function scoreBuild(short=false){snareRoll(3.6,.22,.83,short)}
function scorePrelude(short=false){snareRoll(3.8,.14,.68,short)}
function scoreAnticipation(i,short=false){snareRoll(1.25,.19,.62+i*.035,short)}
function scoreMiss(i){
 const melodies=[[440,349,294],[392,311,262],[349,294,233],[440,392,277],[330,262,196]];
 drumHit(0,.3,true);
 melodies[i%5].forEach((f,j)=>{tone(f,.38,.048,.08+j*.20,'triangle');slide(f,f*.91,.28,.025,.08+j*.20)});
}
function scoreLastDrum(short=false){snareRoll(2.65,.23,.95,short)}
function scoreTick(points){
 drumHit(0,.67,true);const f=440*2**(points/6);
 [1,1.25,1.5,2].forEach((m,i)=>bell(f*m,.42,.067-i*.011,.04+i*.10));
}
function scoreResult(ok,points=ok?3:0){
 if(ok){
  drumHit(0,.9,true);noise(.48,.065,4600,0,'highpass',1500);
  const notes=({3:[523,659,784,1047],4:[523,659,784,988,1047,1319],5:[523,659,784,1047,1319,1568,2093]})[points]||[523,659,784,1047];
  notes.forEach((f,i)=>{bell(f,.68,.075,i*.14);tone(f*.5,.45,.025,i*.14,'triangle')});
  [262,330,392,523].forEach((f,i)=>bell(f,.95,.035,.65+i*.12));
 }else{
  const notes=({0:[392,311,247,196],1:[440,349,294,247],2:[494,392,330,294]})[points]||[392,311,247,196];
  notes.forEach((f,i)=>{tone(f,.66,.054,.12+i*.28,'triangle');slide(f,f*.87,.43,.035,.12+i*.28)});
  bell(notes.at(-1),.85,.022,1.28);
 }
}
function candyFirework(){noise(.22,.046,2500,0,'bandpass',420);[784,1047,1319,1568].forEach((f,i)=>bell(f,.42,.031,i*.065));slide(310,130,.13,.025);bell(2093,.28,.013,.21)}

// Short finale cues, deliberately quieter than the voice and the acoustic roll.
function outroCue(kind,index=0){
 if(muted||!ctx)return;
 const root=[523,587,659,698,784][index%5];
 switch(kind){
  case 'home':slide(260,390,.26,.025);[523,659,784].forEach((f,j)=>bell(f,.5,.025,j*.105));break;
  case 'stage':noise(.36,.025,750,0,'bandpass',2500);[392,523,659,784].forEach((f,j)=>bell(f,.55,.019,j*.10));break;
  case 'markers':for(let j=0;j<5;j++)bell(660+j*70,.18,.016,j*.085);break;
  case 'reveal':noise(.11,.022,2100,0,'bandpass',750);bell(root*2,.24,.018,.02);break;
  case 'right':bell(root*2,.42,.022,.03);bell(root*2.5,.38,.015,.15);break;
  case 'wrong':slide(410,240,.29,.020);bell(330,.43,.015,.06);break;
  case 'pause':noise(.24,.018,850,0,'bandpass',240);break;
  case 'endWin':[784,1047,1319].forEach((f,j)=>bell(f,.48,.017,j*.12));break;
  case 'endLoss':[523,392].forEach((f,j)=>bell(f,.55,.013,j*.20));break;
 }
}
function diceRattle(){noise(.065,.05,850,0,'bandpass',400);tone(190+Math.random()*210,.065,.025)}
function chime(){[72,76,79,84].forEach((n,i)=>tone(440*2**((n-69)/12),.38,.07,i*.09))}
function rampMusic(value,ms=240){
 value=finaleQuiet?0:value;
 clearInterval(duckTimer);const start=music.volume,at=performance.now();
 duckTimer=setInterval(()=>{const f=Math.min(1,(performance.now()-at)/ms);music.volume=start+(value-start)*(f*f*(3-2*f));if(f===1)clearInterval(duckTimer)},25);
}
function init(){
 if(!gameStarted)gameStarted=true;music.loop=true;
 if(!ctx){try{const C=window.AudioContext||window.webkitAudioContext;if(C){ctx=new C();const compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-18;compressor.knee.value=20;compressor.ratio.value=4;compressor.attack.value=.008;compressor.release.value=.16;sfxBus=ctx.createGain();sfxBus.gain.value=muted?0:.72;sfxBus.connect(compressor).connect(ctx.destination)}}catch(e){ctx=null;sfxBus=null}}
 if(ctx){ctx.resume().catch(()=>{});loadRecordedSnare();for(const urls of Object.values(pool))for(const url of urls)decodeVoice(url).catch(()=>{})}
 if(!musicMuted){music.volume=finaleQuiet?0:voiceNow?.12:.34;music.play().catch(()=>{})}
}
function stopVoice(){
 pending=null;clearTimeout(voiceTimer);clearTimeout(voiceWatchdog);voiceToken++;
 if(voiceNow){voiceNow.stop();voiceNow=null}
 lastEnd=-Infinity;rampMusic(.34);
}
function voice(group,selection=null){
 if(muted||!gameStarted||document.hidden)return;
 const now=performance.now();
 if(voiceNow||now-lastEnd<320){pending={group,selection,expires:now+2300};if(!voiceNow){clearTimeout(voiceTimer);voiceTimer=setTimeout(flush,Math.max(0,320-(now-lastEnd)))}return}
 const clips=group==='wrong'?[$('wrong').getAttribute('src')]:pool[group];
 if(!clips?.length||!clips[0])return;
 let n=selection?.index??Math.floor(Math.random()*clips.length);if(!selection&&clips.length>1&&n===lastVoice[group])n=(n+1)%clips.length;lastVoice[group]=n;
 const rate=selection?.rate??1;
 const url=clips[n];pending=null;clearTimeout(voiceTimer);
 const token=++voiceToken,job={stop:()=>{}};voiceNow=job;rampMusic(.12,180);
 const active=()=>token===voiceToken&&voiceNow===job&&!muted;
 const finish=()=>{if(!active())return;clearTimeout(voiceWatchdog);job.stop();voiceNow=null;lastEnd=performance.now();rampMusic(.34,320);clearTimeout(voiceTimer);voiceTimer=setTimeout(flush,320)};
 function fallback(error){
  if(!active())return;
  console.warn('Mea voice: media fallback',error);
  voicePlayer.onended=finish;voicePlayer.onerror=finish;
  job.stop=()=>{voicePlayer.onended=null;voicePlayer.onerror=null;voicePlayer.pause()};
  voicePlayer.src=url;voicePlayer.playbackRate=rate;voicePlayer.volume=group==='wrong'?.72:.95;
  voicePlayer.play().catch(error=>{console.warn('Mea voice playback blocked',error);finish()});
 }
 voiceWatchdog=setTimeout(finish,10000);
 if(!ctx||!sfxBus){fallback('No Web Audio');return}
 ctx.resume().then(()=>decodeVoice(url)).then(buffer=>{
  if(!active())return;
  if(ctx.state!=='running')throw Error('Audio context not running');
  const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;source.playbackRate.value=rate;gain.gain.value=group==='wrong'?.95:1.25;source.connect(gain).connect(sfxBus);
  job.stop=()=>{source.onended=null;try{source.stop()}catch{}source.disconnect();gain.disconnect()};
  source.onended=finish;source.start();
 }).catch(fallback);
}
// Alternate enthusiastic laughter and surprise recordings, exhausting the six clips before repeating.
// No neutral "okay" for correct answers. The single disappointed recording is gently varied.
let positiveReaction=0,negativeReaction=0;
function nextReaction(ok){
 if(!ok){const rates=[.96,1.04,.93,1.07,1];return {group:'wrong',index:0,rate:rates[negativeReaction++%rates.length]}}
 const groups=['laughter','anime gasp'].filter(g=>pool[g]?.length);
 const clips=[];
 const count=Math.max(0,...groups.map(g=>pool[g].length));
 for(let i=0;i<count;i++)for(const group of groups)if(pool[group][i])clips.push({group,index:i,rate:1});
 return clips.length?clips[positiveReaction++%clips.length]:{group:'laughter',index:0,rate:1};
}
function answerVoice(ok){const reaction=nextReaction(ok);stopVoice();voice(reaction.group,reaction)}
function scoreVoice(ok,index){answerVoice(ok)}
// Keep Cici Fyre's original recordings; no replacement or synthesized speech.
function finaleVoice(ok,points){
 const reaction=ok?{group:'laughter',index:points-3,rate:1}:{group:'wrong',index:0,rate:[.92,.96,1][points]};
 stopVoice();voice(reaction.group,reaction);
}
let greetingReaction=0;
function greetVoice(){
 const clips=['hey','laughter','hello','anime gasp'].flatMap(group=>(pool[group]||[]).map((_,index)=>({group,index,rate:1})));
 if(!clips.length)return;
 // Interleave the four categories before moving to the next recording.
 const groups=['hey','laughter','hello','anime gasp'],ordered=[];
 for(let i=0;i<Math.max(...groups.map(g=>pool[g]?.length||0));i++)for(const group of groups){const clip=clips.find(c=>c.group===group&&c.index===i);if(clip)ordered.push(clip)}
 const c=ordered[greetingReaction++%ordered.length];stopVoice();voice(c.group,c);
}
function flush(){const p=pending;pending=null;if(p&&p.expires>=performance.now())voice(p.group,p.selection)}
function toggleMusic(){musicMuted=!musicMuted;$('musicMute').textContent=musicMuted?'♫ Musik fra':'♫ Musik til';$('musicMute').setAttribute('aria-pressed',String(musicMuted));if(musicMuted)music.pause();else if(gameStarted)init()}
function toggleSfx(){muted=!muted;$('mute').textContent=muted?'🔇 Lyde fra':'🔊 Lyde til';$('mute').setAttribute('aria-pressed',String(muted));if(sfxBus&&ctx)sfxBus.gain.setTargetAtTime(muted?0:.72,ctx.currentTime,.025);if(muted)stopVoice();else if(gameStarted){init();voice('hello')}}
function replaceMusic(file){if(!file)return;music.pause();if(localMusicUrl)URL.revokeObjectURL(localMusicUrl);localMusicUrl=URL.createObjectURL(file);if(musicSelect&&!Array.from(musicSelect.options).some(o=>o.value==='custom')){const opt=document.createElement('option');opt.value='custom';opt.textContent='Egen musik';musicSelect.append(opt)}selectMusic('custom',localMusicUrl);if(musicSelect){musicSelect.onchange=()=>{if(musicSelect.value==='custom'&&localMusicUrl)selectMusic('custom',localMusicUrl);else if(musicSelect.value==='custom')$('file').click();else selectMusic(musicSelect.value)}}}
function click(){bell(640,.16,.025);bell(900,.14,.016,.035)}
function pass(){bell(880,.2,.018)}
function diceResult(){noise(.10,.10,900,0,'lowpass',250);slide(260,105,.14,.09);[523,659,784,1047,1319].forEach((f,i)=>bell(f,.55,.095,.045+i*.065));[523,784,1047].forEach(f=>bell(f,.65,.04,.38))}
function land(){[440,660,880,1175].forEach((f,i)=>bell(f,.4,.035,i*.095))}
function nugFall(){noise(.19,.018,2100,0,'bandpass',550);slide(760,360,.2,.018)}
function answer(ok){if(ok){chime();bell(1319,.45,.035,.3)}else{bell(587,.28,.035);bell(784,.3,.025,.12)}}
function close(){bell(784,.24,.025);bell(523,.27,.018,.08)}
function fanfare(){[523,659,784,1047,988,1047,1319].forEach((f,i)=>bell(f,.65,.046,i*.15));[262,330,392,523].forEach((f,i)=>bell(f,.7,.028,.25+i*.3))}
setupMusic();
// Recover a suspended audio context after browser focus changes or interruptions.
function unlockAudio(){if(gameStarted&&ctx&&ctx.state!=='running')ctx.resume().catch(()=>{})}
document.addEventListener('pointerdown',unlockAudio,{passive:true});
document.addEventListener('keydown',unlockAudio);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)unlockAudio()});
return {init,voice,stopVoice,toggleMusic,toggleSfx,replaceMusic,click,pass,diceRattle,diceResult,hopSound,hopImpact,footstep,land,nugFall,nugLand,nugPoof,questionSound,questionTheme,answer,close,fanfare,bell,scoreBuild,scoreTick,scorePrelude,scoreAnticipation,scoreMiss,scoreLastDrum,answerVoice,scoreVoice,greetVoice,finaleVoice,finaleMusic,scoreResult,candyFirework,outroCue};
})();
