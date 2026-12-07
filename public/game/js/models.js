// ================= POKÉMON MODELS (built facing -Z) =================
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

function buildPikachu(g){
  const Y=0xffd93b, BR=0x8b5e34, RD=0xe3350d, BK=0x1a1a1a;
  add(g, SPH(.5,18,18), Y, 0,.55,0, 0,0,0, 1,.92,.88);
  add(g, SPH(.52,18,18), Y, 0,1.32,-.05);
  for(const s of [-1,1]){
    add(g, CON(.13,.8), Y, .28*s,1.9,0, 0,0,-.38*s);
    add(g, CON(.085,.3), BK, .42*s,2.22,0, 0,0,-.38*s);
    add(g, SPH(.085,10,10), BK, .2*s,1.42,-.5);
    add(g, SPH(.03,8,8), 0xffffff, .2*s+.03,1.47,-.56);
    add(g, SPH(.13,12,12), RD, .36*s,1.2,-.38, 0,0,0, 1,1,.45);
    add(g, CYL(.07,.09,.34,8), Y, .42*s,.72,-.1, 0,0,-.6*s);
    add(g, SPH(.15,10,10), Y, .26*s,.14,-.05, 0,0,0, 1,.75,1.2);
  }
  add(g, SPH(.03,8,8), BK, 0,1.28,-.56);
  add(g, BOX(.07,.3,.06), BR, .16,.86,.3, -.55,0,0);
  add(g, BOX(.07,.3,.06), BR, -.16,.86,.3, -.55,0,0);
  add(g, BOX(.12,.32,.09), BR, 0,.6,.48, 0,0,-.4);
  add(g, BOX(.13,.42,.09), Y, .12,.95,.5, 0,0,.55);
  add(g, BOX(.13,.42,.09), Y, .02,1.32,.5, 0,0,-.5);
  add(g, BOX(.12,.34,.08), Y, .16,1.62,.5, 0,0,.2);
}
function buildCharmander(g){
  const O=0xf08030, CR=0xffe0b2, EY=0x2a4d9b;
  add(g, SPH(.48,18,18), O, 0,.5,0, 0,0,0, 1,.95,.9);
  add(g, SPH(.5,18,18), O, 0,1.28,-.05);
  add(g, SPH(.4), CR, 0,.55,-.28, 0,0,0, .8,.85,.5);
  for(const s of [-1,1]){
    add(g, SPH(.08,10,10), EY, .2*s,1.38,-.48);
    add(g, SPH(.03,8,8), 0xffffff, .2*s+.03,1.42,-.54);
    add(g, SPH(.1,10,10), O, .4*s,.72,-.12);
    add(g, SPH(.15,10,10), O, .24*s,.13,-.02, 0,0,0, 1,.75,1.25);
  }
  add(g, SPH(.025,8,8), 0x222222, 0,1.24,-.55);
  add(g, CYL(.07,.13,.95), O, 0,.7,.52, .85,0,0);
  const flame = new THREE.Group();
  const fo = new THREE.Mesh(CON(.16,.42), new THREE.MeshLambertMaterial({ color:0xff7043 }));
  fo.position.y = .06; fo.castShadow = true; flame.add(fo);
  const fi = new THREE.Mesh(CON(.08,.26), new THREE.MeshLambertMaterial({ color:0xffd54f }));
  fi.castShadow = true; flame.add(fi);
  flame.position.set(0,1.14,.92);
  g.add(flame);
  g.userData.flame = flame;
}
function buildSquirtle(g){
  const B=0x6890f0, SH=0xb87a3d, CR=0xf5e6c8, BK=0x1a1a1a;
  add(g, SPH(.48,18,18), B, 0,.5,0, 0,0,0, 1,.95,.9);
  add(g, SPH(.46,18,18), B, 0,1.28,-.05);
  add(g, SPH(.55,18,18), SH, 0,.62,.3, 0,0,0, 1,.95,.72);
  add(g, SPH(.38), CR, 0,.55,-.3, 0,0,0, .8,.85,.5);
  for(const s of [-1,1]){
    add(g, SPH(.08,10,10), BK, .19*s,1.38,-.44);
    add(g, SPH(.03,8,8), 0xffffff, .19*s+.03,1.42,-.5);
    add(g, SPH(.09,10,10), B, .4*s,.72,-.12);
    add(g, SPH(.14,10,10), B, .22*s,.13,-.02, 0,0,0, 1,.75,1.25);
  }
  add(g, CON(.12,.34,8), B, 0,.5,.72, 1.1,0,0);
}
function buildBulbasaur(g){
  const T=0x5db6a4, SP=0x3f8f7d, BU=0x78c850, LF=0x5f9e3d, RD=0xd8433b;
  add(g, SPH(.55,18,18), T, 0,.48,0, 0,0,0, 1.15,.8,1.25);
  add(g, SPH(.45,18,18), T, 0,.9,-.4);
  add(g, SPH(.42,16,16), BU, 0,1.0,.35);
  add(g, CON(.1,.28,8), LF, .13,1.38,.35, 0,0,-.45);
  add(g, CON(.1,.28,8), LF, -.13,1.38,.35, 0,0,.45);
  for(const s of [-1,1]){
    add(g, CON(.09,.24,8), T, .34*s,1.18,-.32, 0,0,-.5*s);
    add(g, SPH(.08,10,10), RD, .18*s,.98,-.8);
    add(g, SPH(.03,8,8), 0xffffff, .18*s+.03,1.02,-.86);
    add(g, CYL(.11,.13,.36,8), T, .32*s,.16,-.32);
    add(g, CYL(.11,.13,.36,8), T, .34*s,.16,.34);
  }
  add(g, SPH(.09,8,8), SP, .45,.62,.15, 0,0,0, 1,.5,1);
  add(g, SPH(.09,8,8), SP, -.42,.58,-.1, 0,0,0, 1,.5,1);
  add(g, SPH(.08,8,8), SP, .3,.75,-.35, 0,0,0, 1,.5,1);
}
function buildRattata(g){
  const P=0x9e7fc0, CR=0xf2e4d0, PK=0xe8a0b4;
  add(g, SPH(.45,18,18), P, 0,.45,0, 0,0,0, 1,.85,1.35);
  add(g, SPH(.38,16,16), P, 0,.72,-.55);
  add(g, SPH(.34), CR, 0,.4,-.42, 0,0,0, .9,.7,.8);
  for(const s of [-1,1]){
    add(g, CON(.16,.45), P, .22*s,1.1,-.5, -.25,0,-.3*s);
    add(g, SPH(.07,10,10), 0xa03030, .16*s,.78,-.88);
    add(g, SPH(.09,8,8), P, .3*s,.5,-.3);
    add(g, SPH(.12,8,8), P, .2*s,.12,-.35, 0,0,0, 1,.7,1.3);
  }
  add(g, BOX(.05,.1,.04), 0xffffff, .05,.58,-.9);
  add(g, BOX(.05,.1,.04), 0xffffff, -.05,.58,-.9);
  add(g, SPH(.04,8,8), PK, 0,.68,-.92);
  const tail = new THREE.Mesh(new THREE.TorusGeometry(.28,.035,6,16,Math.PI*1.2),
    new THREE.MeshLambertMaterial({ color:PK }));
  tail.rotation.y = Math.PI/2;
  tail.position.set(0,.62,.78); tail.castShadow = true;
  g.add(tail);
}
function buildPidgey(g){
  const BR=0xbfa37e, CR=0xf5ecd7, DK=0x8a6f4d, BK=0x1a1a1a;
  add(g, SPH(.45,18,18), BR, 0,.5,0, 0,0,0, 1,.95,1.1);
  add(g, SPH(.4,18,18), BR, 0,1.15,0);
  add(g, SPH(.36), CR, 0,.48,-.3, 0,0,0, .9,.85,.55);
  add(g, SPH(.3), CR, 0,1.12,-.22, 0,0,0, .95,.9,.6);
  for(const s of [-1,1]){
    add(g, SPH(.07,10,10), BK, .17*s,1.2,-.36);
    add(g, SPH(.03,8,8), 0xffffff, .17*s+.03,1.24,-.42);
    add(g, SPH(.28,10,10), BR, .4*s,.6,.05, 0,0,-.35*s, .4,.75,1);
    add(g, SPH(.09,8,8), 0xf0c040, .16*s,.07,-.12, 0,0,0, 1,.6,1.3);
  }
  add(g, CON(.07,.32,8), DK, -.12,1.5,-.02, 0,0,.35);
  add(g, CON(.07,.34,8), DK, 0,1.55,.02);
  add(g, CON(.07,.32,8), DK, .12,1.5,-.02, 0,0,-.35);
  add(g, CON(.08,.2,8), 0xf0c040, 0,1.1,-.48, -1.45,0,0);
  for(const x of [-.12,0,.12])
    add(g, CON(.06,.42,8), DK, x,.52,.72, 1.85,0,0);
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
function buildSandshrew(g){
  const T=0xe0b765, D=0x8a5a2b;
  add(g, SPH(.55,16,16), T, 0,.6,0, 0,0,0, 1,.9,1.05);
  add(g, SPH(.42,14,14), T, 0,1.2,-.15);
  add(g, CON(.16,.45,8), D, 0,1.6,.1);                       // spiky back
  for(const s of [-1,1]){
    add(g, SPH(.07,10,10), 0x111111, .16*s,1.28,-.5);
    add(g, SPH(.2,10,10), 0x6b4423, .3*s,.12,-.1, 0,0,0, .9,.5,1.1);
    add(g, CON(.05,.2,6), 0xffffff, .3*s,-.02,-.3, 1.4,0,0);
  }
}
function buildDiglett(g){
  const B=0x8b5a3c, PK=0xf0a0a0;
  add(g, SPH(.5,16,16), B, 0,.35,0, 0,0,0, 1,.7,1);
  add(g, SPH(.4,14,14), 0xc9885a, 0,.95,0);
  for(const s of [-1,1]) add(g, SPH(.07,10,10), 0x111111, .15*s,1.0,-.36);
  add(g, SPH(.09,8,8), PK, 0,.9,-.42);
}
function buildMagikarp(g){
  const O=0xff8c2a, W=0xffffff;
  add(g, SPH(.5,16,16), O, 0,.6,0, 0,0,0, .8,.7,1.5);
  add(g, CON(.2,.35,4), 0xffa550, 0,1.0,.1);                  // top fin
  add(g, CON(.28,.4,4), O, 0,.6,1.0, Math.PI/2,0,0);          // tail
  for(const s of [-1,1]){
    add(g, SPH(.09,8,8), W, .2*s,.72,-.6);
    add(g, SPH(.04,8,8), 0x111111, .22*s,.72,-.66);
  }
}
function buildPsyduck(g){
  const Y=0xf5d442;
  add(g, SPH(.5,16,16), Y, 0,.6,0, 0,0,0, 1,1.05,.9);
  add(g, SPH(.42,14,14), Y, 0,1.2,-.1);
  add(g, BOX(.4,.12,.18), 0xf0a030, 0,1.12,-.5);              // bill
  for(const s of [-1,1]){
    add(g, SPH(.06,8,8), 0x111111, .16*s,1.3,-.36);
    add(g, CON(.1,.4,6), Y, .5*s,.7,-.1, 0,0,-.9*s);          // arms
  }
}
function buildVulpix(g){
  const F=0xf3a040, CR=0xfff3d0;
  add(g, SPH(.45,16,16), F, 0,.6,0, 0,0,0, 1,.85,1.2);
  add(g, SPH(.38,14,14), F, 0,1.15,-.25);
  for(const s of [-1,1]){
    add(g, CON(.1,.35,6), 0xd96a2a, .2*s,1.6,-.25);
    add(g, SPH(.05,8,8), 0x111111, .14*s,1.2,-.58);
  }
  for(const x of [-.2,0,.2]) add(g, CON(.07,.55,6), CR, x,.8,.75, .5,0,0);   // tails
}
function buildMagnemite(g){
  const M=0xb0b8c0, MG=0x8a9098;
  add(g, SPH(.45,16,16), M, 0,1.0,0);
  add(g, SPH(.2,10,10), 0xffffff, 0,1.0,-.42);
  add(g, SPH(.08,8,8), 0x111111, 0,1.0,-.6);
  for(const [x,y] of [[-.55,1.4],[.55,1.4],[0,1.75]]) add(g, SPH(.18,10,10), MG, x,y,0);
  add(g, BOX(1.2,.06,.22), 0x777777, 0,1.0,0.2);              // wing bar
}
function buildOddish(g){
  const B=0x4a7fd0, LF=0x3f9f40;
  add(g, SPH(.5,16,16), B, 0,.6,0, 0,0,0, 1,1.05,1);
  add(g, CON(.22,.55,6), LF, -.2,1.25,0, 0,0,.4);
  add(g, CON(.22,.55,6), LF, .2,1.25,0, 0,0,-.4);
  add(g, CON(.2,.5,6), LF, 0,1.4,-.1);
  for(const s of [-1,1]) add(g, SPH(.06,8,8), 0x111111, .17*s,.78,-.44);
}
const BUILDERS = {
  pikachu:buildPikachu, charmander:buildCharmander, squirtle:buildSquirtle,
  bulbasaur:buildBulbasaur, rattata:buildRattata, pidgey:buildPidgey,
  sandshrew:buildSandshrew, diglett:buildDiglett, magikarp:buildMagikarp,
  psyduck:buildPsyduck, vulpix:buildVulpix, magnemite:buildMagnemite, oddish:buildOddish,
};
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
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.SphereGeometry(.3,16,16,0,Math.PI*2,0,Math.PI/2),
    new THREE.MeshLambertMaterial({ color:0xd32f2f })));
  g.add(new THREE.Mesh(new THREE.SphereGeometry(.3,16,16,0,Math.PI*2,Math.PI/2,Math.PI/2),
    new THREE.MeshLambertMaterial({ color:0xffffff })));
  const band = new THREE.Mesh(new THREE.TorusGeometry(.3,.045,8,24),
    new THREE.MeshLambertMaterial({ color:0x222222 }));
  band.rotation.x = Math.PI/2; g.add(band);
  const btn = new THREE.Mesh(new THREE.SphereGeometry(.09,10,10),
    new THREE.MeshLambertMaterial({ color:0xffffff }));
  btn.position.set(0,0,.3); g.add(btn);
  g.traverse(o=>{ if(o.isMesh) o.castShadow = true; });
  return g;
}
// ================= PLAYER =================
function makePlayer(){
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(.8,1,.5),
    new THREE.MeshLambertMaterial({ color:0xd32f2f }));
  body.position.y = 1; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.42,16,16),
    new THREE.MeshLambertMaterial({ color:0xffcc99 }));
  head.position.y = 1.95; head.castShadow = true; g.add(head);
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(.45,.48,.25,16),
    new THREE.MeshLambertMaterial({ color:0xc62828 }));
  hat.position.y = 2.25; g.add(hat);
  return g;
}
const player = { mesh:makePlayer(), pos:new THREE.Vector3(0,0,6), dir:0,
  speed:11, face:new THREE.Vector3(0,0,-1) };
player.mesh.position.copy(player.pos);

let follower = null;
function spawnFollower(){
  if(follower && follower.parent) follower.parent.remove(follower);
  follower = makeMonster(team[activeIdx].sp, 1.1);
  follower.position.copy(player.pos).add(new THREE.Vector3(2,0,2));
  W.scene.add(follower);
}
