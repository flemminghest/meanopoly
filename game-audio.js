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
function scoreBuild(short=false){
 if(short){drumHit(0,.65,true);return}
 let at=0,i=0;while(at<3.6){const p=at/3.6;drumHit(at,.35+p*.55,i++%4===0);at+=.24-.16*p}
}
function scorePrelude(short=false){if(short){drumHit(0,.65,true);return}let at=0,i=0;while(at<3.8){drumHit(at,.4+at*.12,i%4===0);if(i%4===0)tone(73+i*1.5,.25,.025,at,'triangle');i++;at+=.26-at*.047}}
function scoreAnticipation(i,short=false){if(short){drumHit(0,.55,true);return}[0,.38,.76,1.1].forEach((at,j)=>drumHit(at,.4+j*.1,j===0||j===3));bell(392*2**(i/12),.38,.028,.12)}
function scoreMiss(i){drumHit(0,.55,true);bell(330-i*9,.3,.055,.08);bell(247,.4,.035,.24)}
function scoreLastDrum(short=false){if(short){drumHit(0,.8,true);return}let at=0,i=0;while(at<2.2){drumHit(at,.45+at*.16,i++%3===0);at+=.18-at*.045}drumHit(2.35,.9,true)}
function scoreTick(points){drumHit(0,.8,true);const f=440*2**(points/6);[1,1.25,1.5,2].forEach((m,i)=>bell(f*m,.4,.055-i*.009,.06+i*.1))}
function scoreResult(ok){
 drumHit(0,.9,true);
 if(ok){noise(.45,.065,4600,0,'highpass',1500);fanfare()}
 else{[330,277,196].forEach((f,i)=>{tone(f,.34,.055,.12+i*.23,'triangle');slide(f,f*.78,.28,.035,.12+i*.23)})}
}
function candyFirework(){noise(.22,.06,2500,0,'bandpass',420);[784,1047,1319,1568].forEach((f,i)=>bell(f,.42,.043,i*.065))}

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
 if(ctx){ctx.resume().catch(()=>{});for(const urls of Object.values(pool))for(const url of urls)decodeVoice(url).catch(()=>{})}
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
return {init,voice,stopVoice,toggleMusic,toggleSfx,replaceMusic,click,pass,diceRattle,diceResult,hopSound,hopImpact,footstep,land,nugFall,nugLand,nugPoof,questionSound,questionTheme,answer,close,fanfare,bell,scoreBuild,scoreTick,scorePrelude,scoreAnticipation,scoreMiss,scoreLastDrum,answerVoice,scoreVoice,greetVoice,finaleMusic,scoreResult,candyFirework};
})();
