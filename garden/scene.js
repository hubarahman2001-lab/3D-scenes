// © 2026 Huba Rahman. All rights reserved. Do not copy, reuse or sell.
// Garden: a misty pond at dawn. Mirror-water pond, weeping willows, broadleaf trees, reeds, wildflower banks.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {makeExplorer} from '../explore.js';

const $=s=>document.querySelector(s);
const canvas=$('#c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
renderer.toneMapping=THREE.NeutralToneMapping;
const scene=new THREE.Scene();
scene.fog=new THREE.FogExp2(0xe9d4de,.03);
const camera=new THREE.PerspectiveCamera(48,1,.1,400);
camera.position.set(2,2.7,15.5);
const ctl=new OrbitControls(camera,canvas);
ctl.target.set(-1,2.3,-6);ctl.enableDamping=true;ctl.dampingFactor=.06;ctl.enablePan=false;
ctl.minDistance=2;ctl.maxDistance=30;ctl.minPolarAngle=.7;ctl.maxPolarAngle=1.62;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const R=rng(11),rr=(a,b)=>a+(b-a)*R();
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
const C=h=>new THREE.Color(h);

// ---------- land: height of the ground, pond basin at the middle ----------
const PCX=0,PCZ=-3,PRX=15,PRZ=8;
const nz=(x,z)=>Math.sin(x*.31+1.7)*Math.cos(z*.27)+Math.sin(x*.13-z*.19)*1.2+Math.sin(x*.7+z*.9)*.25;
const pondD=(x,z)=>{const a=Math.atan2(z-PCZ,x-PCX);const w=1+.07*Math.sin(a*3+1)+.05*Math.sin(a*5+2);return Math.hypot((x-PCX)/PRX,(z-PCZ)/PRZ)/w;};
function Hraw(x,z){const d=pondD(x,z);const bank=sm(.78,1.12,d);const far=sm(-6,-18,z)*1.5;const side=sm(14,30,Math.abs(x))*1.2;
  return -1.3*(1-bank)+bank*(.1+.18*nz(x,z)+.5*sm(1,1.8,d))+far+side*.6;}
const Hg=(x,z)=>Math.max(-.2,Hraw(x,z));
const inWater=(x,z)=>Hraw(x,z)<-.02;
const RAD=34;

// ---------- sky ----------
const U={uTime:{value:0},uGust:{value:0},uSun:{value:new THREE.Vector3(-.4,.3,-1).normalize()}};
const sky=new THREE.Mesh(new THREE.SphereGeometry(300,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{top:{value:C(0x9d92bb)},bot:{value:C(0xf3d6da)},sc:{value:C(0xffe2d2)},sd:U.uSun},
  vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 vP;uniform vec3 top,bot,sc,sd;
   float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
   void main(){float y=vP.y;float t=pow(clamp(y,0.,1.),.55);vec3 c=mix(bot,top,t);
    float cl=n(vP.xz/(y+.35)*2.2)*.6+n(vP.xz/(y+.35)*5.)*.3;c=mix(c,mix(bot,vec3(1.),.35),smoothstep(.45,.95,cl)*smoothstep(.0,.25,y)*.25);
    float s=max(dot(vP,normalize(sd)),0.);c+=sc*(pow(s,6.)*.35+pow(s,60.)*.8+pow(s,600.)*1.5);
    c=mix(c,bot,smoothstep(.12,-.02,y)*.9);gl_FragColor=vec4(c,1.);}`}));
scene.add(sky);
const sun=new THREE.DirectionalLight(0xffe2d2,1.7);scene.add(sun);
const hemi=new THREE.HemisphereLight(0xeadbea,0x59694a,1.05);scene.add(hemi);

// ---------- textures drawn in code ----------
const mk=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');f(x,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;};
const strandTex=mk(64,256,(x,w,h)=>{x.lineCap='round';
  for(let k=0;k<3;k++){const ox=w/2+(k-1)*9;x.strokeStyle=k==1?'#5d6f2a':'#6f8232';x.lineWidth=1.4;x.beginPath();x.moveTo(ox,0);x.bezierCurveTo(ox+6,h*.3,ox-6,h*.6,ox+2,h);x.stroke();
   for(let y=8;y<h;y+=5){const sx=ox+Math.sin(y*.03+k)*4,side=(y/5+k)%2?1:-1,L=rr(10,19),c=['#a9c35a','#8fae45','#b9cf6a','#7a9a3a','#c6d77a'][(R()*5)|0];
    x.fillStyle=c;x.beginPath();x.ellipse(sx+side*L*.5,y,L*.5,1.7,side*.35,0,6.3);x.fill();}}});
const blobTex=mk(256,256,(x,w,h)=>{x.clearRect(0,0,w,h);
  for(let i=0;i<340;i++){const a=R()*6.283,r=Math.sqrt(R())*112,px=w/2+Math.cos(a)*r,py=h/2+Math.sin(a)*r*.86,up=1-py/h,L=rr(9,18);
   const g=Math.floor(70+up*60+R()*40);x.fillStyle=`rgb(${Math.floor(g*.62)},${g+25},${Math.floor(g*.38)})`;x.save();x.translate(px,py);x.rotate(R()*6.28);x.beginPath();x.ellipse(0,0,L,L*.45,0,0,6.3);x.fill();x.restore();}});
const grassTex=mk(128,256,(x,w,h)=>{x.lineCap='round';
  for(let i=0;i<13;i++){const bx=w*.5+rr(-18,18),tipx=bx+rr(-46,46),th=rr(.35,.97)*h,c=['#6e9145','#85a850','#a3b563','#bdbb72','#5f8640'][(R()*5)|0];
   x.fillStyle=c;x.beginPath();x.moveTo(bx-3,h);x.quadraticCurveTo(bx+rr(-10,10),h-th*.55,tipx,h-th);x.quadraticCurveTo(bx+rr(-8,8),h-th*.5,bx+3,h);x.fill();}});
const plumeTex=mk(128,256,(x,w,h)=>{x.lineCap='round';
  for(let k=0;k<2;k++){const bx=w/2+(k?20:-12),tip=bx+rr(-18,18),top=h*(k?.12:.04);x.strokeStyle='#8a8a52';x.lineWidth=2;x.beginPath();x.moveTo(bx,h);x.quadraticCurveTo(bx+rr(-6,6),h*.5,tip,top+h*.35);x.stroke();
   for(let i=0;i<230;i++){const t=R(),py=top+t*h*.38,spread=Math.sin(t*3.14)*22+4,px=tip+rr(-spread,spread),L=rr(9,26);
    x.strokeStyle=['#efe3cf','#f6ecde','#d8c4b4','#e8d3cf','#c9b8a0'][(R()*5)|0];x.globalAlpha=rr(.45,.95);x.lineWidth=rr(.8,1.8);x.beginPath();x.moveTo(px,py+L);x.lineTo(px+rr(-3,3),py);x.stroke();}x.globalAlpha=1;}
  for(let i=0;i<7;i++){const bx=w*.5+rr(-30,30);x.strokeStyle='#6f8a46';x.lineWidth=2.4;x.beginPath();x.moveTo(bx,h);x.quadraticCurveTo(bx+rr(-20,20),h*.6,bx+rr(-40,40),h*rr(.42,.7));x.stroke();}});
const bloomTex=(cols,spike)=>mk(128,128,(x,w,h)=>{x.lineCap='round';
  for(let i=0;i<9;i++){const bx=w*.5+rr(-34,34),top=h*rr(.14,.5),lean=rr(-10,10);x.strokeStyle='#5f7d3c';x.lineWidth=1.6;x.beginPath();x.moveTo(bx,h);x.quadraticCurveTo(bx+lean*.5,h*.6,bx+lean,top);x.stroke();
   x.fillStyle='#6a8c40';x.beginPath();x.ellipse(bx+lean*.2,h*.82,9,2.4,-.5,0,6.3);x.fill();
   const c=cols[(R()*cols.length)|0];
   if(spike){for(let j=0;j<10;j++){x.fillStyle=c;x.globalAlpha=.9;x.beginPath();x.arc(bx+lean+rr(-3,3),top+j*4.2,rr(2.6,4.2),0,6.3);x.fill();}x.globalAlpha=1;}
   else{for(let j=0;j<8;j++){const a=j/8*6.28;x.fillStyle=c;x.beginPath();x.ellipse(bx+lean+Math.cos(a)*6,top+Math.sin(a)*6,5.5,2.8,a,0,6.3);x.fill();}x.fillStyle='#d8a838';x.beginPath();x.arc(bx+lean,top,3.4,0,6.3);x.fill();}}});
const mistTex=mk(128,128,(x,w,h)=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.5,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);});
const shaftTex=mk(32,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,w,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h);
  const v=x.createLinearGradient(0,0,0,h);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(.25,'rgba(0,0,0,.0)');v.addColorStop(1,'rgba(0,0,0,.9)');x.globalCompositeOperation='destination-out';x.fillStyle=v;x.fillRect(0,0,w,h);});
const dotTex=mk(64,64,(x)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,250,200,1)');g.addColorStop(.3,'rgba(255,230,140,.55)');g.addColorStop(1,'rgba(255,220,120,0)');x.fillStyle=g;x.fillRect(0,0,64,64);});

// sway: top-hung strands bend at the bottom, standing plants bend at the top
function swayMat(map,{mode,amp,alpha=.5,color=0xffffff,fog=true}){
  const m=new THREE.MeshLambertMaterial({map,color,side:THREE.DoubleSide,alphaTest:alpha,fog});
  m.onBeforeCompile=sh=>{sh.uniforms.uTime=U.uTime;sh.uniforms.uGust=U.uGust;
    sh.vertexShader='uniform float uTime;uniform float uGust;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     float bf=${mode?'uv.y':'1.0-uv.y'};
     #ifdef USE_INSTANCING
      float ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.5;
     #else
      float ph=0.;
     #endif
     float w=1.+uGust*2.6;
     transformed.x+=sin(uTime*1.25+ph+position.y*.6)*bf*bf*${amp.toFixed(3)}*w;
     transformed.z+=cos(uTime*1.05+ph*1.3)*bf*bf*${(amp*.6).toFixed(3)}*w;`);};
  return m;}
const quadGeo=(w,h,cross=true)=>{const a=new THREE.PlaneGeometry(w,h);a.translate(0,h/2,0);if(!cross)return a;const b=a.clone();b.rotateY(Math.PI/2);return mergeGeometries([a,b]);};
const dummy=new THREE.Object3D();
const place=(mesh,i,x,y,z,s,ry=0,sy=1)=>{dummy.position.set(x,y,z);dummy.rotation.set(0,ry,0);dummy.scale.set(s,s*sy,s);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);};

// ---------- ground ----------
const ground=(()=>{const N=170,g=new THREE.PlaneGeometry(2*RAD+30,2*RAD+30,N,N);g.rotateX(-Math.PI/2);const p=g.attributes.position,col=new Float32Array(p.count*3);
  const mud=C(0x6b5a45),gr1=C(0x6b8541),gr2=C(0x93a455),dry=C(0xa09a62),t=new THREE.Color();
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=Hraw(x,z);p.setY(i,h);
    const near=sm(.1,-.1,h),k=.5+.5*Math.sin(x*.9)*Math.sin(z*.8)+.25*nz(x*2,z*2);
    t.copy(gr1).lerp(gr2,Math.min(1,Math.max(0,k*.8))).lerp(dry,sm(.9,1.6,pondD(x,z))*.2).lerp(mud,near);col.set([t.r,t.g,t.b],i*3);}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();
  const tl=new THREE.TextureLoader(),lt=(f,srgb)=>{const t=tl.load('textures/'+f+'.jpg');t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(46,46);t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;};
  // Real ground texture (ambientCG Ground037, CC0) under the painted vertex colours, so the banks show soil, moss and leaf litter up close.
  const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,map:lt('ground_detail',true),normalMap:lt('ground_normal',false)}));scene.add(m);return m;})();

// ---------- the pond: a real mirror with ripples, fresnel and a sun glint ----------
const WU={uTime:U.uTime,uSun:U.uSun,uDeep:{value:C(0x5a5870)},uFog:{value:C(0xe9d4de)},uDens:{value:.03},uSky:{value:C(0xf3d6da)},uSC:{value:C(0xffe2d2)},uRip:{value:Array.from({length:6},()=>new THREE.Vector4(0,0,-99,0))}};
const waterShader={name:'PondWater',uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null},...WU},
  vertexShader:'uniform mat4 textureMatrix;varying vec4 vUv;varying vec3 vW;void main(){vUv=textureMatrix*vec4(position,1.);vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D tDiffuse;uniform float uTime;uniform vec3 uSun,uDeep,uFog,uSky,uSC;uniform float uDens;uniform vec4 uRip[6];varying vec4 vUv;varying vec3 vW;
   void main(){vec2 p=vW.xz;
    float a=sin(p.x*1.7+uTime*.9)*.5+sin(p.y*2.3-uTime*.7)*.5+sin((p.x+p.y)*3.1+uTime*1.3)*.35+sin((p.x-p.y)*5.3-uTime*1.9)*.18;
    float b=cos(p.x*2.1-uTime*.8)*.5+cos(p.y*1.5+uTime*.6)*.5+cos((p.x-p.y)*2.7+uTime*1.1)*.35+cos((p.x+p.y)*4.9+uTime*1.7)*.18;
    vec2 g=vec2(a,b)*.016;
    for(int i=0;i<6;i++){vec4 r=uRip[i];float age=uTime-r.z;if(age>0.&&age<4.){vec2 d=p-r.xy;float L=length(d);float ring=sin((L-age*1.6)*14.)*exp(-pow((L-age*1.6)*2.2,2.))*(1.-age/4.)*r.w;g+=normalize(d+1e-4)*ring*.06;}}
    vec3 n=normalize(vec3(-g.x,1.,-g.y));vec3 V=normalize(cameraPosition-vW);
    float fr=pow(1.-max(dot(V,n),0.),3.)*.75+.22;
    vec2 uv=vUv.xy/vUv.w+g*vec2(.9,.6);vec3 refl=texture2D(tDiffuse,uv).rgb;
    vec3 col=mix(uDeep,refl,fr+.1);
    vec3 R=reflect(-V,n);float sg=max(dot(R,normalize(uSun)),0.);col+=uSC*(pow(sg,40.)*.5+pow(sg,400.)*2.2);
    float dist=length(cameraPosition-vW);float f=1.-exp(-uDens*uDens*dist*dist);col=mix(col,uFog,clamp(f,0.,1.));
    gl_FragColor=vec4(col,1.);}`};
const water=new Reflector(new THREE.PlaneGeometry(2*RAD+30,2*RAD+30),{shader:waterShader,textureWidth:Math.floor(innerWidth*.6),textureHeight:Math.floor(innerHeight*.6),clipBias:.003});
Object.keys(WU).forEach(k=>{water.material.uniforms[k]=WU[k];});
water.rotation.x=-Math.PI/2;water.position.y=0;scene.add(water);
const ripple=(x,z,amp=1)=>{const a=WU.uRip.value;let k=0,o=1e9;a.forEach((v,i)=>{if(v.z<o){o=v.z;k=i;}});a[k].set(x,z,U.uTime.value,amp);};

// ---------- trees ----------
const treeMat=(c)=>swayMat(blobTex,{mode:1,amp:.05,alpha:.45,color:c});
const trunkMat=new THREE.MeshLambertMaterial({color:0x4a3f33});
function trunk(pts,r0,r1){const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));const g=new THREE.TubeGeometry(curve,14,1,7,false);const p=g.attributes.position;
  const c=curve.getPoints(14);for(let i=0;i<p.count;i++){const seg=Math.floor(i/8),t=Math.min(1,seg/14),ctr=curve.getPoint(Math.min(1,seg/14));const rad=r0+(r1-r0)*t;p.setXYZ(i,ctr.x+(p.getX(i)-ctr.x)*rad,ctr.y+(p.getY(i)-ctr.y)*rad,ctr.z+(p.getZ(i)-ctr.z)*rad);}
  g.computeVertexNormals();return g;}
const trunkGeos=[];
const willowSpots=[[-11,-9,1.3],[-7.5,-12.5,1.15],[-15,-5,1.2],[-3.4,-14.5,.95]];
const strandN=willowSpots.length*95;
const strandMesh=new THREE.InstancedMesh(quadGeo(.9,1,false),swayMat(strandTex,{mode:0,amp:.55,alpha:.35}),strandN);
const willowBlob=new THREE.InstancedMesh(quadGeo(3.2,3.2,false),treeMat(0xa8c060),willowSpots.length*60);
let si=0,wb=0;
willowSpots.forEach(([x,z,s],wi)=>{const gy=Hg(x,z);const lean=rr(-.6,.6);
  trunkGeos.push(trunk([[x,gy-.3,z],[x+lean*.4,gy+1.6*s,z],[x+lean,gy+3.4*s,z+.2],[x+lean*1.4,gy+5*s,z]],.5*s,.18*s));
  const arms=7;for(let a=0;a<arms;a++){const ang=a/arms*6.28+rr(-.3,.3),len=rr(2.4,4.1)*s,bx=x+lean*1.2,by=gy+rr(4,5.2)*s,bz=z;
    const ex=bx+Math.cos(ang)*len,ez=bz+Math.sin(ang)*len,ey=by+rr(.2,1.2)*s;
    trunkGeos.push(trunk([[bx,by-.3,bz],[(bx+ex)/2,by+.7*s,(bz+ez)/2],[ex,ey,ez]],.13*s,.04*s));
    for(let k=0;k<13&&si<strandN;k++){const t=.25+k/13*.75,px=bx+(ex-bx)*t,pz=bz+(ez-bz)*t,py=by+Math.sin(t*3.14)*.7*s+(ey-by)*t;
      const h=rr(3.4,5.6)*s;si++;
      dummy.scale.set(rr(.8,1.3),h,1);dummy.position.set(px+rr(-.3,.3),py-h,pz+rr(-.3,.3));dummy.rotation.set(0,rr(0,6.28),0);dummy.updateMatrix();strandMesh.setMatrixAt(si-1,dummy.matrix);}}
  for(let k=0;k<60;k++){const a=R()*6.28,r=rr(0,2.2)*s;dummy.position.set(x+lean*1.2+Math.cos(a)*r,gy+rr(4.6,6.2)*s,z+Math.sin(a)*r);dummy.rotation.set(0,R()*6.28,0);dummy.scale.setScalar(rr(.9,1.5)*s);dummy.updateMatrix();willowBlob.setMatrixAt(wb++,dummy.matrix);}});
strandMesh.count=si;scene.add(strandMesh);willowBlob.count=wb;scene.add(willowBlob);

const bigSpots=[[12,-8,1.2],[16.5,-12,1.35],[9,-15,1.1],[21,-6,1.0],[-20,-14,1.3]];
const bigBlob=new THREE.InstancedMesh(quadGeo(4.4,4.4,false),treeMat(0xffffff),bigSpots.length*95);
let bb=0;const cc=new THREE.Color();
bigSpots.forEach(([x,z,s])=>{const gy=Hg(x,z),lean=rr(-.8,.8);
  trunkGeos.push(trunk([[x,gy-.3,z],[x+lean*.3,gy+2.4*s,z],[x+lean,gy+5*s,z],[x+lean*1.4,gy+7.2*s,z+.3]],.62*s,.2*s));
  for(let k=0;k<95;k++){const a=R()*6.28,u=R(),r=rr(0,5.4)*s,y=gy+(4.4+u*6.4)*s;dummy.position.set(x+lean+Math.cos(a)*r*(1-u*.5),y,z+Math.sin(a)*r*(1-u*.5));dummy.rotation.set(0,R()*6.28,0);dummy.scale.setScalar(rr(1,1.7)*s);dummy.updateMatrix();bigBlob.setMatrixAt(bb,dummy.matrix);
    cc.set(['#5d7a3a','#6f8b45','#7e9a4c','#4f6e35','#8aa456'][(R()*5)|0]);bigBlob.setColorAt(bb,cc);bb++;}});
bigBlob.instanceColor.needsUpdate=true;scene.add(bigBlob);
const trunks=new THREE.Mesh(mergeGeometries(trunkGeos),trunkMat);scene.add(trunks);
// a hazy line of far trees
const farBlob=new THREE.InstancedMesh(quadGeo(14,10,false),new THREE.MeshLambertMaterial({map:blobTex,alphaTest:.4,color:0x8a9a78,side:THREE.DoubleSide}),46);
for(let i=0;i<46;i++){const x=-95+i*4.4+rr(-2,2),z=-62-rr(0,16);dummy.position.set(x,Hg(x,z)+rr(1,4),z);dummy.rotation.set(0,0,0);dummy.scale.set(rr(.8,1.4),rr(.8,1.5),1);dummy.updateMatrix();farBlob.setMatrixAt(i,dummy.matrix);}
scene.add(farBlob);

// ---------- grasses, reeds, wildflowers ----------
const corr=(x,z)=>z>3.2&&z<17&&Math.abs(x-1)<7.5;
function scatter(n,test,f){let c=0,tries=0;while(c<n&&tries<n*40){tries++;const x=rr(-RAD,RAD),z=rr(-RAD+4,RAD+10);if(Math.hypot(x-2,z-15.5)>5&&!(corr(x,z)&&!scatter.low)&&test(x,z)){f(x,z,c++);}}return c;}
const grassM=new THREE.InstancedMesh(quadGeo(1.5,1.35),swayMat(grassTex,{mode:1,amp:.16,alpha:.5}),9000);
const gN=(scatter.low=true,0)+scatter(9000,(x,z)=>!inWater(x,z)&&Hraw(x,z)>.04,(x,z,i)=>{const s=rr(.55,1.15)*(corr(x,z)?.45:1);place(grassM,i,x,Hg(x,z)-.03,z,s,R()*6.28,rr(.8,1.3));});

scatter.low=false;grassM.count=gN;scene.add(grassM);
const plumeM=new THREE.InstancedMesh(quadGeo(1.5,2.5),swayMat(plumeTex,{mode:1,amp:.3,alpha:.4}),420);
const pN=scatter(420,(x,z)=>{const d=pondD(x,z);return !inWater(x,z)&&((d>.95&&d<1.25)||(z>6&&x>5));},(x,z,i)=>{place(plumeM,i,x,Hg(x,z)-.05,z,rr(.7,1.5),R()*6.28,rr(.85,1.4));});
plumeM.count=pN;scene.add(plumeM);
const reedM=new THREE.InstancedMesh(quadGeo(1.1,2.6),swayMat(grassTex,{mode:1,amp:.2,alpha:.5,color:0xc6c487}),260);
const rN=scatter(260,(x,z)=>{const d=pondD(x,z);return d>.86&&d<1.02;},(x,z,i)=>place(reedM,i,x,-.12,z,rr(.9,1.6),R()*6.28,rr(.9,1.5)));
reedM.count=rN;scene.add(reedM);
const BLOOMS=[
 {tex:bloomTex(['#9b5cc2','#b36ad8','#7d49b0'],true),cap:900},
 {tex:bloomTex(['#e0679d','#ee86b4','#c94b87'],false),cap:620},
 {tex:bloomTex(['#f4efe4','#ffffff','#efe3d2'],false),cap:620},
 {tex:bloomTex(['#e9b948','#f0cb62','#d89a38'],true),cap:520}];
BLOOMS.forEach((B,bi)=>{B.mesh=new THREE.InstancedMesh(quadGeo(1.25,1.25),swayMat(B.tex,{mode:1,amp:.1,alpha:.4}),B.cap);B.items=[];B.n=0;
  const want=[560,360,260,260][bi];
  scatter.low=true;scatter(want,(x,z)=>{const d=pondD(x,z);const patch=Math.sin(x*.4+bi*2)*Math.sin(z*.35+bi);return !inWater(x,z)&&d>.95&&d<2.3&&patch>-.2+bi*.08&&Math.hypot(x,z-14)>2;},(x,z)=>{const s=rr(.8,1.6)*(corr(x,z)?.5:1);place(B.mesh,B.n,x,Hg(x,z)-.03,z,s,R()*6.28,rr(.9,1.4));B.n++;});
  B.mesh.count=B.n;scene.add(B.mesh);scatter.low=false;});

// ---------- lily pads and ducks ----------
const padM=new THREE.InstancedMesh(new THREE.CircleGeometry(1,16,.3,5.7).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({color:0x5e7d3d,side:THREE.DoubleSide}),30);
for(let i=0;i<30;i++){let x,z;do{x=rr(-12,12);z=rr(-9,3);}while(pondD(x,z)>.85||pondD(x,z)<.2&&false);dummy.position.set(x,.03,z);dummy.rotation.set(0,R()*6.28,0);dummy.scale.setScalar(rr(.3,.6));dummy.updateMatrix();padM.setMatrixAt(i,dummy.matrix);}
scene.add(padM);
const duckG=new THREE.SphereGeometry(.22,10,8);duckG.scale(1,.7,1.4);const duckM=new THREE.MeshLambertMaterial({color:0x6b5a4a});
const ducks=Array.from({length:5},(_,i)=>{const g=new THREE.Group();const b=new THREE.Mesh(duckG,duckM),h=new THREE.Mesh(new THREE.SphereGeometry(.11,8,6),new THREE.MeshLambertMaterial({color:0x2f5a4a}));h.position.set(0,.2,.25);g.add(b,h);scene.add(g);return {g,r:rr(3,9),ph:rr(0,6.28),sp:rr(.04,.09),cx:rr(-4,4),cz:-3+rr(-1.5,1.5)};});

// ---------- mist, light shafts, pollen ----------
const mists=Array.from({length:16},(_,i)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:mistTex,transparent:true,depthWrite:false,opacity:.3,color:0xffffff}));
  s.position.set(rr(-26,26),rr(.5,2.2),rr(-22,6));const k=rr(14,26);s.scale.set(k,k*.32,1);s.userData={sp:rr(.12,.35),by:s.position.y,ph:rr(0,6.28)};scene.add(s);return s;});
const shafts=Array.from({length:5},(_,i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(2.6,16),new THREE.MeshBasicMaterial({map:shaftTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.12,fog:false,side:THREE.DoubleSide,color:0xffe0d0}));
  m.position.set(-9+i*3.3+rr(-1,1),7,-9-rr(0,3));m.rotation.set(0,rr(-.4,.4),.45+rr(-.08,.08));scene.add(m);return m;});
const NP=130,pol={p:new Float32Array(NP*3),v:new Float32Array(NP)};
for(let i=0;i<NP;i++){pol.p.set([rr(-14,14),rr(.6,5),rr(-14,12)],i*3);pol.v[i]=rr(.05,.2);}
const polGeo=new THREE.BufferGeometry();polGeo.setAttribute('position',new THREE.BufferAttribute(pol.p,3));
const pollen=new THREE.Points(polGeo,new THREE.PointsMaterial({map:dotTex,size:.16,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.8}));scene.add(pollen);
const NF=70,ff={p:new Float32Array(NF*3),b:new Float32Array(NF*3),ph:new Float32Array(NF)};
for(let i=0;i<NF;i++){const x=rr(-16,16),z=rr(-14,10);ff.b.set([x,Math.max(Hg(x,z),0)+rr(.5,2.4),z],i*3);ff.ph[i]=rr(0,6.28);}
const flyGeo=new THREE.BufferGeometry();flyGeo.setAttribute('position',new THREE.BufferAttribute(ff.p,3));
const flies=new THREE.Points(flyGeo,new THREE.PointsMaterial({map:dotTex,size:.34,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));scene.add(flies);

// ---------- time of day ----------
const PRE={
 mist:{top:C(0x9d92bb),bot:C(0xf3d6da),sun:C(0xffe2d2),si:1.7,sd:[-.35,.16,-1],hs:C(0xeadbea),hg:C(0x59694a),hi:1.1,fog:C(0xe9d4de),dens:.021,deep:C(0x5f5a78),mist:.34,shaft:.14,fire:0,leaf:1},
 day:{top:C(0x4f9fe8),bot:C(0xcfe6f2),sun:C(0xfff4d6),si:2.6,sd:[.5,.8,-.6],hs:C(0xcfe6ff),hg:C(0x6a8f4a),hi:1.25,fog:C(0xcfe3ee),dens:.0095,deep:C(0x2d5d7a),mist:.07,shaft:.05,fire:0,leaf:1.12},
 golden:{top:C(0x7f78d8),bot:C(0xffc79a),sun:C(0xffa85a),si:3,sd:[-.8,.18,-.6],hs:C(0xffd9b8),hg:C(0x7a6a3a),hi:1.0,fog:C(0xffcba0),dens:.016,deep:C(0x7a5a60),mist:.2,shaft:.2,fire:0,leaf:1.05},
 dusk:{top:C(0x070b33),bot:C(0x5b3d86),sun:C(0xa9b8ff),si:.8,sd:[-.5,.35,-1],hs:C(0x6a7ad0),hg:C(0x1c2a3a),hi:.75,fog:C(0x3a3472),dens:.02,deep:C(0x161a40),mist:.16,shaft:.03,fire:1,leaf:.75}};
const cur={top:C(0),bot:C(0),sun:C(0),si:1,sd:new THREE.Vector3(),hs:C(0),hg:C(0),hi:1,fog:C(0),dens:.03,deep:C(0),mist:.3,shaft:.1,fire:0};
let target=PRE.mist;
const snap=()=>{cur.top.copy(target.top);cur.bot.copy(target.bot);cur.sun.copy(target.sun);cur.si=target.si;cur.sd.set(...target.sd);cur.hs.copy(target.hs);cur.hg.copy(target.hg);cur.hi=target.hi;cur.fog.copy(target.fog);cur.dens=target.dens;cur.deep.copy(target.deep);cur.mist=target.mist;cur.shaft=target.shaft;cur.fire=target.fire;};
function mixTo(k){const t=target;['top','bot','sun','hs','hg','fog','deep'].forEach(n=>cur[n].lerp(t[n],k));cur.sd.lerp(new THREE.Vector3(...t.sd),k);
  ['si','hi','dens','mist','shaft','fire'].forEach(n=>cur[n]+=(t[n]-cur[n])*k);
  const m=sky.material.uniforms;m.top.value.copy(cur.top);m.bot.value.copy(cur.bot);m.sc.value.copy(cur.sun);U.uSun.value.copy(cur.sd).normalize();
  sun.color.copy(cur.sun);sun.intensity=cur.si;sun.position.copy(U.uSun.value).multiplyScalar(40);hemi.color.copy(cur.hs);hemi.groundColor.copy(cur.hg);hemi.intensity=cur.hi;
  scene.fog.color.copy(cur.fog);scene.fog.density=cur.dens;WU.uFog.value.copy(cur.fog);WU.uDens.value=cur.dens;WU.uDeep.value.copy(cur.deep);WU.uSC.value.copy(cur.sun);
  mists.forEach(s=>{s.material.opacity=cur.mist;s.material.color.copy(cur.fog).lerp(new THREE.Color(1,1,1),.4);});shafts.forEach(s=>s.material.opacity=cur.shaft);flies.material.opacity=cur.fire;}
snap();mixTo(1);
document.querySelectorAll('#times button').forEach(b=>b.onclick=()=>{target=PRE[b.dataset.t];document.querySelectorAll('#times button').forEach(x=>x.classList.toggle('on',x===b));document.body.classList.toggle('dusk',b.dataset.t==='dusk');chime(b.dataset.t==='dusk'?3:b.dataset.t==='golden'?5:7);});

// ---------- sound ----------
let ac=null,soundOn=false;
function chime(i=0){if(!soundOn||!ac)return;const sc=[0,2,4,7,9,12,14,16];const f=392*Math.pow(2,sc[i%8]/12);
  [1,2.01].forEach((m,k)=>{const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=f*m;g.gain.setValueAtTime(.0001,ac.currentTime);g.gain.exponentialRampToValueAtTime(k?.025:.08,ac.currentTime+.02);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+1.3);o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+1.4);});}
$('#bSound').onclick=e=>{if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();soundOn=!soundOn;e.currentTarget.classList.toggle('on',soundOn);chime(2);};

// ---------- interaction: tap the grass to plant, tap the water for a ripple ----------
const ray=new THREE.Raycaster();let down=null;const planted=[];
function tapAt(cx,cy){
  ray.setFromCamera({x:cx/innerWidth*2-1,y:-(cy/innerHeight)*2+1},camera);
  const hw=ray.intersectObject(water)[0],hg=ray.intersectObject(ground)[0];
  if(hw&&(!hg||hw.distance<hg.distance+.01)&&inWater(hw.point.x,hw.point.z)){ripple(hw.point.x,hw.point.z);chime((R()*8)|0);return;}
  if(!hg)return;const {x,z}=hg.point;if(inWater(x,z)||Math.abs(x)>RAD||z>RAD)return;
  for(let k=0;k<(R()<.5?1:3);k++){const B=BLOOMS[(R()*4)|0];if(B.n>=B.cap)continue;const a=R()*6.28,d=k?rr(.3,.7):0,px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;if(inWater(px,pz))continue;
    const it={B,i:B.n++,x:px,y:Hg(px,pz)-.03,z:pz,s:rr(.9,1.6),r:R()*6.28,t0:U.uTime.value+k*.12};B.mesh.count=B.n;planted.push(it);}
  chime((R()*8)|0);}
canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY,performance.now()];});
canvas.addEventListener('pointerup',e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<7&&performance.now()-down[2]<450)tapAt(e.clientX,e.clientY);down=null;});
let gust=0;$('#bWind').onclick=()=>{gust=1;chime(1);};
let drift=!calm,dragging=false,dAng=0,dDir=1;ctl.addEventListener('start',()=>dragging=true);ctl.addEventListener('end',()=>dragging=false);
$('#bDrift').onclick=e=>{drift=!drift;e.currentTarget.classList.toggle('on',drift);};$('#bDrift').classList.toggle('on',drift);

const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.28,.7,.88));
function resize(){renderer.setSize(innerWidth,innerHeight,false);composer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<.8?66:48;camera.updateProjectionMatrix();
  const rt=water.getRenderTarget();rt.setSize(Math.floor(innerWidth*.6*renderer.getPixelRatio()),Math.floor(innerHeight*.6*renderer.getPixelRatio()));}
addEventListener('resize',resize);resize();
const ex=makeExplorer({camera,canvas,ctl,bar:$('#bar'),ground:Hg,bounds:RAD-4,eye:1.65,speed:3.2,onChange:on=>{$('#hint').textContent=on?'You are walking by the pond. Click the grass to plant a flower, the water for a ripple.':'Drag to look around. Tap the grass to plant a flower, the water for a ripple.';}});

// ---------- loop ----------
const clock=new THREE.Clock();const t00=performance.now()/1000;let paused=false;
function frame(){
  const dt=Math.min(.05,clock.getDelta()),T=performance.now()/1000-t00;U.uTime.value=T;
  gust=Math.max(0,gust-dt*.35);U.uGust.value=sm(0,.5,gust)*Math.min(1,gust*2.5);
  if(!ex.on){if(drift&&!dragging){const da=dt*.025*dDir;dAng+=da;if(Math.abs(dAng)>.5)dDir*=-1;const o=camera.position.clone().sub(ctl.target);o.applyAxisAngle(new THREE.Vector3(0,1,0),da);camera.position.copy(ctl.target).add(o);}ctl.update();}else ex.update(dt);
  mixTo(1-Math.exp(-dt*2.2));sky.position.copy(camera.position);
  planted.forEach(it=>{const a=Math.min(1,(U.uTime.value-it.t0)/1.2);if(a<0)return;const e=1-Math.pow(1-a,3);place(it.B.mesh,it.i,it.x,it.y,it.z,it.s*e,it.r,1.15);it.B.mesh.instanceMatrix.needsUpdate=true;if(a>=1)it.done=true;});
  for(let i=planted.length-1;i>=0;i--)if(planted[i].done&&(U.uTime.value-planted[i].t0)>1.3)planted.splice(i,1);
  mists.forEach(s=>{s.position.x+=s.userData.sp*dt;if(s.position.x>30)s.position.x=-30;s.position.y=s.userData.by+Math.sin(T*.2+s.userData.ph)*.2;});
  ducks.forEach(d=>{const a=T*d.sp+d.ph,x=d.cx+Math.cos(a)*d.r,z=d.cz+Math.sin(a)*d.r*.45;d.g.position.set(x,.08+Math.sin(T*1.7+d.ph)*.015,z);d.g.rotation.y=-a-Math.PI/2*(d.sp>0?1:-1)+Math.PI;if(Math.floor(T*.6+d.ph)!==d.last){d.last=Math.floor(T*.6+d.ph);}});
  const pp=pol.p;for(let i=0;i<NP;i++){pp[i*3]+=(pol.v[i]+Math.sin(T*.4+i)*.1)*dt;pp[i*3+1]+=Math.sin(T*.5+i*1.7)*.05*dt;if(pp[i*3]>15)pp[i*3]=-15;}polGeo.attributes.position.needsUpdate=true;
  const fp=ff.p;for(let i=0;i<NF;i++){fp[i*3]=ff.b[i*3]+Math.sin(T*.5+ff.ph[i])*.8;fp[i*3+1]=ff.b[i*3+1]+Math.sin(T*.8+ff.ph[i]*2)*.4;fp[i*3+2]=ff.b[i*3+2]+Math.cos(T*.45+ff.ph[i])*.8;}flyGeo.attributes.position.needsUpdate=true;
  composer.render();if(!paused)requestAnimationFrame(frame);
}
frame();
window.__garden={tap:tapAt,camera,ctl,pause:()=>{paused=true;},step:frame,ripple};
