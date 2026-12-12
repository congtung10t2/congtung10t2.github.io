// ================= MOVE EFFECTS (by type) =================
// ================= MOVE EFFECTS v2: glow, real lights, eased motion, screen shake =================
const FX_COL = { tackle:0xffffff, quick:0xffffff, bodyslam:0xffe0b0, thundershock:0xffe14d, thunderbolt:0xfff7b0,
  ember:0xff7a1a, firefang:0xff5a1a, bubble:0x9fe3ff, aquajet:0x6ec6ff, vinewhip:0x8ce05a, razorleaf:0x8ce05a,
  mud:0x8a5a2b, quake:0xc49a5a, hex:0xb06cff, drain:0x8a3fd0, arcane:0x9fb4ff };
// easing curves: smooth start/finish instead of linear motion
const EZ = {
  out: k => 1 - Math.pow(1 - k, 3),
  io:  k => k < .5 ? 4*k*k*k : 1 - Math.pow(-2*k + 2, 3) / 2,
};
let bFxLight = null;      // one point light in the battle scene, re-used by every move (no shader recompiles)
let shakeAmt = 0;         // camera shake strength, decays each frame
function shake(a){ shakeAmt = Math.max(shakeAmt, a); }
function fxJit(s){ return new THREE.Vector3((Math.random()-.5)*s, (Math.random()-.5)*s, (Math.random()-.5)*s); }
function fxRemove(parent, o){
  parent.remove(o);
  o.traverse(c=>{ if(c.geometry) c.geometry.dispose(); if(c.material) c.material.dispose(); });
}
function fxFlyer(parent, o, from, to, dur, delay, arc, spin){
  setTimeout(()=>{
    parent.add(o);
    tween(dur, k=>{
      const e = EZ.io(k);
      o.position.lerpVectors(from, to, e);
      o.position.y += Math.sin(k*Math.PI)*arc;
      o.rotation.x = k*spin; o.rotation.z = k*spin*.7;
    }, ()=> fxRemove(parent, o));
  }, delay);
}
// soft radial glow texture, made once
let _glowTex = null;
function glowTex(){
  if(_glowTex) return _glowTex;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const c = cv.getContext('2d');
  const g = c.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.2,'rgba(255,255,255,.7)');
  g.addColorStop(.55,'rgba(255,255,255,.15)'); g.addColorStop(1,'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0,0,128,128);
  _glowTex = new THREE.CanvasTexture(cv);
  return _glowTex;
}
// additive glowing sprite: reads as light, not a solid object
function glowSprite(parent, pos, color, size){
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTex(), color, transparent:true,
    depthWrite:false, blending:THREE.AdditiveBlending }));
  s.position.copy(pos); s.scale.setScalar(size);
  parent.add(s);
  return s;
}
// a short light pulse on the battle scene (color, peak intensity, world position, seconds)
function flashLight(color, peak, pos, dur){
  if(!bFxLight) return;
  bFxLight.color.setHex(color); bFxLight.position.copy(pos);
  tween(dur, k=>{ bFxLight.intensity = peak * (1 - EZ.out(k)); }, ()=>{ bFxLight.intensity = 0; });
}
// glowing sparks that burst outward and fade
function sparkBurst(parent, pos, color, n, spread, dur){
  for(let i=0;i<n;i++){
    const d = new THREE.Vector3(Math.random()-.5, Math.random()*.8 + .2, Math.random()-.5).normalize();
    const s = glowSprite(parent, pos, color, .18 + Math.random()*.2);
    const end = pos.clone().addScaledVector(d, spread*(.5 + Math.random()*.5));
    tween(dur*(.7 + Math.random()*.6), k=>{
      s.position.lerpVectors(pos, end, EZ.out(k));
      s.material.opacity = 1 - k;
    }, ()=> fxRemove(parent, s));
  }
}
// flat expanding ring on the ground, additive so it glows
function fxRing(parent, pos, col, maxR, dur){
  const m = new THREE.Mesh(new THREE.RingGeometry(.2,.32,48),
    new THREE.MeshBasicMaterial({ color:col, transparent:true, opacity:.9, side:THREE.DoubleSide,
      blending:THREE.AdditiveBlending, depthWrite:false }));
  m.rotation.x = -Math.PI/2;
  m.position.set(pos.x, .08, pos.z);
  parent.add(m);
  tween(dur, k=>{ m.scale.setScalar(.2 + EZ.out(k)*maxR); m.material.opacity = .9*(1-k); }, ()=> fxRemove(parent, m));
}
// jagged lightning bolt: glowing core + halo, flickers, then disappears
function fxBolt(parent, a, b, life){
  const segs = 10, pts = [a.clone()];
  for(let i=1;i<segs;i++) pts.push(a.clone().lerp(b, i/segs).add(fxJit(.9)));
  pts.push(b.clone());
  const g = new THREE.Group();
  const core = new THREE.MeshBasicMaterial({ color:0xffffff, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false });
  const halo = new THREE.MeshBasicMaterial({ color:0xffe14d, transparent:true, opacity:.45, blending:THREE.AdditiveBlending, depthWrite:false });
  for(let i=0;i<segs;i++){
    const d = pts[i+1].clone().sub(pts[i]), len = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0), d.clone().normalize());
    const mid = pts[i].clone().add(pts[i+1]).multiplyScalar(.5);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,len,5), core);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,len,6), halo);
    for(const m of [c,h]){ m.position.copy(mid); m.quaternion.copy(q); g.add(m); }
  }
  for(let i=0;i<pts.length;i+=3) g.add(glowSprite(g, pts[i], 0xffe14d, .9));
  parent.add(g);
  const t = setInterval(()=>{ g.visible = Math.random() > .2; }, 45);
  setTimeout(()=>{ clearInterval(t); fxRemove(parent, g); }, life);
}
// Thundershock: quick sparky zigzags flicker between the two
function fxSparks(parent, from, to, landed){
  for(let i=0;i<5;i++){
    setTimeout(()=>{
      fxBolt(parent, from.clone().add(fxJit(.8)), to.clone().add(fxJit(.6)), 130);
      flashLight(0xffe14d, 1.4, to, .18);
      sparkBurst(parent, to.clone().setY(1.1), 0xffe14d, 4, 1.2, .3);
    }, i*75);
  }
  shake(.08);
  setTimeout(landed, 380);
}
// Thunderbolt: a bolt crashes from the sky, flash, shockwave rings, camera shake
function fxThunder(parent, to, landed){
  const sky = to.clone().add(new THREE.Vector3(0,13,0));
  setTimeout(()=>{
    fxBolt(parent, sky, to, 320);
    fxBolt(parent, sky.clone().add(fxJit(2)), to.clone().add(fxJit(.6)), 280);
    flashLight(0xfff7b0, 6, to.clone().add(new THREE.Vector3(0,3,0)), .55);
    shake(.35);
    fxRing(parent, to.clone().setY(0), 0xffe14d, 7, .6);
    fxRing(parent, to.clone().setY(0), 0xffffff, 4, .4);
    sparkBurst(parent, to.clone().setY(1.2), 0xfff7b0, 14, 2.2, .5);
  }, 80);
  setTimeout(landed, 380);
}
// Ember: glowing embers arc up and drift down onto the target
function fxEmbers(parent, from, to, landed){
  for(let i=0;i<16;i++){
    setTimeout(()=>{
      const s = glowSprite(parent, from, i%2 ? 0xffb347 : 0xff5a1f, .35 + Math.random()*.25);
      const end = to.clone().add(fxJit(1.6));
      const mid = from.clone().lerp(end, .5); mid.y += 2.2 + Math.random();
      tween(.7, k=>{
        const a = 1 - k;
        s.position.set(
          a*a*from.x + 2*a*k*mid.x + k*k*end.x,
          a*a*from.y + 2*a*k*mid.y + k*k*end.y,
          a*a*from.z + 2*a*k*mid.z + k*k*end.z);
        s.material.opacity = k < .85 ? 1 : (1 - k) / .15;
      }, ()=>{ fxRemove(parent, s); sparkBurst(parent, end, 0xff8a3c, 5, 1.1, .3); });
    }, i*40);
  }
  setTimeout(()=> flashLight(0xff7a1a, 2.6, to, .5), 480);
  setTimeout(landed, 700);
}
// Fire Fang: two flaming crescent slashes with sparks
function fxFang(parent, to, landed){
  const slash = (delay, rotZ) => setTimeout(()=>{
    const arc = new THREE.Mesh(new THREE.TorusGeometry(1.1,.14,12,32,Math.PI*.9),
      new THREE.MeshBasicMaterial({ color:0xff6a2a, transparent:true, opacity:1, blending:THREE.AdditiveBlending, depthWrite:false }));
    arc.position.copy(to); arc.position.y += .2;
    arc.rotation.z = rotZ;
    parent.add(arc);
    tween(.4, k=>{ const e = EZ.out(k); arc.scale.setScalar(.4 + e*1.1); arc.rotation.z = rotZ + e; arc.material.opacity = 1-k; },
      ()=> fxRemove(parent, arc));
    sparkBurst(parent, to.clone().setY(1.2), 0xffa040, 6, 1.6, .4);
    flashLight(0xff5a1a, 2.4, to, .25);
    shake(.12);
  }, delay);
  slash(0, .6); slash(150, -.9);
  setTimeout(landed, 320);
}
// Bubble: glossy, shimmering bubbles float up around the target and pop
function fxBubbles(parent, to, landed){
  for(let i=0;i<12;i++){
    const b = new THREE.Mesh(new THREE.SphereGeometry(.18 + Math.random()*.2, 16, 16),
      new THREE.MeshPhongMaterial({ color:0xcff4ff, transparent:true, opacity:.55, shininess:120,
        specular:0xffffff, depthWrite:false }));
    const start = to.clone().add(new THREE.Vector3((Math.random()-.5)*2.4, -.9, (Math.random()-.5)*2.4));
    const end = start.clone().add(new THREE.Vector3((Math.random()-.5)*.5, 3.2 + Math.random()*1.2, (Math.random()-.5)*.5));
    const wob = Math.random()*6;
    setTimeout(()=>{
      parent.add(b);
      tween(1.0, k=>{
        b.position.lerpVectors(start, end, EZ.out(k));
        b.position.x += Math.sin(k*10 + wob) * .12;
        b.material.opacity = .55 * (k < .8 ? 1 : (1-k)/.2);
      }, ()=> fxRemove(parent, b));
    }, i*70);
  }
  setTimeout(()=> flashLight(0x9fe3ff, 1.6, to, .4), 300);
  setTimeout(()=> sparkBurst(parent, to.clone().setY(1.2), 0x9fe3ff, 8, 1.4, .4), 500);
  setTimeout(landed, 560);
}
// Aqua Jet: a water column shoots in, foam bursts on the target
function fxJet(parent, from, to, landed){
  const d = to.clone().sub(from), len = d.length();
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(.18,.42,len,16,1,true),
    new THREE.MeshPhongMaterial({ color:0x6ec6ff, transparent:true, opacity:0, shininess:100,
      depthWrite:false, side:THREE.DoubleSide }));
  jet.position.copy(from).add(to).multiplyScalar(.5);
  jet.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), d.clone().normalize());
  parent.add(jet);
  tween(.22, k=>{ const e = EZ.out(k); jet.material.opacity = .85*e; jet.scale.set(1, .3 + .7*e, 1); }, ()=>{
    tween(.3, k=>{ jet.material.opacity = .85*(1-k); }, ()=> fxRemove(parent, jet));
  });
  setTimeout(()=>{
    fxRing(parent, to.clone().setY(0), 0x9fe3ff, 4, .5);
    sparkBurst(parent, to.clone().setY(1.1), 0xbfeaff, 10, 1.8, .45);
    shake(.1);
  }, 200);
  setTimeout(landed, 260);
}
// Vine Whip: two green tendrils grow out, lash, and fade
function fxVine(parent, from, to, landed){
  for(let i=0;i<2;i++){
    const pts = [];
    for(let j=0;j<=8;j++){
      const k = j/8;
      const p = from.clone().lerp(to, k);
      p.y += Math.sin(k*Math.PI)*1.5;
      p.x += Math.sin(k*Math.PI*2 + i*2) * .9 * (i ? 1 : -1);
      pts.push(p);
    }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, .1, 8, false);
    const total = geo.index.count;
    geo.setDrawRange(0, 0);
    const mat = new THREE.MeshPhongMaterial({ color:0x4f9a35, shininess:60, transparent:true, opacity:1 });
    const tube = new THREE.Mesh(geo, mat);
    tube.castShadow = true;
    parent.add(tube);
    // the tendril grows out from the attacker (draw range), then fades
    tween(.28, k=>{ geo.setDrawRange(0, Math.floor(total * EZ.out(k) / 6) * 6); }, ()=>{
      tween(.25, k=>{ mat.opacity = 1 - k; }, ()=> fxRemove(parent, tube));
    });
  }
  setTimeout(()=> sparkBurst(parent, to.clone().setY(1.1), 0x8ce05a, 8, 1.4, .35), 300);
  setTimeout(landed, 380);
}
// Razor Leaf: a storm of spinning leaves that slice in
function fxLeaves(parent, from, to, landed){
  for(let i=0;i<12;i++){
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(.2,8,6),
      new THREE.MeshPhongMaterial({ color: i%2 ? 0x9be36a : 0x3f9f40, shininess:50 }));
    leaf.scale.set(1, 1.9, .35);
    const s = from.clone().add(fxJit(1)), end = to.clone().add(fxJit(1.4));
    const arc = 1.2 + Math.random()*.6, spin = 10 + Math.random()*8;
    setTimeout(()=>{
      parent.add(leaf);
      tween(.65, k=>{
        leaf.position.lerpVectors(s, end, EZ.io(k));
        leaf.position.y += Math.sin(k*Math.PI) * arc;
        leaf.rotation.set(k*spin, k*spin*.6, k*spin*.4);
      }, ()=> fxRemove(parent, leaf));
    }, i*50);
  }
  setTimeout(()=> sparkBurst(parent, to.clone().setY(1.1), 0x8ce05a, 8, 1.4, .35), 600);
  setTimeout(landed, 700);
}
// Quick Attack: bright white streaks dash in
function fxQuick(parent, from, to, landed){
  for(let i=0;i<6;i++){
    setTimeout(()=>{
      const s = new THREE.Mesh(new THREE.BoxGeometry(.06,.06,2.2),
        new THREE.MeshBasicMaterial({ color:0xffffff, transparent:true, opacity:.9, blending:THREE.AdditiveBlending, depthWrite:false }));
      const b = to.clone().add(fxJit(.5));
      s.position.copy(from.clone().add(fxJit(1.2))).lerp(b, .5);
      s.lookAt(b);
      parent.add(s);
      tween(.3, k=>{ s.material.opacity = .9*(1-k); }, ()=> fxRemove(parent, s));
    }, i*40);
  }
  setTimeout(()=>{ sparkBurst(parent, to.clone().setY(1.1), 0xffffff, 8, 1.2, .3); shake(.05); }, 160);
  setTimeout(landed, 170);
}
// Body Slam: a dust shockwave and heavy camera shake
function fxSlam(parent, to, landed){
  setTimeout(()=>{
    const g0 = to.clone().setY(0);
    fxRing(parent, g0, 0xffe0b0, 8, .6);
    fxRing(parent, g0, 0xffffff, 4.5, .4);
    flashLight(0xffe0b0, 2.2, to.clone().setY(1), .3);
    shake(.3);
    for(let i=0;i<12;i++){
      const a = i/12*Math.PI*2;
      const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
      const p = new THREE.Mesh(new THREE.SphereGeometry(.4,10,10),
        new THREE.MeshLambertMaterial({ color:0xd9c6a0, transparent:true, opacity:.8, depthWrite:false }));
      const c = to.clone().setY(.5);
      p.position.copy(c);
      parent.add(p);
      tween(.7, k=>{
        p.position.copy(c).addScaledVector(dir, EZ.out(k) * 3.8);
        p.position.y = .5 + Math.sin(k*Math.PI) * .8;
        p.scale.setScalar(1 + k*1.2);
        p.material.opacity = .8*(1-k);
      }, ()=> fxRemove(parent, p));
    }
  }, 280);
  setTimeout(landed, 280);
}
// Mud Slap: clumps of mud fly in and splat on the target
function fxMud(parent, from, to, landed){
  for(let i=0;i<8;i++){
    const blob = new THREE.Mesh(new THREE.SphereGeometry(.22,10,8),
      new THREE.MeshPhongMaterial({ color:0x8a5a2b, shininess:10 }));
    fxFlyer(parent, blob, from.clone().add(fxJit(.6)), to.clone().add(fxJit(1)), .55, i*60, 1.0, 6);
  }
  setTimeout(()=>{ fxRing(parent, to.clone().setY(0), 0x8a5a2b, 3, .45); shake(.1); }, 600);
  setTimeout(landed, 650);
}
// Earthquake: the ground cracks in shockwaves, rocks bounce outward, the screen shakes
function fxQuake(parent, to, landed){
  setTimeout(()=>{
    const g0 = to.clone().setY(0);
    fxRing(parent, g0, 0xc49a5a, 8, .6);
    setTimeout(()=> fxRing(parent, g0, 0xffffff, 5, .45), 150);
    flashLight(0xc49a5a, 1.6, to.clone().setY(.5), .4);
    shake(.4);
    for(let i=0;i<6;i++){
      const a = i/6*Math.PI*2;
      const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
      const start = g0.clone().addScaledVector(dir, .6);
      const rock = new THREE.Mesh(new THREE.BoxGeometry(.5,.5,.5),
        new THREE.MeshPhongMaterial({ color:0x8a6a44, shininess:8 }));
      rock.position.copy(start);
      parent.add(rock);
      tween(.7, k=>{
        rock.position.copy(start).addScaledVector(dir, EZ.out(k) * 2.5);
        rock.position.y = .25 + Math.sin(k*Math.PI) * 2;
        rock.rotation.x = k*5; rock.rotation.z = k*3;
      }, ()=> fxRemove(parent, rock));
    }
  }, 280);
  setTimeout(landed, 280);
}
// impact burst when a hit lands: glow core, ring and sparks
function impactBurst(parent, pos, color=0xffeb3b){
  const c = pos.clone().add(new THREE.Vector3(0,1.1,0));
  const core = glowSprite(parent, c, color, 1.2);
  tween(.45, k=>{ core.scale.setScalar(1.2 + EZ.out(k)*2.2); core.material.opacity = 1-k; }, ()=> fxRemove(parent, core));
  fxRing(parent, pos.clone().setY(0), color, 2.5, .4);
  sparkBurst(parent, c, color, 8, 1.4, .45);
  flashLight(color, 2.2, c, .35);
  shake(.12);
}
// dispatch: every move plays its own effect
// Hex Bolt: purple wisps spiral up around the target
function fxHex(parent, to, landed){
  for(let i=0;i<14;i++){
    setTimeout(()=>{
      const s = glowSprite(parent, to, i%2 ? 0xb06cff : 0x6a2fb0, .45);
      const a0 = Math.random()*6.28, r = .5 + Math.random()*.6;
      tween(.55, k=>{
        const a = a0 + k*5;
        s.position.set(to.x + Math.cos(a)*r*(1-k*.4), to.y - .6 + k*2.2, to.z + Math.sin(a)*r*(1-k*.4));
        s.material.opacity = 1 - k*.8;
      }, ()=> fxRemove(parent, s));
    }, i*22);
  }
  flashLight(0xb06cff, 3, to, .5);
  fxRing(parent, to.clone().setY(0), 0xb06cff, 4, .6);
  setTimeout(landed, 420);
}
// Soul Drain: streams of spirit light are pulled from the target to the attacker
function fxDrain(parent, from, to, landed){
  for(let i=0;i<12;i++){
    setTimeout(()=>{
      const s = glowSprite(parent, to, i%2 ? 0xd9a6ff : 0x8a3fd0, .4);
      const mid = to.clone().lerp(from, .5); mid.y += 1.5 + Math.random();
      tween(.5, k=>{
        const a = 1-k;
        s.position.set(a*a*to.x + 2*a*k*mid.x + k*k*from.x, a*a*to.y + 2*a*k*mid.y + k*k*from.y, a*a*to.z + 2*a*k*mid.z + k*k*from.z);
        s.material.opacity = 1 - k*.5;
      }, ()=> fxRemove(parent, s));
    }, i*35);
  }
  flashLight(0x8a3fd0, 2.5, to, .6);
  shake(.1);
  setTimeout(landed, 520);
}
// Arcane Bolt: the wizard's glowing orb arcs from the staff to the target
function fxArcane(parent, from, to, landed){
  const o = glowSprite(parent, from, 0x9fb4ff, 1.2), c = glowSprite(parent, from, 0xffffff, .5);
  tween(.45, k=>{
    o.position.lerpVectors(from, to, EZ.io(k)); o.position.y += Math.sin(k*Math.PI)*1.2;
    c.position.copy(o.position);
    if(Math.random() < .7) sparkBurst(parent, o.position.clone(), 0xb9c8ff, 1, .6, .3);
  }, ()=>{
    fxRemove(parent, o); fxRemove(parent, c);
    flashLight(0x9fb4ff, 3.5, to, .45);
    fxRing(parent, to.clone().setY(0), 0x9fb4ff, 5, .5);
    sparkBurst(parent, to.clone(), 0xdfe6ff, 14, 2, .5);
    shake(.12);
    landed();
  });
}
function playMoveFx(parent, fx, att, def, landed){
  const from = att.position.clone().add(new THREE.Vector3(0,.9,0));
  const to = def.position.clone().add(new THREE.Vector3(0,1.1,0));
  switch(fx){
    case 'thundershock': return fxSparks(parent, from, to, landed);
    case 'thunderbolt':  return fxThunder(parent, to, landed);
    case 'ember':        return fxEmbers(parent, from, to, landed);
    case 'firefang':     return fxFang(parent, to, landed);
    case 'bubble':       return fxBubbles(parent, to, landed);
    case 'aquajet':      return fxJet(parent, from, to, landed);
    case 'vinewhip':     return fxVine(parent, from, to, landed);
    case 'razorleaf':    return fxLeaves(parent, from, to, landed);
    case 'quick':        return fxQuick(parent, from, to, landed);
    case 'bodyslam':     return fxSlam(parent, to, landed);
    case 'mud':          return fxMud(parent, from, to, landed);
    case 'quake':        return fxQuake(parent, to, landed);
    case 'hex':          return fxHex(parent, to, landed);
    case 'drain':        return fxDrain(parent, from, to, landed);
    case 'arcane':       return fxArcane(parent, from, to, landed);
    default:             return landed();     // Tackle: plain contact
  }
}
