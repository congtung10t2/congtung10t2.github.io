// ================= MONSTER MODELS (built facing -Z) =================
function add(g, geo, color, x=0, y=0, z=0, rx=0, ry=0, rz=0, sx=1, sy=1, sz=1){
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color }));
  m.position.set(x,y,z); m.rotation.set(rx,ry,rz); m.scale.set(sx,sy,sz);
  m.castShadow = true; g.add(m);
  return m;
}
const SPH = (r,w=14,h=14) => new THREE.SphereGeometry(r,w,h);
const CON = (r,h,s=10) => new THREE.ConeGeometry(r,h,s);
const CYL = (rt,rb,h,s=10) => new THREE.CylinderGeometry(rt,rb,h,s);
const BOX = (w,h,d) => new THREE.BoxGeometry(w,h,d);

// ---- shared helpers for sculptors ----
const MK = p => Object.assign({ c:0x999999, c2:0xdddddd, e:0x111111, s:1 }, p);
function eyePair(g, x, y, z, r, col){
  for(const s of [-1,1]){
    add(g, SPH(r,10,10), col, x*s, y, z);
    add(g, SPH(r*.38,8,8), 0xffffff, x*s + r*.4, y + r*.45, z - r*.8);
  }
}
function flameTip(g, x, y, z, k){
  const f = new THREE.Group();
  const fo = new THREE.Mesh(CON(.16*k,.42*k), new THREE.MeshLambertMaterial({ color:0xff7043 }));
  fo.position.y = .06*k; fo.castShadow = true; f.add(fo);
  const fi = new THREE.Mesh(CON(.08*k,.26*k), new THREE.MeshLambertMaterial({ color:0xffd54f }));
  fi.castShadow = true; f.add(fi);
  f.position.set(x,y,z); g.add(f);
  g.userData.flame = f;
}

// ---- 1. quadruped: wolf/fox/otter/rodent frames ----
function buildQuadruped(g, o){
  const p = MK(o), k = p.s;
  add(g, SPH(.5*k,16,16), p.c, 0,.58*k,.1*k, 0,0,0, 1,.85,1.4);
  add(g, SPH(.34*k,14,14), p.c2, 0,.46*k,-.18*k, 0,0,0, .9,.7,1);
  add(g, SPH(.4*k,16,16), p.c, 0,1.0*k,-.62*k);
  add(g, SPH(.17*k,12,12), p.c2, 0,.9*k,-.97*k, 0,0,0, 1,.8,1);
  add(g, SPH(.05*k,8,8), 0x111111, 0,.94*k,-1.12*k);
  eyePair(g, .17*k, 1.08*k, -.94*k, .07*k, p.e);
  for(const s of [-1,1]){
    if(p.ears === 'round') add(g, SPH(.14*k,10,10), p.c, .25*k*s,1.36*k,-.55*k);
    else if(p.ears === 'fin') add(g, BOX(.04*k,.34*k,.2*k), p.c2, .38*k*s,1.1*k,-.55*k, 0,0,-.5*s);
    else add(g, CON(.13*k,.42*k,6), p.c, .24*k*s,1.46*k,-.55*k, 0,0,-.2*s);
    add(g, CYL(.1*k,.12*k,.42*k,8), p.c, .3*k*s,.21*k,-.4*k);
    add(g, CYL(.1*k,.12*k,.42*k,8), p.c, .3*k*s,.21*k,.62*k);
    add(g, SPH(.13*k,8,8), p.c2, .3*k*s,.05*k,-.46*k, 0,0,0, 1,.6,1.3);
    add(g, SPH(.13*k,8,8), p.c2, .3*k*s,.05*k,.56*k, 0,0,0, 1,.6,1.3);
    if(p.fang) add(g, CON(.03*k,.12*k,5), 0xffffff, .09*k*s,.8*k,-1.1*k, Math.PI,0,0);
  }
  if(p.shell){
    add(g, SPH(.58*k,16,16), p.c2, 0,.82*k,.28*k, 0,0,0, 1,.7,.8);
    for(const z of [.05,.35,.6]) add(g, SPH(.1*k,8,8), p.c, 0,1.2*k,z*k, 0,0,0, 1.4,.6,1);
  }
  if(p.spikes) for(const z of [-.1,.2,.5]) add(g, CON(.09*k,.3*k,6), p.c2, 0,1.05*k,z*k);
  if(p.bloom){
    add(g, SPH(.3*k,12,12), p.c2, 0,1.12*k,.32*k);
    for(let i=0;i<5;i++){ const a=i/5*Math.PI*2; add(g, SPH(.13*k,8,8), 0xf2a6c0, Math.cos(a)*.26*k,1.46*k,.32*k+Math.sin(a)*.26*k); }
    add(g, SPH(.1*k,8,8), 0xffe36b, 0,1.5*k,.32*k);
  }
  if(p.tail === 'multi'){
    const n = p.n || 3;
    for(let i=0;i<n;i++){ const a=(i-(n-1)/2)*.38; add(g, CON(.1*k,.7*k,6), p.c2, Math.sin(a)*.5*k,.95*k,.78*k+Math.abs(a)*.1, .75,0,-a); }
  } else if(p.tail === 'flame'){
    add(g, CYL(.06*k,.12*k,.8*k,8), p.c, 0,.78*k,.82*k, .85,0,0);
    flameTip(g, 0,1.12*k,1.15*k, k);
  } else if(p.tail === 'bolt'){
    add(g, BOX(.08*k,.4*k,.06*k), p.c2, 0,.9*k,.85*k, 0,0,.5);
    add(g, BOX(.08*k,.4*k,.06*k), p.c2, .1*k,1.2*k,.85*k, 0,0,-.5);
  } else {
    add(g, CYL(.04*k,.08*k,.9*k,8), p.c2, 0,.8*k,.95*k, 1.1,0,0);
  }
}

// ---- 2. biped: upright creatures ----
function buildBiped(g, o){
  const p = MK(o), k = p.s;
  add(g, SPH(.5*k,16,16), p.c, 0,.8*k,0, 0,0,0, 1,1.1,.9);
  add(g, SPH(.34*k,12,12), p.c2, 0,.72*k,-.3*k, 0,0,0, .85,1,.5);
  add(g, SPH(.46*k,16,16), p.c, 0,1.64*k,-.04*k);
  eyePair(g, .18*k, 1.7*k, -.4*k, .08*k, p.e);
  if(p.bill) add(g, BOX(.4*k,.12*k,.2*k), 0xf0a030, 0,1.56*k,-.5*k);
  else add(g, SPH(.05*k,8,8), 0x222222, 0,1.58*k,-.46*k);
  for(const s of [-1,1]){
    add(g, CYL(.09*k,.12*k,.6*k,8), p.c, .45*k*s,.95*k,-.08*k, 0,0,-.7*s);
    add(g, SPH(.1*k,8,8), p.c2, .62*k*s,.7*k,-.08*k);
    add(g, CYL(.13*k,.15*k,.44*k,8), p.c, .22*k*s,.22*k,0);
    add(g, SPH(.15*k,8,8), p.c2, .22*k*s,.06*k,-.1*k, 0,0,0, 1,.6,1.4);
    if(p.ears) add(g, CON(.1*k,.5*k,6), p.c, .26*k*s,2.1*k,0, 0,0,-.35*s);
    if(p.claws) for(const dz of [-.05,.05]) add(g, CON(.03*k,.16*k,5), 0xffffff, .66*k*s,.58*k,-.08*k+dz*k, 0,0,Math.PI);
    if(p.leaf) add(g, CON(.08*k,.4*k,6), 0x5fae4a, .3*k*s,2.0*k,-.1*k, 0,0,-.9*s);
  }
  if(p.crest) add(g, CON(.18*k,.5*k,6), p.c2, 0,2.15*k,0);
  if(p.flower){
    for(let i=0;i<6;i++){ const a=i/6*Math.PI*2; add(g, SPH(.13*k,8,8), 0xf2a6c0, Math.cos(a)*.22*k,2.3*k,Math.sin(a)*.22*k); }
    add(g, SPH(.12*k,8,8), 0xffe36b, 0,2.3*k,0);
  }
  if(p.bolt){
    add(g, BOX(.09*k,.4*k,.06*k), p.c2, 0,.7*k,.5*k, 0,0,.5);
    add(g, BOX(.09*k,.4*k,.06*k), p.c2, .12*k,1.0*k,.5*k, 0,0,-.5);
    add(g, BOX(.09*k,.34*k,.06*k), p.c2, 0,1.3*k,.5*k, 0,0,.5);
  } else if(p.flame){
    add(g, CYL(.06*k,.12*k,.8*k,8), p.c, 0,.5*k,.55*k, .85,0,0);
    flameTip(g, 0,.9*k,.88*k, k);
  } else add(g, CYL(.05*k,.09*k,.6*k,8), p.c, 0,.45*k,.55*k, .9,0,0);
}

// ---- 3. bird ----
function buildBird(g, o){
  const p = MK(o), k = p.s;
  add(g, SPH(.46*k,16,16), p.c, 0,.62*k,0, 0,0,0, 1,.95,1.15);
  add(g, SPH(.36*k,14,14), p.c2, 0,.58*k,-.28*k, 0,0,0, .9,.85,.55);
  add(g, SPH(.36*k,16,16), p.c, 0,1.2*k,-.14*k);
  add(g, CON(.08*k,.26*k,8), 0xf0b030, 0,1.14*k,-.5*k, -1.45,0,0);
  eyePair(g, .16*k, 1.27*k, -.4*k, .06*k, p.e);
  for(const s of [-1,1]){
    add(g, SPH(.3*k,10,10), p.c, .44*k*s,.72*k,.05*k, 0,0,-.4*s, .35,.8,1.1);
    add(g, CYL(.025*k,.03*k,.3*k,6), 0xf0b030, .16*k*s,.14*k,-.05*k);
    add(g, SPH(.08*k,8,8), 0xf0b030, .16*k*s,.02*k,-.12*k, 0,0,0, 1,.5,1.4);
  }
  const ct = p.crest ? 5 : 3;
  for(let i=0;i<ct;i++){ const a=(i-(ct-1)/2)*.3; add(g, CON(.06*k,.34*k,6), p.c2, Math.sin(a)*.12*k,1.55*k,-.1*k, 0,0,-a); }
  for(let i=0;i<3;i++) add(g, CON(.06*k,.46*k,6), p.c2, (i-1)*.12*k,.62*k,.82*k, 1.8,0,0);
}

// ---- 4. fish ----
function buildFish(g, o){
  const p = MK(o), k = p.s;
  add(g, SPH(.5*k,16,16), p.c, 0,.62*k,0, 0,0,0, .8,.75,1.5);
  add(g, SPH(.36*k,12,12), p.c2, 0,.45*k,-.1*k, 0,0,0, .7,.5,1.3);
  add(g, CON(.2*k,.4*k,4), p.c2, 0,1.08*k,.05*k);
  add(g, CON(.3*k,.45*k,4), p.c, 0,.62*k,1.05*k, Math.PI/2,0,0);
  for(const s of [-1,1]){
    add(g, SPH(.1*k,8,8), 0xffffff, .24*k*s,.76*k,-.6*k);
    add(g, SPH(.05*k,8,8), 0x111111, .26*k*s,.76*k,-.67*k);
    add(g, CON(.14*k,.34*k,4), p.c2, .38*k*s,.45*k,.0, 0,0,-1.2*s);
  }
}

// ---- 5. float: drifting orb with satellites ----
function buildFloat(g, o){
  const p = MK(o), k = p.s;
  add(g, SPH(.46*k,18,18), p.c, 0,1.0*k,0);
  add(g, SPH(.22*k,12,12), 0xffffff, 0,1.0*k,-.4*k);
  add(g, SPH(.09*k,10,10), p.e, 0,1.0*k,-.58*k);
  const band = new THREE.Mesh(new THREE.TorusGeometry(.5*k,.05*k,8,24), new THREE.MeshLambertMaterial({ color:p.c2 }));
  band.rotation.x = Math.PI/2; band.position.y = 1.0*k; band.castShadow = true; g.add(band);
  const n = p.sat || 3;
  for(let i=0;i<n;i++){ const a=i/n*Math.PI*2; add(g, SPH(.15*k,10,10), p.c2, Math.cos(a)*.78*k,1.0*k+Math.sin(a*2)*.2*k,Math.sin(a)*.78*k); }
  if(p.ring){ const r2 = new THREE.Mesh(new THREE.TorusGeometry(.8*k,.04*k,8,28), new THREE.MeshLambertMaterial({ color:p.c2 }));
    r2.position.y = 1.0*k; r2.rotation.x = .5; g.add(r2); }
  add(g, CON(.08*k,.3*k,6), p.c2, 0,.45*k,0, Math.PI,0,0);
}

// ---- 6. burrower: half-buried digger ----
function buildBurrower(g, o){
  const p = MK(o), k = p.s;
  add(g, SPH(.55*k,16,16), p.c, 0,.28*k,0, 0,0,0, 1.1,.55,1);
  add(g, SPH(.42*k,14,14), p.c2, 0,.92*k,-.05*k);
  eyePair(g, .16*k, 1.0*k, -.36*k, .06*k, p.e);
  add(g, SPH(.11*k,8,8), 0xe8a0a0, 0,.88*k,-.46*k);
  for(const s of [-1,1]){
    add(g, CON(.1*k,.3*k,6), p.c2, .35*k*s,1.25*k,0, 0,0,-.45*s);
    add(g, SPH(.17*k,8,8), p.c, .5*k*s,.2*k,-.35*k, 0,0,0, 1,.6,1.3);
    for(const dx of [-.05,.05,0]) add(g, CON(.03*k,.14*k,5), 0xf2e6c8, (.5+dx*2)*k*s,.16*k,-.62*k, 1.5,0,0);
  }
  if(p.twin){
    add(g, SPH(.36*k,14,14), p.c2, -.5*k,.78*k,.1*k);
    add(g, SPH(.36*k,14,14), p.c2, .5*k,.78*k,.1*k);
    eyePair(g, .16*k, .86*k, -.16*k, .05*k, p.e);
  }
}

// ---- 7. golem: stacked stone body ----
function buildGolem(g, o){
  const p = MK(o), k = p.s;
  add(g, BOX(1.0*k,.8*k,1.2*k), p.c, 0,.6*k,.05*k, 0,.1,0);
  add(g, BOX(.8*k,.55*k,.8*k), p.c2, 0,1.25*k,-.2*k, .1,-.15,0);
  eyePair(g, .2*k, 1.32*k, -.62*k, .07*k, 0xffe36b);
  for(const s of [-1,1]){
    add(g, BOX(.28*k,.5*k,.3*k), p.c, .55*k*s,.3*k,-.4*k);
    add(g, BOX(.28*k,.5*k,.3*k), p.c, .55*k*s,.3*k,.6*k);
    add(g, BOX(.3*k,.7*k,.3*k), p.c2, .72*k*s,.9*k,-.1*k, 0,0,-.3*s);
  }
  if(p.spikes) for(const [x,z] of [[-.3,.1],[.3,.2],[0,.5],[-.25,.7],[.25,.7]]) add(g, CON(.12*k,.5*k,5), p.c2, x*k,1.15*k,z*k);
}

// ---- starter hero sculptors ----
function buildSparkit(g){
  const B=0x3b6fd8, GD=0xffd93b, CR=0xfff1c2, BK=0x1a1a1a;
  add(g, SPH(.48,18,18), B, 0,.52,0, 0,0,0, 1,.95,.9);
  add(g, SPH(.5,18,18), B, 0,1.3,-.05);
  add(g, SPH(.36,14,14), CR, 0,.52,-.28, 0,0,0, .8,.85,.5);
  for(const s of [-1,1]){
    add(g, CON(.12,.75), B, .28*s,1.9,0, 0,0,-.4*s);
    add(g, BOX(.1,.3,.06), GD, .46*s,2.2,0, 0,0,-.5*s);
    add(g, SPH(.085,10,10), BK, .2*s,1.4,-.48);
    add(g, SPH(.03,8,8), 0xffffff, .2*s+.03,1.45,-.54);
    add(g, SPH(.12,12,12), GD, .36*s,1.2,-.36, 0,0,0, 1,1,.45);
    add(g, CYL(.07,.09,.34,8), B, .42*s,.74,-.1, 0,0,-.6*s);
    add(g, SPH(.15,10,10), B, .26*s,.14,-.05, 0,0,0, 1,.75,1.2);
  }
  add(g, SPH(.03,8,8), BK, 0,1.26,-.54);
  // zig-zag mane
  for(const [y,z,r] of [[1.78,.12,.4],[1.55,.34,-.4],[1.32,.44,.4]]) add(g, CON(.1,.34), GD, 0,y,z, .9,0,r);
  // lightning tail
  add(g, BOX(.12,.44,.08), B, 0,.62,.5, 0,0,-.4);
  add(g, BOX(.13,.44,.08), GD, .13,.98,.52, 0,0,.55);
  add(g, BOX(.13,.44,.08), GD, .02,1.34,.52, 0,0,-.5);
  add(g, CON(.14,.3,4), GD, .16,1.66,.52, 0,0,.2);
}
function buildEmberpup(g){
  const R=0xd8452c, CR=0xffe0b2, EY=0xffb300, DK=0x6b2a1c;
  add(g, SPH(.5,18,18), R, 0,.52,0, 0,0,0, 1,.9,1.15);
  add(g, SPH(.5,18,18), R, 0,1.25,-.12);
  add(g, SPH(.3,12,12), CR, 0,1.1,-.52, 0,0,0, 1,.75,.9);
  add(g, SPH(.06,8,8), DK, 0,1.15,-.78);
  add(g, SPH(.36,14,14), CR, 0,.5,-.3, 0,0,0, .8,.8,.5);
  for(const s of [-1,1]){
    add(g, CON(.14,.45,6), DK, .28*s,1.78,-.1, 0,0,-.25*s);        // floppy flame-tipped ears
    add(g, SPH(.08,10,10), EY, .2*s,1.35,-.5);
    add(g, SPH(.03,8,8), 0x111111, .2*s,1.35,-.57);
    add(g, CYL(.1,.12,.4,8), R, .3*s,.2,-.28);
    add(g, CYL(.1,.12,.4,8), R, .3*s,.2,.42);
    add(g, SPH(.14,8,8), DK, .3*s,.05,-.34, 0,0,0, 1,.6,1.3);
    add(g, SPH(.14,8,8), DK, .3*s,.05,.36, 0,0,0, 1,.6,1.3);
  }
  add(g, CYL(.07,.14,.9,8), R, 0,.75,.66, .9,0,0);
  flameTip(g, 0,1.2,1.0, 1.1);
}
function buildTidling(g){
  const T=0x38a3b8, CR=0xe3f5f2, FN=0x1d6f8a, BK=0x1a1a1a;
  add(g, SPH(.48,18,18), T, 0,.52,0, 0,0,0, 1,.95,1.15);
  add(g, SPH(.46,18,18), T, 0,1.3,-.1);
  add(g, SPH(.34,14,14), CR, 0,.5,-.3, 0,0,0, .8,.85,.5);
  add(g, SPH(.22,12,12), CR, 0,1.15,-.45, 0,0,0, 1,.7,.8);
  add(g, SPH(.05,8,8), BK, 0,1.2,-.64);
  add(g, CON(.1,.34,6), FN, 0,1.85,-.15);                          // crest drop
  add(g, CON(.14,.5,4), FN, 0,.55,.55, 1.2,0,0);                   // tail fin
  for(const s of [-1,1]){
    add(g, SPH(.08,10,10), BK, .19*s,1.38,-.5);
    add(g, SPH(.03,8,8), 0xffffff, .19*s+.03,1.42,-.56);
    add(g, BOX(.05,.3,.22), FN, .5*s,1.35,-.05, 0,0,-.4*s);       // side fins
    add(g, CYL(.1,.12,.4,8), T, .3*s,.2,-.28);
    add(g, CYL(.1,.12,.4,8), T, .3*s,.2,.4);
    add(g, SPH(.14,8,8), FN, .3*s,.05,-.34, 0,0,0, 1,.6,1.3);
    add(g, SPH(.14,8,8), FN, .3*s,.05,.34, 0,0,0, 1,.6,1.3);
  }
  add(g, SPH(.5,16,16), FN, 0,.82,.28, 0,0,0, 1,.55,.8);           // shell plate
}
function buildSporeling(g){
  const T=0x7aa25a, CAP=0xc0463c, SP=0xfff1d0, BK=0x1a1a1a, DK=0x4c6b38;
  add(g, SPH(.55,18,18), T, 0,.5,0, 0,0,0, 1.15,.8,1.25);
  add(g, SPH(.44,18,18), T, 0,.92,-.42);
  add(g, SPH(.46,16,16), CAP, 0,1.12,.35, 0,0,0, 1.1,.7,1.1);     // mushroom cap
  for(const [x,y,z] of [[-.2,1.4,.25],[.2,1.38,.45],[0,1.32,.1],[.38,1.22,.2],[-.36,1.2,.5]]) add(g, SPH(.07,8,8), SP, x,y,z);
  add(g, CYL(.14,.2,.3,8), SP, 0,.78,.35);
  for(const s of [-1,1]){
    add(g, SPH(.08,10,10), BK, .18*s,1.0,-.8);
    add(g, SPH(.03,8,8), 0xffffff, .18*s+.03,1.04,-.86);
    add(g, CON(.09,.26,6), DK, .34*s,1.2,-.4, 0,0,-.5*s);
    add(g, CYL(.11,.13,.36,8), T, .32*s,.16,-.32);
    add(g, CYL(.11,.13,.36,8), T, .34*s,.16,.34);
  }
  add(g, SPH(.04,8,8), BK, 0,.9,-.88);
}
function buildKrakenjaw(g){
  const B=0x1f5f9e, BL=0xc7e3f0, FN=0xe0a030, BK=0x111111;
  for(let i=0;i<6;i++){                                           // serpentine body, tapering toward the tail
    const r = .55 - i*.06, y = .55 + Math.sin(i*.9)*.22, z = .5 + i*.42;
    add(g, SPH(r,14,14), i%2 ? B : 0x2a74b8, 0,y,z);
    add(g, CON(r*.5,r*.9,4), FN, 0,y+r*.9,z);
  }
  add(g, SPH(.62,18,18), B, 0,1.05,-.25);                         // head
  add(g, SPH(.5,14,14), BL, 0,.78,-.4, 0,0,0, .9,.7,1.1);        // pale underjaw
  add(g, BOX(.9,.12,.5), 0x13395f, 0,.74,-.75);                  // lower jaw
  for(const s of [-1,1]){
    add(g, SPH(.1,10,10), 0xffd54f, .3*s,1.28,-.6);
    add(g, SPH(.05,8,8), BK, .32*s,1.28,-.69);
    add(g, CON(.05,.2,5), 0xffffff, .3*s,.84,-.95, Math.PI,0,0);
    add(g, CON(.14,.7,5), FN, .6*s,1.45,-.1, 0,0,-.8*s);          // horn-fins
    add(g, BOX(.06,.5,.4), FN, .7*s,.6,0, 0,0,-.5*s);
  }
  add(g, CON(.3,.7,4), FN, 0,1.15,2.7, Math.PI/2,0,0);            // tail fluke
}

const SHAPES = {
  scamper:   [buildQuadruped, { c:0x8d6fb5, c2:0xeadcc8, s:.8, ears:'round' }],
  gritfang:  [buildQuadruped, { c:0x6a4f8f, c2:0xe0d0b8, s:1.1, fang:1 }],
  flitwing:  [buildBird,      { c:0xc3a77a, c2:0xf3ead2, s:.9 }],
  galewing:  [buildBird,      { c:0x9a8156, c2:0xf3ead2, s:1.2, crest:1 }],
  dunepaw:   [buildQuadruped, { c:0xd9b062, c2:0xf2dfa8, s:.95, ears:'round', spikes:1 }],
  cragspine: [buildGolem,     { c:0x9c7a52, c2:0xd9b062, s:1.1, spikes:1 }],
  muddling:  [buildBurrower,  { c:0x7a5238, c2:0xc78a5a, s:.9 }],
  deepdelver:[buildBurrower,  { c:0x5e3f2b, c2:0xc78a5a, s:1.1, twin:1 }],
  fizzlefin: [buildFish,      { c:0x3fb6c8, c2:0xbdeff5, s:.9 }],
  mireling:  [buildBiped,     { c:0x4aa89a, c2:0xcdeee0, s:.85, bill:1 }],
  mirelisk:  [buildBiped,     { c:0x2e8a86, c2:0xcdeee0, s:1.1, bill:1, crest:1 }],
  emberfox:  [buildQuadruped, { c:0xe8793a, c2:0xffe9c2, s:.9, tail:'multi', n:2 }],
  solflame:  [buildQuadruped, { c:0xe8a23a, c2:0xfff3d0, s:1.15, tail:'multi', n:5 }],
  orbiter:   [buildFloat,     { c:0x9aa6c2, c2:0xffe36b, s:.9, sat:3 }],
  stormcore: [buildFloat,     { c:0x6e7ca8, c2:0xffe36b, s:1.2, sat:5, ring:1 }],
  mosskin:   [buildBiped,     { c:0x4f9a52, c2:0xb8e07a, s:.85, leaf:1 }],
  bloomshade:[buildBiped,     { c:0x3d6e8a, c2:0xb8e07a, s:1.1, leaf:1, flower:1 }],
  arcanox:   [buildBiped,     { c:0x2c5fd0, c2:0xffd93b, s:1.1, ears:1, bolt:1 }],
  pyreclaw:  [buildBiped,     { c:0xc9442b, c2:0xffd9a0, s:1.15, claws:1, flame:1 }],
  tideback:  [buildQuadruped, { c:0x2f7fb8, c2:0xe3f2f7, s:1.15, ears:'fin', shell:1 }],
  verdantyr: [buildQuadruped, { c:0x3f8a5a, c2:0xb8e07a, s:1.2, bloom:1 }],
};
// ---- devil ghosts (shadow type) ----
function buildDevilGhost(g, o){
  const p = MK(Object.assign({ c:0x6a3fa0, c2:0xb9a0e0, e:0xffe04a, s:1 }, o)), k = p.s;
  add(g, SPH(.55*k,18,18), p.c, 0,1.25*k,0, 0,0,0, 1,1.1,.95);              // sheet-like head/body
  add(g, CYL(.55*k,.42*k,.8*k,14), p.c, 0,.78*k,0);                        // lower body
  for(let i=0;i<5;i++){ const a=i/5*Math.PI*2; add(g, CON(.14*k,.4*k,6), p.c, Math.cos(a)*.38*k,.28*k,Math.sin(a)*.38*k, Math.PI,0,0); }  // wavy hem
  add(g, SPH(.3*k,12,12), p.c2, 0,.95*k,-.26*k, 0,0,0, .9,1.1,.5);        // pale belly
  for(const s of [-1,1]){
    add(g, SPH(.1*k,10,10), p.e, .2*k*s,1.4*k,-.48*k, 0,0,0, 1,1.3,.6);   // glowing eyes
    add(g, SPH(.04*k,8,8), 0x111111, .2*k*s,1.4*k,-.54*k);
    add(g, BOX(.2*k,.05*k,.05*k), 0x2a1450, .2*k*s,1.56*k,-.5*k, 0,0,.5*s);   // angry brows
    add(g, CON(.1*k,.42*k,6), 0xd8332a, .3*k*s,1.9*k,-.05*k, 0,0,-.35*s);    // devil horns
    add(g, CYL(.07*k,.09*k,.4*k,8), p.c, .6*k*s,.95*k,-.15*k, 0,0,-1.0*s);   // stubby arms
    add(g, SPH(.09*k,8,8), p.c2, .75*k*s,.78*k,-.15*k);
  }
  for(const x of [-.14,-.05,.05,.14]) add(g, BOX(.055*k,.09*k,.04*k), 0xffffff, x*k,1.13*k,-.5*k);   // jagged grin
  add(g, CYL(.04*k,.07*k,.7*k,8), 0xd8332a, 0,.55*k,.5*k, 1.0,0,0);       // devil tail
  add(g, CON(.12*k,.26*k,4), 0xd8332a, 0,.85*k,.86*k, 1.0,0,0);           // spade tip
  if(p.wings) for(const s of [-1,1]){
    add(g, BOX(.9*k,.08*k,.3*k), 0x3a1f5c, .85*k*s,1.55*k,.35*k, 0,.4*s,-.5*s);
    add(g, CON(.35*k,.9*k,3), 0x4a2a78, 1.15*k*s,1.45*k,.35*k, 0,0,Math.PI/2*-s);
  }
  if(p.crown) for(let i=0;i<5;i++){ const a=(i-2)*.3; add(g, CON(.07*k,.3*k,5), 0xffd54f, Math.sin(a)*.45*k,2.0*k-Math.abs(a)*.1,-.05*k); }
}
function buildGeneric(g, sp){
  const c = TYPES[sp.type].color;
  add(g, SPH(.7,16,16), c, 0,.7,0, 0,0,0, 1,.9,1);
  for(const s of [-1,1]){
    add(g, CON(.18,.5,8), c, .35*s,1.5,0);
    add(g, SPH(.13,10,10), 0xffffff, .26*s,.9,-.58);
    add(g, SPH(.06,8,8), 0x111111, .26*s,.9,-.69);
  }
}
const BUILDERS = { sparkit:buildSparkit, emberpup:buildEmberpup, tidling:buildTidling, sporeling:buildSporeling, krakenjaw:buildKrakenjaw };
SHAPES.devilghost = [buildDevilGhost, { s:.9 }];
SHAPES.archghost  = [buildDevilGhost, { s:1.3, c:0x3e1f78, c2:0x9b7fd8, wings:1, crown:1 }];
Object.keys(SHAPES).forEach(id => { const [fn, opt] = SHAPES[id]; BUILDERS[id] = gg => fn(gg, opt); });
function makeMonster(sp, scale=1){
  const g = new THREE.Group();
  (BUILDERS[sp.id] || ((gg)=>buildGeneric(gg,sp)))(g);
  g.scale.setScalar(scale);
  return g;
}
function animFlame(mesh, t){
  if(!mesh) return;
  const f = mesh.userData && mesh.userData.flame;
  if(!f) return;
  f.scale.setScalar(1 + Math.sin(t*9 + mesh.id)*.15);
  f.rotation.y = Math.sin(t*6 + mesh.id)*.35;
}
function faceTo(mesh, tx, tz){
  mesh.rotation.y = Math.atan2(-(tx - mesh.position.x), -(tz - mesh.position.z));
}
function makePortraits(){
  const out = {};
  let r = null;
  try{
    r = new THREE.WebGLRenderer({ antialias:true, alpha:true, preserveDrawingBuffer:true });
    r.setSize(150,150);
    r.setClearColor(0x000000, 0);
    for(const sp of SPECIES){
      const sc = new THREE.Scene();
      sc.add(new THREE.HemisphereLight(0xffffff, 0x8fae8a, 1.0));
      const dl = new THREE.DirectionalLight(0xffffff, .9);
      dl.position.set(3,5,-2); sc.add(dl);
      const mon = makeMonster(sp, 1);
      mon.rotation.y = .35;
      sc.add(mon);
      mon.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(mon);
      const size = box.getSize(new THREE.Vector3());
      const ctr = box.getCenter(new THREE.Vector3());
      const cam = new THREE.PerspectiveCamera(38, 1, .1, 60);
      const d = Math.max(size.x, size.y, size.z) * 2.0;
      cam.position.set(ctr.x + d*.5, ctr.y + d*.32, ctr.z - d*.95);
      cam.lookAt(ctr);
      r.render(sc, cam);
      out[sp.id] = r.domElement.toDataURL('image/png');
    }
  }catch(e){ }
  if(r) r.dispose();
  return out;
}
const PORTRAITS = makePortraits();
function makeBall(){
  // Soul Gem: a faceted violet crystal with a glowing core and a few orbiting shards
  const g = new THREE.Group();
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(.36), new THREE.MeshLambertMaterial({ color:0x8a3fe0, emissive:0x4a1090 }));
  crystal.scale.set(.85,1.35,.85); g.add(crystal);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(.17), new THREE.MeshBasicMaterial({ color:0xffd7ff }));
  core.scale.set(.85,1.35,.85); g.add(core);
  for(let i=0;i<4;i++){
    const a = i/4*Math.PI*2;
    const sh = new THREE.Mesh(new THREE.OctahedronGeometry(.07), new THREE.MeshBasicMaterial({ color:0xe0245e }));
    sh.position.set(Math.cos(a)*.55, Math.sin(a*2)*.12, Math.sin(a)*.55); g.add(sh);
  }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map:orbGlowTex(), color:0xb06cff, transparent:true, opacity:.8, depthWrite:false, blending:THREE.AdditiveBlending }));
  halo.scale.setScalar(1.6); g.add(halo); g.userData.halo = halo;
  g.traverse(o=>{ if(o.isMesh) o.castShadow = true; });
  return g;
}
// an opposing trainer: a warden in their own colors with a blood-red staff
function makeTrainerFighter(key){
  const g = makePlayer();
  let src = null;
  try{ src = ALL_NPCS.find(n => n.trainer === key); }catch(e){}
  if(src && src.mesh && src.mesh.children.length > 2){
    const body = src.mesh.children[0], hat = src.mesh.children[2];
    if(body.material) g.children[0].material.color.copy(body.material.color);
    if(hat.material){ g.children[2].material.color.copy(hat.material.color); g.children[3].material.color.copy(hat.material.color); }
  }
  const orb = g.userData.orb, halo = g.userData.halo;
  if(orb) orb.material.color.setHex(0xff4a6a);
  if(halo) halo.material.color.setHex(0xe0245e);
  return g;
}
// ================= PLAYER =================
let _orbTex = null;
function orbGlowTex(){
  if(_orbTex) return _orbTex;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const c = cv.getContext('2d'), gr = c.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(.4,'rgba(255,255,255,.35)'); gr.addColorStop(1,'rgba(255,255,255,0)');
  c.fillStyle = gr; c.fillRect(0,0,64,64);
  return (_orbTex = new THREE.CanvasTexture(cv));
}
function makePlayer(){
  // children[0] = robe, [1] = head, [2] = hat (net.js tints 0 and 2 per remote player)
  const g = new THREE.Group();
  const L = c => new THREE.MeshLambertMaterial({ color:c });
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(.34,.62,1.55,14), L(0x3d4fb8));
  robe.position.y = .78; robe.castShadow = true; g.add(robe);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.4,16,16), L(0xffcc99));
  head.position.y = 1.95; head.castShadow = true; g.add(head);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(.5,1.05,14), L(0x2a2f8a));
  hat.position.y = 2.7; hat.rotation.z = .12; hat.castShadow = true; g.add(hat);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(.72,.72,.07,18), L(0x2a2f8a));
  brim.position.y = 2.2; g.add(brim);
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(.1), L(0xffd54f));
  star.position.set(0,2.5,-.42); g.add(star);
  const beard = new THREE.Mesh(new THREE.ConeGeometry(.28,.7,10), L(0xf2f2f2));
  beard.position.set(0,1.55,-.28); beard.rotation.x = Math.PI + .25; g.add(beard);
  for(const s of [-1,1]){
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.05,8,8), L(0x1a1a1a));
    eye.position.set(.14*s,2.0,-.37); g.add(eye);
  }
  const belt = new THREE.Mesh(new THREE.TorusGeometry(.46,.05,8,18), L(0xffd54f));
  belt.rotation.x = Math.PI/2; belt.position.y = .95; g.add(belt);
  // staff with a glowing orb
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(.045,.055,2.5,8), L(0x6b4423));
  staff.position.set(.72,1.25,-.1); staff.castShadow = true; g.add(staff);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(.17,12,12), new THREE.MeshBasicMaterial({ color:0x9fe8ff }));
  orb.position.set(.72,2.6,-.1); g.add(orb);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map:orbGlowTex(), color:0x7fd8ff, transparent:true, opacity:.55, depthWrite:false, blending:THREE.AdditiveBlending }));
  halo.scale.setScalar(.9); halo.position.copy(orb.position); g.add(halo);
  g.userData.orb = orb; g.userData.halo = halo;
  return g;
}
const player = { mesh:makePlayer(), pos:new THREE.Vector3(0,0,6), dir:0,
  speed:11, face:new THREE.Vector3(0,0,-1) };
player.mesh.position.copy(player.pos);
