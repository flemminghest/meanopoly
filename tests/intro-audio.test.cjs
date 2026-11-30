'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=fs.readFileSync('game-intro.js','utf8');
const gains=[],starts=[],noiseStarts=[],closes=[];
function node(){return {connect(n){return n},start(t){starts.push(t)},stop(){},frequency:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}}}}
class AC{constructor(){this.state='suspended';this.currentTime=0;this.sampleRate=100;this.destination={}} createGain(){const events=[],g={value:1,setValueAtTime:(...a)=>events.push(['set',...a]),linearRampToValueAtTime:(...a)=>events.push(['linear',...a]),exponentialRampToValueAtTime(){},cancelScheduledValues(){}};gains.push(events);return {...node(),gain:g}} createDynamicsCompressor(){return node()} createOscillator(){return node()} createBuffer(){return {getChannelData:()=>new Float32Array(100)}} createBufferSource(){return {...node(),start:t=>noiseStarts.push(t)}} createBiquadFilter(){return {...node(),Q:{value:0}}} resume(){this.state='running';return Promise.resolve()} close(){closes.push(true);this.state='closed';return Promise.resolve()}}
const ctx=vm.createContext({window:{AudioContext:AC},setTimeout:()=>1,clearTimeout(){},Math});
vm.runInContext(code.slice(0,code.indexOf('window.MeaIntro='))+'\nthis.o=introOverture();',ctx);
assert.equal(ctx.o.context.state,'suspended');assert.ok(starts.length>100);assert.equal(noiseStarts.length,11);
assert.ok(gains[1].some(a=>a[0]==='linear'&&a[1]===0&&a[2]>10));assert.ok(gains[1].some(a=>a[0]==='linear'&&a[1]===.18&&a[2]<8.5));assert.ok(gains[2].some(a=>a[0]==='linear'&&a[1]===0&&a[2]>10));
(async()=>{await ctx.o.resume();assert.equal(ctx.o.context.state,'running');ctx.o.stop(.55);assert.ok(gains[0].some(a=>a[0]==='linear'&&a[1]===0&&a[2]===.55));assert.ok(code.includes("if(overture.context.state==='running'){run();return}"));console.log('PASS: intro score, distinct sound effects, music fade and playback gate (mock audio)')})().catch(e=>{console.error(e);process.exitCode=1});
