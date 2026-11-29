'use strict';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const config=fs.readFileSync('game-config.js','utf8'),game=fs.readFileSync('game.js','utf8');
function node(){const classes=new Set();return {children:[],hidden:false,disabled:false,textContent:'',classList:{add(...a){a.forEach(x=>classes.add(x))},remove(...a){a.forEach(x=>classes.delete(x))},contains(x){return classes.has(x)}},append(n){this.children.push(n)},replaceChildren(){this.children=[]},get firstElementChild(){return this.children[0]},setAttribute(){},focus(){},addEventListener(){}}}
async function simulate(select,shortcut=null){
 const nodes=new Map(),$=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)};
 const events=[],landings=[],rolls=[],positions=[],noop=()=>{},asyncNoop=async()=>{};const art=[];const scoreFrames=[];const reveals=[];const pauses=[];const moods=[];
 const E=new Proxy({position:p=>positions.push(p),roll:async n=>rolls.push(n),landing:async(p,s)=>landings.push([p,s.name]),hop:async(from,to)=>events.push('hop:'+from+'>'+to),
  wait:async ms=>{pauses.push(ms);const value=$('question').textContent;if(/^[0-5] \/ 5 point$/.test(value)&&scoreFrames.at(-1)!==value)scoreFrames.push(value)},
  questionArt:s=>art.push(s?.illustration||null),correctCelebration:async()=>events.push('win'),victory:async()=>events.push('finalwin'),startScoreStage:()=>events.push('stage'),endScoreStage:()=>events.push('stageEnd'),scoreMood:m=>moods.push(m),finalScoreReveal:()=>events.push('animatedResult'),modalBurst:kind=>events.push('burst:'+kind),candyFireworks:async good=>events.push('candy:'+good)}, {get:(t,p)=>t[p]||asyncNoop});
 const A=new Proxy({answer:ok=>events.push('answer:'+ok),scoreBuild:()=>events.push('build'),scoreTick:points=>{events.push('tick:'+points);reveals.push(true)},scoreMiss:i=>{events.push('miss:'+i);reveals.push(false)},scorePrelude:()=>events.push('prelude'),scoreAnticipation:i=>events.push('anticipation:'+i),scoreLastDrum:()=>events.push('lastDrum'),finaleMusic:q=>events.push('music:'+q),scoreResult:ok=>events.push('result:'+ok),voice:g=>events.push('voice:'+g)}, {get:(t,p)=>t[p]||noop});
 let startIntro;const listeners={};const doc={hidden:false,fullscreenEnabled:true,fullscreenElement:null,createElement:node,addEventListener:(name,fn)=>{listeners[name]=fn}};doc.documentElement={requestFullscreen:async()=>{doc.fullscreenElement=doc.documentElement;listeners.fullscreenchange()}};doc.exitFullscreen=async()=>{doc.fullscreenElement=null;listeners.fullscreenchange()};const ctx=vm.createContext({$,GameEffects:E,GameAudio:A,document:doc,window:{MeaIntro:cb=>{startIntro=cb}},setTimeout:()=>0,clearTimeout:noop,console});
 vm.runInContext(config+'\nthis.routeForTest=stops;',ctx);vm.runInContext(game,ctx);
 const route=ctx.routeForTest;let expectedScore=0;const expectedReveals=[];assert.equal($('roll').disabled,true);await $('roll').onclick();assert.equal(rolls.length,0);await $('introFull').onclick();assert.ok(doc.fullscreenElement);await $('full').onclick();assert.equal(doc.fullscreenElement,null);startIntro();assert.equal($('roll').disabled,false);
 if(shortcut!==null){expectedScore=shortcut;expectedReveals.push(...Array.from({length:5},(_,i)=>[0,2,4,1,3].slice(0,shortcut).includes(i)));await $('testFinale'+shortcut).onclick();assert.equal(rolls.length,0)}else for(let i=0;i<route.length;i++){
  const stop=route[i],choice=select(stop,i),correct=choice===stop.correct;expectedScore+=Number(correct);expectedReveals.push(correct);
  await $('roll').onclick();assert.equal($('question').textContent,stop.q);assert.equal(art.at(-1),stop.illustration||null);assert.deepEqual($('answers').children.map(b=>b.textContent),Array.from(stop.a));assert.equal($('heading').textContent,'Spørg Mea');assert.equal($('counter').hidden,true);assert.equal($('counter').textContent,'');
  const btn=$('answers').children[choice];events.length=0;const pending=btn.onclick();await btn.onclick();
  assert.equal(btn.classList.contains('correct'),correct);assert.equal(btn.classList.contains('incorrect'),!correct);
  assert.equal($('feedback').textContent,correct?'★ Rigtigt! ★':'Ikke helt rigtigt. Det rigtige svar er: '+stop.a[stop.correct]);
  await pending;assert.equal(events.includes('answer:true'),correct);assert.equal(events.includes('answer:false'),!correct);assert.equal(events.includes('win'),correct);assert.equal(events.includes('burst:answer'),correct);
 }
 const build=events.indexOf('build');assert.deepEqual(reveals,expectedReveals);assert.equal(events.filter(e=>e.startsWith('anticipation:')).length,5);assert.ok(events.indexOf('prelude')<build);assert.ok(events.indexOf('lastDrum')>events.indexOf('anticipation:4'));assert.ok(events.indexOf('lastDrum')<events.indexOf('result:'+(expectedScore>=3)));assert.ok(pauses.includes(4200)&&pauses.includes(3900)&&pauses.includes(2900));assert.equal($('counter').hidden,true);
 assert.ok(build>0);
 const home=events.slice(0,build).filter(event=>event.startsWith('hop:'));
 if(shortcut===null){assert.ok(home.length>0);assert.match(home.at(-1),/>0$/)}else assert.equal(home.length,0);
 assert.equal(events.slice(build).some(event=>event.startsWith('hop:')),false);
 assert.deepEqual(scoreFrames,Array.from({length:expectedScore+1},(_,i)=>i+' / 5 point'));
 assert.deepEqual(events.filter(event=>event.startsWith('tick:')),Array.from({length:expectedScore},(_,i)=>'tick:'+(i+1)));
 assert.equal($('question').textContent,'Du fik '+expectedScore+' af '+route.length+' rigtige!');
 assert.ok(events.indexOf('music:true')>events.lastIndexOf(home.at(-1)));assert.ok(events.indexOf('music:true')<build);assert.equal(events.includes('result:true'),expectedScore>=3);assert.equal(events.includes('result:false'),expectedScore<3);assert.ok(events.includes('candy:'+(expectedScore>=3)));assert.ok(events.includes('voice:'+(expectedScore>=3?'laughter':'wrong')));assert.ok(events.includes('stage'));assert.ok(events.includes('animatedResult'));assert.deepEqual(moods,expectedReveals.flatMap(ok=>['wait',ok?'right':'wrong']).concat(['wait',expectedScore>=3?'win':'loss']));assert.equal(art.at(-1),null);if(shortcut===null){assert.deepEqual(rolls,[4,5,1,5,3]);assert.deepEqual(landings,[[4,'Koloniarn'],[9,'Få McNuggets'],[10,'Katte'],[15,'Gamle dage'],[18,'Faren']]);assert.deepEqual(home,['hop:18>19','hop:19>20','hop:20>21','hop:21>22','hop:22>23','hop:23>0']);}
 assert.equal(JSON.stringify(Array.from(route,s=>[s.name,s.roll,s.q,s.a,s.correct])),JSON.stringify([
 ['Koloniarn',4,'Hvad er vores postnummer',['2970','2980','2960'],0],
 ['Få McNuggets',5,'Hvad hedder de fire former på Chicken McNuggets?',['Heart, Star, Moon og Circle','Ball, Bell, Boot og Bone','Square, Flower, Ring og Triangle'],1],
 ['Katte',1,'Hvor mange tænder har en voksen kat normalt?',['18','42','30'],2],
 ['Gamle dage',5,'Hvad hed du før:',['Lortesvin 🙄','Flæskedyret 🐥','Læskedyr 🙌'],1],
 ['Faren',3,'Du elsker Mensa (meta som du kalder det 🤦)\n\nHvad har jeg fået på min seneste IQ-test?',['95','132','112'],2]
 ]));assert.equal(route[1].illustration,'nuggets');$('answers').children.at(-1).onclick();assert.equal(positions.at(-1),0);assert.equal($('roll').textContent,'Rul med Tha ternings');assert.equal($('roll').disabled,false);assert.equal($('modal').hidden,true);assert.ok(events.includes('stageEnd'));
}
(async()=>{for(let i=0;i<3;i++)await simulate(()=>i);for(let count=0;count<=5;count++)await simulate((s,i)=>i<count?s.correct:(s.correct+1)%3);for(let count=0;count<=5;count++)await simulate(null,count);console.log('PASS: all 15 answers without prefixes, five landings, return to START, five mood reactions, animated result, all six finale shortcuts and score thresholds, restart, intro gate and fullscreen controls (mocked)');})().catch(e=>{console.error(e);process.exitCode=1});
