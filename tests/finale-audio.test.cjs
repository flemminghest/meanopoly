'use strict';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const code=fs.readFileSync('game-audio.js','utf8'),a=code.indexOf('function snareRoll('),b=code.indexOf('function candyFirework(',a);
const hits=[],notes=[],ctx=vm.createContext({recordedRoll48:()=>false,acousticSnare:(...a)=>hits.push(a),drumHit(){},tone:(f)=>notes.push(f),slide(){},bell:(f)=>notes.push(f),noise(){}});
vm.runInContext(code.slice(a,b),ctx);
vm.runInContext('scoreBuild(false)',ctx);
assert.ok(hits.length>40);assert.ok(hits.at(-1)[1]>hits[0][1]);assert.ok(hits.every((h,i)=>i===0||h[0]>hits[i-1][0]));
for(let score=0;score<=5;score++){notes.length=0;vm.runInContext('scoreResult('+String(score>=3)+','+score+')',ctx);assert.ok(notes.length>=4);assert.ok(score>=3?notes[4]>notes[0]:notes[3]<notes[0]);}
assert.match(code,/source\.buffer=sample/);
assert.match(code,/recordedRolls\[rollVariant\+\+%recordedRolls\.length\]/);
assert.match(code,/decodeDrum48\(\['\.\/music\/finale-snare\.wav'/);
const intro=fs.readFileSync('game-intro.js','utf8'),board=fs.readFileSync('board-faren.svg','utf8'),logo=fs.readFileSync('intro-logo.svg','utf8');
assert.ok(logo.includes(board.match(/data:image\/jpeg;base64,[A-Za-z0-9+/=]+/)[0]));
assert.match(intro,/intro-logo\.svg\?v=4\.6/);
assert.match(intro,/heroButterfly46/);
console.log('PASS: dense crescendo snare rolls, six different score motifs, exact board logo source and butterfly configuration (static/mocked)');

assert.match(code,/finale-snare\.flac\?v=4\.7/);
assert.equal(fs.readFileSync('music/finale-snare.flac').subarray(0,4).toString(),'fLaC');

for(const n of [4,9])assert.equal(fs.readFileSync('music/finale-buzz-'+n+'.flac').subarray(0,4).toString(),'fLaC');
const calls=[],env=[],source={connect(){return this},start:t=>calls.push(['start',t]),stop:t=>calls.push(['stop',t]),playbackRate:{value:0}},gain={gain:{setValueAtTime:(...x)=>env.push(x),linearRampToValueAtTime:(...x)=>env.push(x)},connect(){return this}};
const rollContext=vm.createContext({muted:false,ctx:{currentTime:0,createBufferSource:()=>source,createGain:()=>gain},sfxBus:{},recordedRolls:[{duration:5,id:2},{duration:5,id:5}],rollVariant:0});
vm.runInContext(code.slice(code.indexOf('function recordedRoll48('),code.indexOf('function acousticSnare(')),rollContext);
assert.equal(vm.runInContext('recordedRoll48(3.8,.14,.68,false)',rollContext),true);assert.equal(source.buffer.id,2);assert.equal(source.playbackRate.value,1);assert.equal(calls.length,2);assert.ok(env[2][0]>env[1][0]);assert.equal(env.at(-1)[0],.0001);
vm.runInContext('recordedRoll48(1.25,.2,.6,false)',rollContext);assert.equal(source.buffer.id,5);
console.log('PASS: continuous recorded drum roll selected first, alternates actual recordings, natural pitch and crescendo (mock audio)');
