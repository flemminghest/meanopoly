'use strict';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const config=fs.readFileSync('game-config.js','utf8'),game=fs.readFileSync('game.js','utf8');
function node(){const classes=new Set();return {children:[],hidden:false,disabled:false,textContent:'',classList:{add(...a){a.forEach(x=>classes.add(x))},remove(...a){a.forEach(x=>classes.delete(x))},contains(x){return classes.has(x)}},append(n){this.children.push(n)},replaceChildren(){this.children=[]},get firstElementChild(){return this.children[0]},setAttribute(){},focus(){},addEventListener(){}}}
async function simulate(select){
 const nodes=new Map(),$=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)};
 const events=[],noop=()=>{},asyncNoop=async()=>{};const art=[];const scoreFrames=[];
 const E=new Proxy({hop:async(from,to)=>events.push('hop:'+from+'>'+to),
  wait:async()=>{const value=$('question').textContent;if(/^[0-5] \/ 5 point$/.test(value))scoreFrames.push(value)},
  questionArt:s=>art.push(s?.illustration||null),correctCelebration:async()=>events.push('win'),victory:async()=>events.push('finalwin'),modalBurst:kind=>events.push('burst:'+kind),candyFireworks:async good=>events.push('candy:'+good)}, {get:(t,p)=>t[p]||asyncNoop});
 const A=new Proxy({answer:ok=>events.push('answer:'+ok),scoreBuild:()=>events.push('build'),scoreTick:points=>events.push('tick:'+points),finaleMusic:q=>events.push('music:'+q),scoreResult:ok=>events.push('result:'+ok),voice:g=>events.push('voice:'+g)}, {get:(t,p)=>t[p]||noop});
 const ctx=vm.createContext({$,GameEffects:E,GameAudio:A,document:{hidden:false,createElement:node,addEventListener:noop},window:{MeaIntro:cb=>cb()},setTimeout:()=>0,clearTimeout:noop,console});
 vm.runInContext(config+'\nthis.routeForTest=stops;',ctx);vm.runInContext(game,ctx);
 const route=ctx.routeForTest;let expectedScore=0;
 for(let i=0;i<route.length;i++){
  const stop=route[i],choice=select(stop,i),correct=choice===stop.correct;expectedScore+=Number(correct);
  await $('roll').onclick();assert.equal($('question').textContent,stop.q);assert.equal(art.at(-1),stop.illustration||null);
  const btn=$('answers').children[choice];events.length=0;const pending=btn.onclick();
  assert.equal(btn.classList.contains('correct'),correct);assert.equal(btn.classList.contains('incorrect'),!correct);
  assert.equal($('feedback').textContent,correct?'★ Rigtigt! ★':'Ikke helt rigtigt. Det rigtige svar er: '+stop.a[stop.correct]);
  await pending;assert.equal(events.includes('answer:true'),correct);assert.equal(events.includes('answer:false'),!correct);assert.equal(events.includes('win'),correct);assert.equal(events.includes('burst:answer'),correct);
 }
 const build=events.indexOf('build');
 assert.ok(build>0);
 const home=events.slice(0,build).filter(event=>event.startsWith('hop:'));
 assert.ok(home.length>0);
 assert.match(home.at(-1),/>0$/);
 assert.equal(events.slice(build).some(event=>event.startsWith('hop:')),false);
 assert.deepEqual(scoreFrames,Array.from({length:expectedScore+1},(_,i)=>i+' / 5 point'));
 assert.deepEqual(events.filter(event=>event.startsWith('tick:')),Array.from({length:expectedScore},(_,i)=>'tick:'+(i+1)));
 assert.equal($('question').textContent,'Du fik '+expectedScore+' af '+route.length+' rigtige!');
 assert.ok(events.indexOf('music:true')>events.lastIndexOf(home.at(-1)));assert.ok(events.indexOf('music:true')<build);assert.equal(events.includes('result:true'),expectedScore>=3);assert.equal(events.includes('result:false'),expectedScore<3);assert.ok(events.includes('candy:'+(expectedScore>=3)));assert.ok(events.includes('voice:'+(expectedScore>=3?'laughter':'wrong')));assert.equal(events.includes('finalwin'),expectedScore===route.length);assert.equal(art.at(-1),null);assert.deepEqual(Array.from(route,s=>s.roll),[4,5,5,1,3]);assert.equal(route[1].a[route[1].correct],'Ball, Bell, Boot og Bone');assert.equal(route[0].name,'Koloniarn');assert.equal(route[0].q,'Hvad er vores postnummer');assert.equal(JSON.stringify(route[0].a),JSON.stringify(['2970','2980','2960']));assert.equal(route[0].correct,0);assert.equal(route[4].q,'Du elsker Mensa (meta som du kalder det 🤦)\n\nHvad har jeg fået på min seneste IQ-test?');assert.equal(JSON.stringify(route[4].a),JSON.stringify(['95','132','112']));assert.equal(route[4].correct,2);
}
(async()=>{for(let i=0;i<3;i++)await simulate(()=>i);for(let count=0;count<=5;count++)await simulate((s,i)=>i<count?s.correct:(s.correct+1)%3);console.log('PASS: all 15 answer options, all six final score thresholds');})().catch(e=>{console.error(e);process.exitCode=1});
