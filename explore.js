// © 2026 Huba Rahman. All rights reserved. Do not copy, reuse or sell.
// Explore mode for the 3D scenes: walk or swim around yourself.
// Desktop: click the scene to capture the mouse, move with W A S D (Space up and Shift down when swimming).
// Phone: left stick moves, drag anywhere else to look.
import * as THREE from 'three';
export function makeExplorer({camera,canvas,ctl,bar,ground,bounds,eye=1.7,fly=false,speed=5,limits,onChange}){
  const S={on:false,yaw:0,pitch:0,vx:0,vy:0,vz:0,keys:{},jx:0,jz:0};
  const btn=document.createElement('button');btn.id='bExplore';
  btn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2"/><path d="M12 8v6M8 10l4-2 4 2M9 21l3-7 3 7"/></svg><span>Explore</span>';
  bar.insertBefore(btn,bar.firstChild);
  const joy=document.createElement('div');joy.id='joy';joy.hidden=true;joy.innerHTML='<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="2"><circle cx="50" cy="50" r="46" stroke-opacity=".55"/><circle cx="50" cy="50" r="33" stroke-opacity=".25" stroke-dasharray="3 6"/></svg><i></i>';document.body.appendChild(joy);
  const tip=document.createElement('div');tip.id='etip';tip.hidden=true;document.body.appendChild(tip);
  const knob=joy.querySelector('i');
  const eul=new THREE.Euler(0,0,0,'YXZ'),fwd=new THREE.Vector3(),rgt=new THREE.Vector3();
  function applyLook(){eul.set(S.pitch,S.yaw,0);camera.quaternion.setFromEuler(eul);}
  function enter(){
    S.on=true;ctl.enabled=false;ctl.autoRotate=false;btn.classList.add('on');
    const d=new THREE.Vector3();camera.getWorldDirection(d);S.yaw=Math.atan2(-d.x,-d.z);S.pitch=0;
    if(!fly){camera.position.set(Math.min(bounds,4),ground(4,6)+eye,6);S.yaw=Math.atan2(-(0-camera.position.x),-(0-camera.position.z));}
    applyLook();joy.hidden=!matchMedia('(pointer:coarse)').matches;tip.hidden=false;
    tip.textContent=matchMedia('(pointer:coarse)').matches?'Stick to move, drag to look':'Click the scene, then W A S D to move'+(fly?', Space up, Shift down':'')+'. Esc to stop.';
    clearTimeout(S.tt);S.tt=setTimeout(()=>tip.hidden=true,6000);onChange&&onChange(true);
  }
  function leave(){
    S.on=false;ctl.enabled=true;btn.classList.remove('on');joy.hidden=true;tip.hidden=true;if(document.pointerLockElement)document.exitPointerLock();
    const d=new THREE.Vector3();camera.getWorldDirection(d);ctl.target.copy(camera.position).addScaledVector(d,fly?7:6);ctl.update();onChange&&onChange(false);
  }
  btn.onclick=()=>S.on?leave():enter();
  addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='escape'&&S.on&&!document.pointerLockElement){leave();return;}if(!S.on)return;if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','shift','e','q'].includes(k)){S.keys[k]=1;if(k===' ')e.preventDefault();}});
  addEventListener('keyup',e=>{delete S.keys[e.key.toLowerCase()];});
  // mouse look: pointer lock on desktop, drag on touch
  canvas.addEventListener('click',()=>{if(S.on&&!matchMedia('(pointer:coarse)').matches&&canvas.requestPointerLock)canvas.requestPointerLock();});
  addEventListener('mousemove',e=>{if(S.on&&document.pointerLockElement===canvas){S.yaw-=e.movementX*.0023;S.pitch=Math.max(-1.45,Math.min(1.45,S.pitch-e.movementY*.0023));applyLook();}});
  let lp=null,jid=null;
  canvas.addEventListener('pointerdown',e=>{if(S.on&&e.pointerType!=='mouse')lp={id:e.pointerId,x:e.clientX,y:e.clientY};});
  canvas.addEventListener('pointermove',e=>{if(S.on&&lp&&e.pointerId===lp.id){S.yaw-=(e.clientX-lp.x)*.005;S.pitch=Math.max(-1.45,Math.min(1.45,S.pitch-(e.clientY-lp.y)*.005));lp.x=e.clientX;lp.y=e.clientY;applyLook();}});
  const lend=e=>{if(lp&&e.pointerId===lp.id)lp=null;};canvas.addEventListener('pointerup',lend);canvas.addEventListener('pointercancel',lend);
  const setJ=e=>{const r=joy.getBoundingClientRect();let dx=(e.clientX-(r.left+r.width/2))/(r.width/2),dz=(e.clientY-(r.top+r.height/2))/(r.height/2);const l=Math.hypot(dx,dz);if(l>1){dx/=l;dz/=l;}S.jx=Math.abs(dx)<.12?0:dx;S.jz=Math.abs(dz)<.12?0:dz;knob.style.transform='translate('+dx*34+'px,'+dz*34+'px)';};
  joy.addEventListener('pointerdown',e=>{jid=e.pointerId;joy.setPointerCapture(jid);setJ(e);e.stopPropagation();});
  joy.addEventListener('pointermove',e=>{if(e.pointerId===jid)setJ(e);});
  const jend=e=>{if(e.pointerId!==jid)return;jid=null;S.jx=S.jz=0;knob.style.transform='';};joy.addEventListener('pointerup',jend);joy.addEventListener('pointercancel',jend);
  function update(dt){
    if(!S.on)return false;
    const K=S.keys;let ix=S.jx+((K.d||K.arrowright)?1:0)-((K.a||K.arrowleft)?1:0),iz=S.jz+((K.s||K.arrowdown)?1:0)-((K.w||K.arrowup)?1:0),iy=((K[' ']||K.e)?1:0)-((K.shift||K.q)?1:0);
    if(K.arrowleft||K.arrowright){S.yaw-=((K.arrowright?1:0)-(K.arrowleft?1:0))*0;}
    const l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l;}
    camera.getWorldDirection(fwd);if(!fly){fwd.y=0;fwd.normalize();}rgt.crossVectors(fwd,camera.up).normalize();
    const sp=speed*(K.shift&&!fly?1.8:1),k=Math.min(1,dt*6);
    const tx=(rgt.x*ix-fwd.x*iz)*sp,ty=fly?(-fwd.y*iz)*sp+iy*sp*.7:0,tz=(rgt.z*ix-fwd.z*iz)*sp;
    S.vx+=(tx-S.vx)*k;S.vy+=(ty-S.vy)*k;S.vz+=(tz-S.vz)*k;
    const p=camera.position;p.x+=S.vx*dt;p.y+=S.vy*dt;p.z+=S.vz*dt;
    const r=Math.hypot(p.x,p.z);if(r>bounds){p.x*=bounds/r;p.z*=bounds/r;}
    if(fly){const g=ground(p.x,p.z)+.7;p.y=Math.max(g,Math.min(limits?limits[1]:13,p.y));}
    else{const g=ground(p.x,p.z)+eye+Math.abs(Math.sin(performance.now()*.009))*.07*Math.min(1,Math.hypot(S.vx,S.vz)/speed);p.y+=(g-p.y)*Math.min(1,dt*14);}
    return true;
  }
  return {S,update,get on(){return S.on;}};
}
