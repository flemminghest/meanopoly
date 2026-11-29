'use strict';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const code=fs.readFileSync('game-effects.js','utf8');
const start=code.indexOf(' async function nuggets(){'),end=code.indexOf(' async function landing(',start);
assert.ok(start>=0&&end>start);
async function run(reduced){
 const nuggets=[],events=[],waits=[];
 const ctx=vm.createContext({reduced,Math,console,banner(){},burst(){},remove(){},
  wait:async ms=>{waits.push(ms)},
  add(tag,cls,x,y){const e={cls,x,y,props:{},style:{setProperty(k,v){e.props[k]=v}},classList:{add(c){events.push([e,c])},remove(){}},remove(){events.push([e,'removed'])}};if(cls.startsWith('nug '))nuggets.push(e);return e},
  GameAudio:{questionSound(){},nugFall(){events.push('fall')},nugLand(){events.push('land')},nugPoof(){events.push('poof')}}
 });
 await vm.runInContext(code.slice(start,end)+'\nnuggets()',ctx);
 const n=reduced?12:34;
 assert.equal(nuggets.length,n);
 for(const name of ['fall','land','poof'])assert.equal(events.filter(x=>x===name).length,n);
 for(const e of nuggets){
  assert.deepEqual(events.filter(x=>Array.isArray(x)&&x[0]===e).map(x=>x[1]),['rest','vanish','removed']);
  for(const [key,min,max] of [['--fall',1050,1700],['--fade',1250,1800]]){const v=parseFloat(e.props[key]);assert.ok(reduced?v===180:v>=min&&v<=max)}
  assert.ok(e.x>=65&&e.x<=785&&e.y>=90&&e.y<=755);
 }
 if(!reduced){assert.ok(waits.some(v=>v>=1550));assert.ok(new Set(nuggets.map(e=>e.props['--fall'])).size>1)}
}
(async()=>{await run(false);await run(true);console.log('PASS: randomized nugget plans, individual fall/land/poof sounds and removal (mocked)')})().catch(e=>{console.error(e);process.exitCode=1});
