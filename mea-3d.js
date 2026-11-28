// Procedural, articulated 3D interpretation of the approved Mea artwork.
// No paid assets: Three.js MIT license. Original sprite remains the fallback.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js';

export function mountMea(pawn, art){
 if(!pawn||!art||pawn.classList.contains('mea3dReady'))return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setClearColor(0,0);
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.45;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,2,-2,.1,30);
 camera.position.set(3.1,3.0,9);camera.lookAt(0,1.76,0);
 const hemi=new T.HemisphereLight(0xfff2dd,0x806b79,2.3);scene.add(hemi);
 const key=new T.DirectionalLight(0xffefd8,3.2);key.position.set(-3,6,5);scene.add(key);
 const rim=new T.DirectionalLight(0xffd5a0,1.6);rim.position.set(2,4,-3);scene.add(rim);
 const mat=(color,roughness=.6,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const skin=mat(0xffba85,.56),blush=mat(0xe98c70),hair=mat(0xa95724,.47),highlight=mat(0xd88b40,.47),darkHair=mat(0x71361d),black=mat(0x222024,.76),lapel=mat(0x3b3435),shoe=mat(0x201a19,.36),gold=mat(0x98785e,.4,.3),white=mat(0xfff8e7),iris=mat(0x593122),pupil=mat(0x21161a),lip=mat(0x923d2e);
 const root=new T.Group();scene.add(root);
 const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g};
 const mesh=(parent,geo,material,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,material);o.position.set(x,y,z);parent.add(o);return o};
 const ball=(p,m,x,y,z,sx,sy,sz)=>{const o=mesh(p,new T.SphereGeometry(1,24,16),m,x,y,z);o.scale.set(sx,sy,sz);return o};
 const cyl=(p,m,x,y,z,rt,rb,h)=>mesh(p,new T.CylinderGeometry(rt,rb,h,40),m,x,y,z);
 const line=(p,m,points,r)=>mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),28,r,10,false),m);
 // The black circular plinth is fixed to the board.
 cyl(root,shoe,0,.12,0,.59,.64,.24);cyl(root,lapel,0,.248,0,.59,.59,.025);
 const body=group(root,0,.26,0);
 const hips=group(body,0,.73,0);
 const legs=[];
 for(const side of [-1,1]){
  const thigh=group(hips,side*.17,0,0);ball(thigh,skin,0,-.16,0,.108,.23,.107);
  const knee=group(thigh,0,-.32,0);ball(knee,skin,0,-.14,0,.084,.19,.083);
  ball(knee,shoe,0,-.31,.065,.13,.075,.185);ball(knee,skin,0,-.275,.09,.087,.044,.105);
  const strap=ball(knee,shoe,0,-.255,.073,.098,.025,.10);legs.push({thigh,knee});
 }
 const torso=group(body,0,1.05,0);
 const skirt=cyl(torso,black,0,-.36,0,.255,.405,.66);skirt.scale.z=.72;
 for(let i=0;i<8;i++){const a=i*Math.PI/4;const fold=ball(torso,lapel,Math.cos(a)*.27,-.45,Math.sin(a)*.18,.06,.24,.045);fold.rotation.z=-Math.cos(a)*.17}
 ball(torso,black,0,.02,0,.31,.37,.23);
 cyl(torso,lapel,0,-.19,0,.292,.295,.09).scale.z=.78;
 for(const side of [-1,1]){
  const fold=ball(torso,lapel,side*.105,.11,.202,.083,.225,.032);fold.rotation.z=side*.46;
  for(let i=0;i<3;i++)ball(torso,gold,side*.09,.02-i*.145,.225,.023,.023,.018);
 }
 const arms=[];
 for(const side of [-1,1]){
  const shoulder=group(torso,side*.295,.19,0);
  ball(shoulder,black,0,-.13,0,.115,.23,.115);
  const elbow=group(shoulder,0,-.27,0);
  ball(elbow,black,0,-.10,0,.10,.17,.10);
  const hand=group(elbow,0,-.245,0);ball(hand,skin,0,-.01,0,.088,.105,.077);ball(hand,skin,-side*.065,.015,.035,.037,.061,.039);
  arms.push({side,shoulder,elbow});
 }
 ball(torso,skin,0,.38,0,.10,.14,.10);
 const head=group(torso,0,.73,0);
 ball(head,darkHair,0,.12,-.09,.57,.65,.46);
 ball(head,skin,0,.04,.10,.455,.49,.37);
 for(const side of [-1,1]){
  ball(head,skin,side*.437,-.005,.09,.072,.12,.065);
  ball(head,blush,side*.29,-.11,.37,.105,.054,.018);
 }
 // Eyes are independently animated, including an actual closed-eye shape.
 const eyes=[];
 for(const side of [-1,1]){
  const eye=group(head,side*.188,.105,.413);eye.rotation.y=side*.16;
  ball(eye,lapel,0,0,0,.134,.166,.040);ball(eye,white,0,-.008,.019,.112,.143,.035);
  ball(eye,iris,.012,-.006,.048,.079,.123,.026);ball(eye,pupil,.015,-.004,.066,.049,.089,.016);
  ball(eye,white,-.018,.046,.082,.027,.033,.009);ball(eye,white,.039,-.041,.080,.013,.016,.007);
  const lid=group(head,side*.188,.10,.455);
  line(lid,lip,[[-.105,0,0],[-.056,.039,.008],[0,.048,.012],[.06,.035,.007],[.105,0,0]],.012);lid.visible=false;
  line(head,darkHair,[[side*.08,.30,.408],[side*.17,.335,.42],[side*.27,.31,.397]],.022);
  eyes.push({eye,lid});
 }
 ball(head,skin,0,-.025,.47,.063,.078,.063);
 line(head,lip,[[-.105,-.145,.425],[-.045,-.178,.449],[.035,-.178,.449],[.10,-.145,.425]],.012);
 // Layered swept bangs and wavy locks, shaped with genuine curved geometry.
 const locks=[];
 for(const side of [-1,1]){
  for(let i=0;i<4;i++){
   const o=i*.045,lock=group(head);
   line(lock,i%2?highlight:hair,[[side*(.29+o),.50-i*.045,.24-i*.04],[side*(.48+o),.23,.18-i*.06],[side*(.48+o),-.02,.10-i*.08],[side*(.38+o),-.28,.12-i*.07],[side*(.51+o),-.48,.04-i*.06],[side*(.44+o),-.68,-.02-i*.04]],.105-i*.011);locks.push({lock,side,i});
  }
 }
 for(let i=0;i<5;i++){let o=i*.041;
  line(head,i%2?highlight:hair,[[.17-o,.54-i*.022,.22],[.02-o,.60-i*.026,.30],[-.23-o,.49-i*.035,.41],[-.40-o*.32,.30-i*.035,.38],[-.47-o*.23,.12-i*.025,.20]],.095-i*.008);
 }
 for(let i=0;i<3;i++)line(head,i===1?highlight:hair,[[.11+i*.045,.55-i*.018,.28],[.33+i*.045,.43,.34],[.45+i*.035,.23,.23],[.49+i*.025,.05,.08]],.09-i*.008);
 const canvas=renderer.domElement;canvas.className='meaCanvas20';canvas.setAttribute('aria-hidden','true');
 let frame=0,observer=null,disposed=false,state='',stateStart=0,nextBlink=performance.now()+650,blinkStart=-1,secondBlink=false,angle=0;
 const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
 function resize(){
  const rect=art.getBoundingClientRect(),w=Math.round(rect.width),h=Math.round(rect.height);
  if(w<1||h<1)return;
  const halfHeight=1.76,halfWidth=Math.max(1.06,halfHeight*w/h);
  camera.left=-halfWidth;camera.right=halfWidth;camera.top=halfHeight;camera.bottom=-halfHeight;camera.updateProjectionMatrix();
  renderer.setSize(w,h,false);
 }
 function cleanup(){
  disposed=true;cancelAnimationFrame(frame);observer?.disconnect();window.removeEventListener('resize',resize);canvas.remove();pawn.classList.remove('mea3dReady');renderer.dispose();
 }
 canvas.addEventListener('webglcontextlost',ev=>{ev.preventDefault();cleanup()},{once:true});
 function current(){
  if(pawn.classList.contains('arrival20'))return 'arrival';
  if(pawn.classList.contains('walking18'))return 'walk';
  if(pawn.classList.contains('victory16'))return 'victory';
  if(pawn.classList.contains('wave'))return 'wave';
  if(pawn.classList.contains('cheer')||pawn.classList.contains('idleJoy'))return 'cheer';
  if(pawn.classList.contains('gentle'))return 'gentle';
  return 'idle';
 }
 function tick(now){
  if(disposed)return;
  if(!pawn.isConnected){cleanup();return}
  if(document.hidden){frame=requestAnimationFrame(tick);return}
  const s=current();if(s!==state){state=s;stateStart=now}
  const t=(now-stateStart)/1000,phase=t*Math.PI*2/.8,motion=reduced?0:1;
  let raise=0,wave=0,walk=0;
  if(s==='arrival')raise=smooth(0,.36,t)*(1-smooth(.92,1.48,t));
  if(s==='victory')raise=.78+.15*Math.sin(t*6);
  if(s==='cheer')raise=.82*smooth(0,.3,t)*(1-smooth(1.05,1.42,t));
  if(s==='wave')wave=smooth(0,.24,t)*(1-smooth(1.22,1.62,t));
  if(s==='walk')walk=motion*smooth(0,.12,t)*(1-smooth(1.02,1.2,t));
  const dir=Number(pawn.style.getPropertyValue('--walk-dir'))||1;
  angle+=( (s==='walk'?dir*.36:0)-angle)*.15;body.rotation.y=angle;
  body.position.y=.26+(s==='victory'?Math.abs(Math.sin(t*6))*.09*motion:Math.abs(Math.sin(phase))*.018*walk);
  torso.rotation.z=(Math.sin(now/1150)*.018+Math.sin(phase)*.055*walk)*motion;
  torso.rotation.x=walk*.06;
  head.rotation.z=(Math.sin(now/1250)*.035+(s==='gentle'?.1*Math.sin(t*4):0))*motion;
  head.rotation.y=Math.sin(now/1900)*.05*motion;
  for(const [i,l] of legs.entries()){const stride=Math.sin(phase+i*Math.PI)*walk;l.thigh.rotation.x=stride*.60;l.knee.rotation.x=Math.max(0,-stride)*.48}
  for(const {side,shoulder,elbow} of arms){
   const isWave=side===-1?wave:0;
   shoulder.rotation.z=side*(.13+raise*2.63+isWave*2.2);
   shoulder.rotation.x=Math.sin(phase+(side===1?0:Math.PI))*.43*walk-raise*.15;
   elbow.rotation.z=side*(.10+raise*.15+isWave*(.38+.28*Math.sin(t*21)));
   elbow.rotation.x=-.22-.25*raise;
  }
  for(const {lock,side,i} of locks){lock.rotation.z=side*Math.sin(now/560+i)*.025*motion+Math.sin(phase)*.035*walk;}
  if(blinkStart<0&&now>=nextBlink){blinkStart=now;secondBlink=Math.random()<.22}
  let closed=0;
  if(blinkStart>=0){
   let b=now-blinkStart;
   if(secondBlink&&b>205)b-=205;
   closed=b<150?Math.sin(Math.PI*b/150):0;
   if(now-blinkStart>(secondBlink?365:160)){blinkStart=-1;nextBlink=now+1500+Math.random()*2400}
  }
  for(const {eye,lid} of eyes){eye.scale.y=Math.max(.04,1-closed);eye.visible=closed<.86;lid.visible=closed>=.86;}
  renderer.render(scene,camera);frame=requestAnimationFrame(tick);
 }
 try{
  art.append(canvas);resize();observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(resize):null;observer?.observe(art);window.addEventListener('resize',resize);renderer.render(scene,camera);pawn.classList.add('mea3dReady');frame=requestAnimationFrame(tick);
 }catch(err){cleanup();throw err}
 return cleanup;
}
