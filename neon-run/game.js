// © 2026 Huba Rahman. All rights reserved. Do not copy, reuse or sell.
import*as THREE from 'three';
const $=s=>document.querySelector(s),rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const cv=$('#c'),R=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio,1.75));
const S=new THREE.Scene(),FOGC=new THREE.Color(0x5c1a66),DEN=.0105;
S.fog=new THREE.FogExp2(FOGC,DEN);
const cam=new THREE.PerspectiveCamera(66,1,.1,700);
const U={uT:{value:0},uD:{value:0},uFog:{value:new THREE.Vector3(.361,.102,.4)},uDen:{value:DEN}};
const FOGF='float fg(vec3 w){float d=distance(w,cameraPosition);return 1.-exp(-uDen*uDen*d*d);}';
const HASH='float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}';

// ---- textures drawn on canvas
const tex=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
const dotT=tex(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.25,'rgba(255,255,255,.55)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
const trailT=tex(16,128,(g)=>{const r=g.createLinearGradient(0,0,0,128);r.addColorStop(0,'#fff');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,16,128)});
const hazT=tex(256,128,(g)=>{g.fillStyle='#14061f';g.fillRect(0,0,256,128);g.save();g.beginPath();g.rect(10,10,236,108);g.clip();g.fillStyle='#ff3fa4';for(let x=-128;x<300;x+=44){g.beginPath();g.moveTo(x,128);g.lineTo(x+22,128);g.lineTo(x+22+128,0);g.lineTo(x+128,0);g.fill()}g.restore();g.fillStyle='#14061f';g.fillRect(34,34,188,60);g.strokeStyle='#ffc2e3';g.lineWidth=4;g.strokeRect(10,10,236,108)});

// ---- sky: gradient, striped sun, stars
const sky=new THREE.Mesh(new THREE.SphereGeometry(500,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:U,
vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:HASH+`varying vec3 vD;uniform float uT;void main(){vec3 d=normalize(vD);float y=d.y;
vec3 c=mix(vec3(1.,.27,.55),vec3(.30,.07,.46),smoothstep(0.,.2,y));c=mix(c,vec3(.02,.01,.10),smoothstep(.1,.75,y));c=mix(c,vec3(.17,.06,.31),smoothstep(0.,-.04,y));
vec2 p=vec2(atan(d.x,d.z)*70.,y*140.);vec2 id=floor(p);float st=step(.982,h(id))*smoothstep(.4,0.,length(fract(p)-.5))*smoothstep(.12,.3,y);c+=st*(.6+.4*sin(uT*3.+h(id)*40.));
if(d.z<0.){vec2 q=vec2(d.x/-d.z,y/-d.z-.2);float r=length(q);float glow=exp(-r*2.6);c+=vec3(1.,.25,.6)*glow*.55;
if(r<.3){float band=fract(q.y*13.);float cut=q.y<.1?step(clamp(-q.y*2.4+.05,0.,.92),band):1.;vec3 sc=mix(vec3(1.,.93,.35),vec3(1.,.14,.55),clamp((.3-q.y)/.5,0.,1.));c=mix(c,sc,cut*smoothstep(.3,.285,r));}}
gl_FragColor=vec4(c,1.);}`}));
S.add(sky);

// ---- ground: road with dashed lanes and neon edges, grid either side
const gnd=new THREE.Mesh(new THREE.PlaneGeometry(500,700),new THREE.ShaderMaterial({uniforms:U,
vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
fragmentShader:`varying vec3 vW;uniform float uD,uT,uDen;uniform vec3 uFog;${FOGF}
float ln(float v,float w){return 1.-clamp(abs(fract(v-.5)-.5)/fwidth(v)/w,0.,1.);}
void main(){float x=vW.x,ax=abs(x),p=vW.z-uD;vec3 c=vec3(.035,.012,.1);
if(ax<5.){c=vec3(.06,.035,.14)+vec3(.05,.01,.1)*smoothstep(-.4,.4,sin(p*.35));
c+=vec3(.2,.9,1.)*(1.-smoothstep(0.,.06,abs(ax-1.5)))*step(.5,fract(p/5.))*.9;
c+=mix(vec3(1.,.25,.65),vec3(.2,.9,1.),step(0.,x))*(1.-smoothstep(0.,.22,abs(ax-4.85)))*1.6;}
else{float g=max(ln(x/2.,1.1),ln(p/2.,1.1));c+=mix(vec3(.9,.2,.9),vec3(.2,.7,1.),clamp((ax-6.)/40.,0.,1.))*g*.5;}
c=mix(c,uFog,fg(vW));gl_FragColor=vec4(c,1.);}`}));
gnd.rotation.x=-Math.PI/2;gnd.position.z=-250;S.add(gnd);

// ---- city: instanced towers, windows lit by shader
const NB=84,bGeo=new THREE.BoxGeometry(1,1,1),bSeed=new Float32Array(NB);
bGeo.setAttribute('aSeed',new THREE.InstancedBufferAttribute(bSeed,1));
const bMesh=new THREE.InstancedMesh(bGeo,new THREE.ShaderMaterial({uniforms:U,
vertexShader:`attribute float aSeed;varying vec3 vL,vN,vW;varying float vS,vH;void main(){vec3 s=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
vL=position*s+vec3(0.,s.y*.5,0.);vN=normal;vS=aSeed;vH=s.y;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
fragmentShader:HASH+`varying vec3 vL,vN,vW;varying float vS,vH;uniform float uT,uDen;uniform vec3 uFog;${FOGF}
void main(){vec3 n=abs(vN);vec3 acc=vS>.5?vec3(1.,.25,.65):vec3(.2,.9,1.);vec3 c=vec3(.045,.022,.1);
if(n.y<.5){vec2 uv=n.x>.5?vL.zy:vL.xy;vec2 cell=vec2(1.3,1.9),id=floor(uv/cell),f=fract(uv/cell);float r=h(id+vS*17.3);
float win=step(.2,f.x)*step(f.x,.8)*step(.28,f.y)*step(f.y,.72)*step(.6,r);
vec3 wc=r>.9?vec3(1.,.3,.7):r>.78?vec3(.2,.9,1.):vec3(1.,.74,.35);c+=wc*win*(.7+.3*sin(uT*2.+r*60.));
c+=acc*smoothstep(.5,0.,vH-vL.y)*1.4;}
else{c=acc*.35;}
c=mix(c,uFog,fg(vW));gl_FragColor=vec4(c,1.);}`}),NB);
bMesh.frustumCulled=false;S.add(bMesh);
const bl=[],bm=new THREE.Object3D();
function placeB(b,z){b.z=z;b.w=rnd(4,9);b.d=rnd(4,9);b.h=rnd(14,70);b.x=b.side*(8.6+b.w/2+rnd(0,26));}
for(let i=0;i<NB;i++){const b={side:i%2?1:-1};placeB(b,-(i/NB)*360+20);bSeed[i]=Math.random();bl.push(b)}
bGeo.attributes.aSeed.needsUpdate=true;

// ---- the bike
const bike=new THREE.Group(),dark=new THREE.MeshStandardMaterial({color:0x1d1b3d,metalness:.7,roughness:.28}),
glow=(c,o=1)=>new THREE.MeshBasicMaterial({color:c,transparent:o<1,opacity:o,toneMapped:false});
const add=(m,x,y,z,p=bike)=>{m.position.set(x,y,z);p.add(m);return m};
add(new THREE.Mesh(new THREE.BoxGeometry(.9,.3,2.3),dark),0,.55,0);
const nose=new THREE.Mesh(new THREE.ConeGeometry(.5,1.5,4).rotateX(-Math.PI/2).rotateZ(Math.PI/4),dark);nose.scale.y=.45;add(nose,0,.53,-1.85);
const can=new THREE.Mesh(new THREE.SphereGeometry(.5,18,10,0,Math.PI*2,0,Math.PI/2),glow(0x35e6ff,.6));can.scale.set(.75,.62,1.6);add(can,0,.68,.05);
[-1,1].forEach(s=>{add(new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,2,10).rotateX(Math.PI/2),dark),s*.62,.4,.15);
add(new THREE.Mesh(new THREE.BoxGeometry(.05,.06,2.1),glow(0x35e6ff)),s*.47,.52,.1);
const tl=new THREE.Mesh(new THREE.PlaneGeometry(.2,16).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:trailT,color:0xff3fa4,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,side:THREE.DoubleSide}));add(tl,s*.62,.4,9.2)});
add(new THREE.Mesh(new THREE.BoxGeometry(.8,.08,.05),glow(0xff3fa4)),0,.58,1.17);
const ug=new THREE.Mesh(new THREE.PlaneGeometry(3,4.4).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:dotT,color:0x35e6ff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.9}));add(ug,0,.06,0);
S.add(bike);
S.add(new THREE.HemisphereLight(0xff6fc0,0x3a2dff,1.1));const sun=new THREE.DirectionalLight(0x9af3ff,1.6);sun.position.set(-4,6,6);S.add(sun);

// ---- obstacles and cells (pooled)
const LANE=3,lx=i=>(i-1)*LANE,bodyG=new THREE.BoxGeometry(1,1.5,1),edgeG=new THREE.EdgesGeometry(bodyG);
const obs=[];for(let i=0;i<26;i++){const g=new THREE.Group(),b=new THREE.Mesh(bodyG,new THREE.MeshBasicMaterial({color:0x160722})),
e=new THREE.LineSegments(edgeG,new THREE.LineBasicMaterial({color:0xff3fa4,toneMapped:false})),
f=new THREE.Mesh(new THREE.PlaneGeometry(1,1.5),new THREE.MeshBasicMaterial({map:hazT})),
h=new THREE.Mesh(bodyG,new THREE.MeshBasicMaterial({color:0xff2a7a,transparent:true,opacity:.16,blending:THREE.AdditiveBlending,depthWrite:false}));
f.position.z=.505;h.scale.set(1.12,1.12,1.5);g.add(b,e,f,h);g.visible=false;g.userData={on:false};S.add(g);obs.push(g)}
const cells=[],cg=new THREE.OctahedronGeometry(.42),cm=new THREE.MeshBasicMaterial({color:0x6ff7ff,toneMapped:false}),
sm=new THREE.SpriteMaterial({map:dotT,color:0x35e6ff,blending:THREE.AdditiveBlending,depthWrite:false});
for(let i=0;i<56;i++){const g=new THREE.Group(),m=new THREE.Mesh(cg,cm),s=new THREE.Sprite(sm);s.scale.setScalar(2.2);g.add(m,s);g.visible=false;g.userData={on:false,m};S.add(g);cells.push(g)}

// ---- sparks (pooled points) and speed streaks
const NP=200,pPos=new Float32Array(NP*3),pCol=new Float32Array(NP*3),pVel=new Float32Array(NP*3),pLife=new Float32Array(NP),pGeo=new THREE.BufferGeometry();
pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));pGeo.setAttribute('color',new THREE.BufferAttribute(pCol,3));
S.add(Object.assign(new THREE.Points(pGeo,new THREE.PointsMaterial({size:.55,map:dotT,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})),{frustumCulled:false}));
let pi=0;function burst(x,y,z,col,n,sp){for(let k=0;k<n;k++){const i=pi++%NP,a=rnd(0,6.283),u=rnd(-1,1),s=rnd(.3,1)*sp;pPos.set([x,y,z],i*3);pVel.set([Math.cos(a)*Math.sqrt(1-u*u)*s,u*s*.8+sp*.15,Math.sin(a)*Math.sqrt(1-u*u)*s],i*3);pCol.set(col,i*3);pLife[i]=rnd(.5,1)}}
const NL=110,lPos=new Float32Array(NL*6),lCol=new Float32Array(NL*6),lg=new THREE.BufferGeometry(),lz=new Float32Array(NL);
lg.setAttribute('position',new THREE.BufferAttribute(lPos,3));lg.setAttribute('color',new THREE.BufferAttribute(lCol,3));
const streaks=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));streaks.frustumCulled=false;S.add(streaks);
const lxy=[];for(let i=0;i<NL;i++){const s=Math.random()<.5?-1:1,m=Math.random()<.5;lxy.push([s*rnd(5.5,24),rnd(.3,13)]);lz[i]=rnd(-160,10);const c=m?[1,.25,.65]:[.2,.9,1];lCol.set([...c.map(v=>v*.0),...c],i*6)}
lg.attributes.color.needsUpdate=true;

// ---- audio (small synth, created on first tap)
let AC,master,eng,engG,muted=false;
function aud(){if(AC||muted)return;try{AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=.55;master.connect(AC.destination);
eng=AC.createOscillator();eng.type='sawtooth';const lp=AC.createBiquadFilter();lp.frequency.value=380;engG=AC.createGain();engG.gain.value=0;eng.connect(lp);lp.connect(engG);engG.connect(master);eng.start()}catch(e){AC=null}}
function tone(f,d,type,v,to){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(master);o.start(t);o.stop(t+d)}
function boom(){if(!AC)return;const n=AC.sampleRate*.7,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.5);
const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=b;f.frequency.value=700;g.gain.value=.9;s.connect(f);f.connect(g);g.connect(master);s.start();tone(120,.5,'sawtooth',.4,30)}
$('#mute').onclick=e=>{muted=!muted;e.currentTarget.classList.toggle('off',muted);if(master)master.gain.value=muted?0:.55;if(!muted)aud()};

// ---- game state
let nbFlag=false,state='title',speed=14,dist=0,score=0,best=0,combo=1,comboT=0,lane=1,bx=0,roll=0,trauma=0,ts=1,fovK=0,t=0,spawnZ=-60,hold=0,flash=0,deadT=0;
try{best=+localStorage.getItem('neonrun-best')||0}catch(e){}
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const el={sc:$('#sc'),kmh:$('#kmh'),cx:$('#cx'),pips:[...document.querySelectorAll('#combo i')],flash:$('#flash')};
function row(){const gap=Math.max(22,speed*.68),z=spawnZ-gap;spawnZ=z;const r=Math.random(),open=Math.floor(rnd(0,3)),kind=r<.38?1:r<.88?2:0;
const put=(l0,l1)=>{const o=obs.find(o=>!o.userData.on);if(!o)return;const w=(l1-l0+1)*LANE-.6;o.scale.set(w,1,1.2);o.position.set((lx(l0)+lx(l1))/2,.75,z);o.userData={on:true,w};o.visible=true};
if(kind===1){const l=Math.floor(rnd(0,3));put(l,l);}
else if(kind===2){if(open===0)put(1,2);else if(open===2)put(0,1);else{put(0,0);put(2,2)}}
const cl=kind===1?(Math.floor(rnd(0,3))):open;for(let i=0;i<(kind?4:5);i++){const c=cells.find(c=>!c.userData.on);if(!c)break;const l=kind?cl:Math.round(1+Math.sin(i*1.3));c.position.set(lx(l),1.1,z+5+i*3);c.userData.on=true;c.visible=true}}
function reset(){obs.concat(cells).forEach(o=>{o.userData.on=false;o.visible=false});spawnZ=-70;dist=0;score=0;combo=1;comboT=0;lane=1;speed=24;trauma=0;ts=1;hold=0;deadT=0;bx=0;bike.position.y=0;bike.visible=true;bike.rotation.set(0,0,0)}
function begin(){aud();reset();state='play';$('#title').hidden=$('#over').hidden=true;$('#hud').hidden=false}
function crash(){state='dead';trauma=1;hold=.12;ts=.3;nbFlag=score>best;flash=1;deadT=0;burst(bx,.8,0,[1,.3,.6],90,16);burst(bx,.8,0,[.3,.9,1],60,12);boom();
best=Math.max(best,Math.floor(score))}
function over(){const s=Math.floor(score),nb=nbFlag&&s>0;try{localStorage.setItem('neonrun-best',best)}catch(e){}
$('#fs').textContent=s;$('#fb').textContent=best;$('#nb').hidden=!nb;$('#over').hidden=false;$('#hud').hidden=true;state='over'}
function steer(d){if(state!=='play')return;const n=clamp(lane+d,0,2);if(n!==lane){lane=n;tone(300+n*70,.12,'triangle',.12,700)}}
$('#start').onclick=begin;$('#retry').onclick=begin;
addEventListener('keydown',e=>{const k=e.key;if(k==='ArrowLeft'||k==='a')steer(-1);else if(k==='ArrowRight'||k==='d')steer(1);else if((k===' '||k==='Enter')&&state!=='play'&&state!=='dead'){e.preventDefault();begin()}});
let sx=null,moved=false;
cv.addEventListener('pointerdown',e=>{sx=e.clientX;moved=false;aud()});
cv.addEventListener('pointermove',e=>{if(sx===null)return;const d=e.clientX-sx;if(Math.abs(d)>28){steer(d>0?1:-1);sx=e.clientX;moved=true}});
cv.addEventListener('pointerup',e=>{if(sx!==null&&!moved)steer(e.clientX<innerWidth/2?-1:1);sx=null});

// ---- main loop
function resize(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}addEventListener('resize',resize);resize();
const clock=new THREE.Clock();
function frame(){requestAnimationFrame(frame);let dt=Math.min(clock.getDelta(),.05);const raw=dt;t+=dt;
if(hold>0){hold-=dt;dt=0}else if(state==='dead'){dt*=ts}
if(state==='play'){speed=Math.min(62,speed+dt*.55)}else if(state==='dead'){speed=Math.max(0,speed-dt*40);deadT+=raw}else if(state!=='dead'){speed+=(14-speed)*Math.min(1,dt*2)}
const dz=speed*dt;dist+=dz;U.uD.value+=dz;U.uT.value=t;
if(state==='play'){score+=dz*.5;comboT-=dt;if(comboT<=0)combo=1}
// bike
const tx=lx(lane);const prev=bx;bx+=(tx-bx)*Math.min(1,dt*13);roll+=(clamp((prev-bx)*-6,-.5,.5)*1-roll)*Math.min(1,dt*10);
if(state==='dead'){bike.rotation.z+=dt*9;bike.rotation.x+=dt*4;bike.position.y+=dt*3}else{bike.position.y=Math.sin(t*3)*.05;bike.rotation.z=roll*.9;bike.rotation.y=(bx-tx)*.12}
bike.position.x=bx;
// world scroll
bl.forEach((b,i)=>{b.z+=dz;if(b.z-b.d/2>14){placeB(b,b.z-360);bSeed[i]=Math.random();bGeo.attributes.aSeed.needsUpdate=true}
bm.position.set(b.x,b.h/2,b.z);bm.scale.set(b.w,b.h,b.d);bm.updateMatrix();bMesh.setMatrixAt(i,bm.matrix)});bMesh.instanceMatrix.needsUpdate=true;
spawnZ+=dz;if(state==='play'||state==='title')while(spawnZ>-200&&state!=='title')row();
for(const o of obs){if(!o.userData.on)continue;o.position.z+=dz;if(o.position.z>14){o.userData.on=false;o.visible=false;continue}
if(state==='play'&&Math.abs(o.position.z)<1.7&&Math.abs(bx-o.position.x)<o.userData.w/2+.5)crash()}
for(const c of cells){if(!c.userData.on)continue;c.position.z+=dz;c.userData.m.rotation.y=t*3;c.userData.m.rotation.x=t*1.7;c.position.y=1.1+Math.sin(t*4+c.position.z)*.12;
if(c.position.z>14){c.userData.on=false;c.visible=false;continue}
if(state==='play'&&Math.abs(c.position.z)<1.5&&Math.abs(bx-c.position.x)<1.25){c.userData.on=false;c.visible=false;combo=Math.min(8,combo+1);comboT=3.2;score+=25*combo;fovK=1;burst(c.position.x,1.1,c.position.z,[.3,.95,1],14,6);tone(520+combo*70,.16,'sine',.18,1100+combo*90)}}
for(let i=0;i<NL;i++){lz[i]+=dz*1.9;if(lz[i]>12)lz[i]-=170;const[x,y]=lxy[i],o=i*6,L=2+speed*.09;lPos.set([x,y,lz[i]-L,x,y,lz[i]],o)}lg.attributes.position.needsUpdate=true;streaks.visible=speed>6;
for(let i=0;i<NP;i++){if(pLife[i]<=0){pPos[i*3+1]=-50;continue}pLife[i]-=dt*1.1;pVel[i*3+1]-=dt*9;pPos[i*3]+=pVel[i*3]*dt;pPos[i*3+1]+=pVel[i*3+1]*dt;pPos[i*3+2]+=pVel[i*3+2]*dt+dz*(state==='dead'?0:1);const k=Math.pow(.2,dt);pCol[i*3]*=k;pCol[i*3+1]*=k;pCol[i*3+2]*=k}pGeo.attributes.position.needsUpdate=true;pGeo.attributes.color.needsUpdate=true;
// camera
trauma=Math.max(0,trauma-dt*.9);const sh=reduce?0:trauma*trauma*.7;fovK=Math.max(0,fovK-dt*3);
const base=cam.aspect<.8?80:66;cam.fov=base+(speed-24)*.22+fovK*5;cam.updateProjectionMatrix();
if(state==='title'){const a=t*.35;cam.position.set(Math.sin(a)*4.5,1.9,5.8+Math.cos(a)*.6);cam.lookAt(0,1.9,-4)}
else{cam.position.set(bx*.55+Math.sin(t*61)*sh,3.1+Math.sin(t*53)*sh*.8,7.4);cam.lookAt(bx*.3,1.4,-14)}
sky.position.copy(cam.position);
if(engG){engG.gain.value=state==='play'?.07:0;eng.frequency.value=48+speed*2.3}
if(state==='dead'&&deadT>1.3)over();
flash=Math.max(0,flash-dt*3.2);el.flash.style.opacity=flash*.55;
if(state==='play'){el.sc.textContent=Math.floor(score);el.kmh.textContent=Math.round(speed*4);el.cx.textContent='x'+combo;el.pips.forEach((p,i)=>p.classList.toggle('on',i<combo))}
R.render(S,cam)}
frame();
window.__run={begin,steer,state:()=>state,score:()=>score,set:(k,v)=>{if(k==='lane')lane=v}};
