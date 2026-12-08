// ================= WORLD BUILDING: TREES, ROCKS, HOUSES =================
const placed = [];
function canPlace(x,z,r){
  if(Math.abs(x)>280 || Math.abs(z)>280) return false;
  if(x > 196 || z > 146 || z < -168) return false;     // no trees in the sea, desert or dark mountain
  if(roadDist(x,z) < 4.5+r) return false;
  if(Math.hypot(x-OAK.x,z-OAK.z) < OAK.flat+3) return false;
  if(Math.hypot(x-MIST.x,z-MIST.z) < MIST.flat+3) return false;
  if(lakeDist(x,z) < 3+r) return false;
  for(const b of BUILDINGS) if(Math.abs(x-b.x) < b.w/2+2 && Math.abs(z-b.z) < b.d/2+2) return false;
  for(const q of NO_SPAWN) if(Math.hypot(x-q.x,z-q.z) < q.r) return false;
  for(const p of placed) if(Math.hypot(x-p.x,z-p.z) < p.r+r+.4) return false;
  return true;
}
function makeTree(parent, x, z){
  const g = new THREE.Group();
  const y = heightAtWorld(x,z);
  const sc = .8 + Math.random()*.5;
  g.position.set(x, y, z); g.scale.setScalar(sc);
  const t = new THREE.Mesh(GEO.trunk, lam(0x8a5a2b)); t.position.y = 1.1; t.castShadow = true; g.add(t);
  for(let i=0;i<3;i++){
    const leaf = new THREE.Mesh(GEO.cone[i], lam(i%2 ? 0x2e7d32 : 0x3b8f3b));
    leaf.position.y = 2.4 + i*1.1; leaf.castShadow = true; g.add(leaf);
  }
  parent.add(g);
}
function scatter(parent, cx, cz, rad, count, wld){
  let made = 0, tries = 0;
  while(made < count && tries < count*12){
    tries++;
    const a = Math.random()*Math.PI*2, rr = Math.sqrt(Math.random())*rad;
    const x = cx + Math.cos(a)*rr, z = cz + Math.sin(a)*rr;
    if(canPlace(x,z,.7)){
      placed.push({x,z,r:.7});
      makeTree(parent, x, z);
      wld.circles.push({x,z,r:.7});
      made++;
    }
  }
}
function makeCactus(parent, x, z){
  const g = new THREE.Group();
  g.position.set(x, heightAtWorld(x,z), z);
  g.rotation.y = Math.random()*Math.PI;
  const c = 0x3e8e41;
  bx(.5,2.4,.5, c, 0,1.2,0, g);
  bx(.9,.4,.4, c, .4,1.4,0, g);  bx(.4,.9,.4, c, .62,1.8,0, g);
  bx(.9,.4,.4, c, -.35,1.0,0, g); bx(.4,.7,.4, c, -.57,1.35,0, g);
  parent.add(g);
}
function makeSign(text, col){
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
  const c = cv.getContext('2d');
  c.fillStyle = '#f8f8f0'; c.fillRect(0,0,256,64);
  c.strokeStyle = '#222'; c.lineWidth = 8; c.strokeRect(4,4,248,56);
  c.fillStyle = hex(col); c.font = 'bold 24px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, 128, 34);
  return new THREE.Mesh(new THREE.PlaneGeometry(2.6,.65), new THREE.MeshBasicMaterial({ map:new THREE.CanvasTexture(cv) }));
}
function makeHouse(parent, b){
  const g = new THREE.Group();
  g.position.set(b.x, 0, b.z);
  parent.add(g);
  const h = b.h;
  bx(b.w, h, b.d, b.wall, 0, h/2, 0, g);
  const hd = b.d/2 + .45, rise = 1.7, L = Math.hypot(hd, rise), ang = Math.atan2(rise, hd);
  for(const sgn of [-1,1]){
    const slab = new THREE.Mesh(new THREE.BoxGeometry(b.w+.8, .28, L), lam(b.roof));
    slab.position.set(0, h + rise/2, sgn*hd/2);
    slab.rotation.x = sgn*ang;
    slab.castShadow = true;
    g.add(slab);
  }
  const f = b.face, zf = f*(b.d/2 + .02);
  bx(1.3, 1.9, .12, 0x5d4037, 0, .95, zf, g);
  bx(1.0, 1.0, .08, 0x9fd8ff, -b.w*.3, h*.6, zf, g);
  bx(1.0, 1.0, .08, 0x9fd8ff, b.w*.3, h*.6, zf, g);
  const sign = makeSign(b.name, b.roof);
  sign.position.set(0, Math.min(h-.6, 2.6), zf + f*.03);
  if(f < 0) sign.rotation.y = Math.PI;
  g.add(sign);
}
// ================= OUTDOOR WORLD =================
const OUT = buildOutdoor();
let W = OUT;
function buildOutdoor(){
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x87ceeb);
  s.fog = new THREE.Fog(0x87ceeb, 160, 340);
  s.add(new THREE.HemisphereLight(0xbfe8ff, 0x3a7d2c, .9));
  const sun = new THREE.DirectionalLight(0xfff2cc, .9);
  sun.castShadow = true;
  sun.shadow.camera.left = -60; sun.shadow.camera.right = 60;
  sun.shadow.camera.top = 60;   sun.shadow.camera.bottom = -60;
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048,2048);
  s.add(sun); s.add(sun.target);
  const wld = { scene:s, outdoor:true, sun, rects:[], circles:[], npcs:[], grass:GRASS_ZONES, doors:[],
                minX:-290, maxX:290, minZ:-290, maxZ:290, heightAt:heightAtWorld };

  // ground: heightfield displaced from heightAtWorld, textured by the painted canvas
  const gg = new THREE.PlaneGeometry(HALF*2, HALF*2, 280, 280);
  gg.rotateX(-Math.PI/2);
  const pos = gg.attributes.position, uv = gg.attributes.uv;
  for(let i=0;i<pos.count;i++){
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, heightAtWorld(x,z));
    uv.setXY(i, (x+HALF)/(HALF*2), (z+HALF)/(HALF*2));
  }
  gg.computeVertexNormals();
  const gtex = new THREE.CanvasTexture(GROUND_CV);
  gtex.flipY = false;
  const ground = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ map:gtex }));
  ground.receiveShadow = true;
  s.add(ground);

  // lake (two solid halves leave the bridge gap walkable)
  const water = new THREE.Mesh(new THREE.PlaneGeometry(LAKE.x1-LAKE.x0, LAKE.z1-LAKE.z0),
    new THREE.MeshLambertMaterial({ color:0x3a8fd6, transparent:true, opacity:.82 }));
  water.rotation.x = -Math.PI/2;
  water.position.set((LAKE.x0+LAKE.x1)/2, -.35, (LAKE.z0+LAKE.z1)/2);
  s.add(water);
  bx(LAKE.x1-LAKE.x0, .3, 6, 0x9a6a35, (LAKE.x0+LAKE.x1)/2, .15, 0, s);
  for(const z of [-3.1, 3.1]) bx(LAKE.x1-LAKE.x0, .8, .25, 0x6d4c2a, (LAKE.x0+LAKE.x1)/2, .55, z, s);
  wld.rects.push({x0:LAKE.x0, x1:LAKE.x1, z0:LAKE.z0, z1:-3});
  wld.rects.push({x0:LAKE.x0, x1:LAKE.x1, z0:3,       z1:LAKE.z1});

  // the sea: water plane, pier across it to Harbor Island, and solid water everywhere else
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(108, 620),
    new THREE.MeshLambertMaterial({ color:0x2f7fc1, transparent:true, opacity:.85 }));
  sea.rotation.x = -Math.PI/2; sea.position.set(254, -.6, 0);
  s.add(sea);
  bx(57, .3, 6, 0x9a6a35, (198+255)/2, .15, 0, s);                          // pier deck
  for(const z of [-3.1, 3.1]) bx(57, .8, .25, 0x6d4c2a, (198+255)/2, .55, z, s);
  for(const q of [{x0:198,x1:300,z0:-300,z1:-8}, {x0:198,x1:300,z0:8,z1:300},
                  {x0:198,x1:255,z0:-8,z1:-3},   {x0:198,x1:255,z0:3,z1:8},
                  {x0:275,x1:300,z0:-8,z1:8}]) wld.rects.push(q);
  // Captain Wave's island is a walkable platform (no collision besides the trainer)

  // towns: houses, centers, gym, each with an enterable door
  for(const b of BUILDINGS){
    makeHouse(s, b);
    wld.rects.push({x0:b.x-b.w/2, x1:b.x+b.w/2, z0:b.z-b.d/2, z1:b.z+b.d/2});
    wld.doors.push({ x:b.doorX, z:b.doorZ, r:.9, action:()=>enterBuilding(b) });
  }

  // rocks blocking the northeast
  for(const [x,z] of ROCKS){
    const r = new THREE.Mesh(GEO.rock, lam(0x8e8e8e));
    r.position.set(x, heightAtWorld(x,z)+.4, z); r.scale.setScalar(1.2 + Math.random()*.6);
    r.castShadow = true; s.add(r);
    placed.push({x,z,r:1.6});
    wld.circles.push({x,z,r:1.4});
  }

  // forest to the west, and scattered trees everywhere else
  scatter(s, -82, 0, 32, 170, wld);
  scatter(s, 0, 0, 290, 900, wld);
  // desert cacti, kept clear of the oasis
  for(let i=0;i<80;i++){
    const x = (Math.random()-.5)*540, z = 165 + Math.random()*115;
    if(Math.abs(x) < 40 && z > 180 && z < 240) continue;
    makeCactus(s, x, z);
    wld.circles.push({x, z, r:.7});
  }

  // tall grass tufts (no collision, purely visual)
  for(const z of GRASS_ZONES){
    const n = Math.round(z.r*z.r*.8);
    for(let i=0;i<n;i++){
      const a = Math.random()*Math.PI*2, rr = Math.sqrt(Math.random())*z.r;
      const x = z.x + Math.cos(a)*rr, zz = z.z + Math.sin(a)*rr;
      const t = new THREE.Mesh(GEO.tuft, lam(0x6cc24a));
      t.position.set(x, heightAtWorld(x,zz)+.25, zz);
      t.scale.setScalar(.8 + Math.random()*.6);
      s.add(t);
    }
  }

  // mountain ring around the map edge
  for(let i=0;i<28;i++){
    const a = i/28*Math.PI*2;
    const m = new THREE.Mesh(GEO.mtn, lam(0x5f7d6a));
    m.position.set(Math.cos(a)*292, 19, Math.sin(a)*292);
    m.castShadow = true;
    s.add(m);
  }

  // item pickups scattered along the roads (walk over them to collect)
  wld.pickups = [];
  const PICKUPS = [
    {x:6,z:-30,it:'potion'}, {x:-30,z:3,it:'ball'}, {x:-45,z:-3,it:'potion'}, {x:-8,z:-60,it:'superPotion'},
    {x:20,z:-50,it:'ball'}, {x:60,z:-4,it:'potion'}, {x:100,z:-4,it:'superPotion'}, {x:-10,z:-80,it:'ball'},
    {x:200,z:-4,it:'potion'}, {x:225,z:6,it:'ball'},                       // harbor road and pier
    {x:30,z:120,it:'superPotion'}, {x:-40,z:170,it:'potion'}, {x:20,z:190,it:'ball'},  // dune desert
    {x:265,z:-6,it:'superPotion'},                                           // island
  ];
  const PICK_COL = { potion:0xff6b8a, superPotion:0x8e7cff, ball:0xff3b30 };
  for(const pk of PICKUPS){
    const m = new THREE.Mesh(new THREE.SphereGeometry(.32, 12, 12), lam(PICK_COL[pk.it]));
    m.position.set(pk.x, heightAtWorld(pk.x, pk.z) + .45, pk.z);
    m.castShadow = true;
    s.add(m);
    wld.pickups.push({ x:pk.x, z:pk.z, it:pk.it, mesh:m, taken:false });
  }

  // villagers and trainers on the map
  for(const d of OUT_NPCS){
    makeNPC(s, d, d.x, d.z, heightAtWorld(d.x,d.z), wld);
  }
  return wld;
}

// ================= INTERIORS =================
const INTERIORS = {};
let curBuilding = null;
function getInterior(b){
  if(!INTERIORS[b.id]) INTERIORS[b.id] = buildInterior(b);
  return INTERIORS[b.id];
}
// the Dark Cave: a big rocky dungeon with crystals, pillars, wild encounters and two trainers
const DUNGEON_NPCS = [
  { name:'Guardian Rex', x:-4, z:-6, shirt:0x8d6e63, hat:0x4e342e, trainer:'guardian' },
  { name:'Champion Vale', x:0, z:-15, shirt:0xffd54f, hat:0xd32f2f, trainer:'vale' },
];
function buildDungeon(b){
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x0d0c12);
  s.fog = new THREE.Fog(0x0d0c12, 25, 60);
  s.add(new THREE.HemisphereLight(0x8890b0, 0x222230, .7));
  const lamp = new THREE.PointLight(0xffe0a0, 1.2, 40); lamp.position.set(0,8,-4); s.add(lamp);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(46,36), lam(0x4a4a52));
  floor.rotation.x = -Math.PI/2; floor.position.z = -6; floor.receiveShadow = true; s.add(floor);
  const I = { scene:s, outdoor:false, rects:[], circles:[], npcs:[], grass:[], doors:[],
              minX:-21.4, maxX:21.4, minZ:-21.4, maxZ:9.4, heightAt:()=>0, sun:null, name:'DARK CAVE',
              encounterPool:{ pool:['diglett','magnemite','sandshrew'], lv:[12,16] } };
  const rock = 0x5c5c66;
  const wall = (x0,x1,z0,z1) => { bx(x1-x0, 5, z1-z0, rock, (x0+x1)/2, 2.5, (z0+z1)/2, s); I.rects.push({x0,x1,z0,z1}); };
  wall(-22, 22, -22, -21);     // north
  wall(-22, -21, -21, 10);     // west
  wall(21, 22, -21, 10);       // east
  wall(-22, -3, 9, 10);        // south, with the entrance gap in the middle
  wall(3, 22, 9, 10);
  for(const [x,z] of [[-10,-12],[10,-12],[-12,-2],[12,-2],[-6,4],[6,4]]){
    bx(2, 5, 2, 0x6e6e78, x, 2.5, z, s);
    I.rects.push({x0:x-1, x1:x+1, z0:z-1, z1:z+1});
  }
  for(let i=0;i<16;i++){                       // glowing crystals
    const x = (Math.random()-.5)*36, z = -18 + Math.random()*24;
    if(Math.abs(x) < 4 && z > 3) continue;
    const c = new THREE.Mesh(new THREE.OctahedronGeometry(.5,0),
      new THREE.MeshBasicMaterial({ color: i%2 ? 0x7ee7ff : 0xc58cff }));
    c.position.set(x, .6, z);
    s.add(c);
  }
  bx(3, .1, 1.4, 0x9a7a4a, 0, .05, 8.2, s);   // exit mat
  I.doors.push({ x:0, z:9.0, r:1.1, action:()=>exitBuilding() });
  for(const d of DUNGEON_NPCS) makeNPC(s, d, d.x, d.z, 0, I);
  return I;
}
function buildInterior(b){
  if(b.kind === 'dungeon') return buildDungeon(b);
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x2b2633);
  s.add(new THREE.HemisphereLight(0xffffff, 0x887766, 1.1));
  const dl = new THREE.DirectionalLight(0xfff4e0, .6); dl.position.set(3,10,6); s.add(dl);
  const floorC = b.kind==='center' ? 0xf2f2f2 : b.kind==='gym' ? 0x3d6fb3 : 0xb98b55;
  const wallC  = b.kind==='center' ? 0xfafafa : b.kind==='gym' ? 0x7d9bc2 : 0xe8d9b5;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16,13), lam(floorC));
  floor.rotation.x = -Math.PI/2; floor.position.z = .5; floor.receiveShadow = true; s.add(floor);
  const I = { scene:s, outdoor:false, rects:[], circles:[], npcs:[], grass:[], doors:[],
              minX:-7.2, maxX:7.2, minZ:-5.5, maxZ:6.4, heightAt:()=>0, sun:null, name:b.name };
  const wall = (x0,x1,z0,z1) => { bx(x1-x0, WALL_H, z1-z0, wallC, (x0+x1)/2, WALL_H/2, (z0+z1)/2, s);
    I.rects.push({x0,x1,z0,z1}); };
  wall(-8.5, 8.5, -6.5, -5.5);   // back
  wall(-8.5, -7.5, -6.5, 6.5);   // left
  wall(7.5, 8.5, -6.5, 6.5);     // right
  wall(-8.5, -1.2, 5.5, 6.5);    // front, with the doorway gap in the middle
  wall(1.2, 8.5, 5.5, 6.5);
  bx(2.2, .06, 1.0, 0x6d4c41, 0, .03, 5.7, s);
  I.doors.push({ x:0, z:5.6, r:1.1, action:()=>exitBuilding() });

  if(b.kind==='home'){
    bx(1.8,.6,3, 0xd9534f, -5,.3,-3, s);
    bx(1.8,.2,.8, 0xffffff, -5,.7,-4.2, s);
    I.rects.push({x0:-5.9,x1:-4.1,z0:-4.5,z1:-1.5});
    bx(2,1.1,1.2, 0x8d6e63, 4,.55,-2.2, s);
    I.rects.push({x0:3,x1:5,z0:-2.8,z1:-1.6});
    bx(2.4,2.4,.8, 0x6d4c41, -5.5,1.2,-5.0, s);
    I.rects.push({x0:-6.7,x1:-4.3,z0:-5.4,z1:-4.6});
    bx(4,.02,2.5, 0xc0392b, 0,.01,1.2, s);
  } else if(b.kind==='center'){
    bx(10,1.1,.6, 0xffffff, 0,.55,-1.2, s);
    bx(10.2,.12,.8, 0xe53935, 0,1.15,-1.2, s);
    I.rects.push({x0:-5,x1:5,z0:-1.5,z1:-0.9});
    bx(1.4,1.6,.8, 0x90a4ae, 5.5,.8,-3.5, s);
    I.rects.push({x0:4.8,x1:6.2,z0:-3.9,z1:-3.1});
    bx(.8,1.2,.8, 0x2e7d32, -5.5,.6,-3.5, s);
  } else if(b.kind==='gym'){
    bx(3.6,.03,8, 0xd32f2f, 0,.02,0, s);
    for(const px of [-5,5]){
      bx(1.2,4,1.2, 0xdddddd, px,2,-3, s);
      I.rects.push({x0:px-.6,x1:px+.6,z0:-3.6,z1:-2.4});
    }
  }

  if(INT_NPCS[b.npc]){
    const d = INT_NPCS[b.npc];
    makeNPC(s, d, d.x, d.z, 0, I);
  }
  return I;
}

// ================= WORLD SWITCHING & COLLISION =================
let transitioning = false;
function free(x,z){
  const r = .42;
  if(x < W.minX+r || x > W.maxX-r || z < W.minZ+r || z > W.maxZ-r) return false;
  for(const b of W.rects) if(x > b.x0-r && x < b.x1+r && z > b.z0-r && z < b.z1+r) return false;
  for(const c of W.circles){ const dx=x-c.x, dz=z-c.z, rr=c.r+r; if(dx*dx+dz*dz < rr*rr) return false; }
  for(const n of W.npcs){ const dx=x-n.x, dz=z-n.z; if(dx*dx+dz*dz < .9*.9) return false; }
  return true;
}
function gotoWorld(w, x, z){
  if(player.mesh.parent) player.mesh.parent.remove(player.mesh);
  if(follower){ if(follower.parent) follower.parent.remove(follower); follower = null; }
  W = w;
  W.scene.add(player.mesh);
  player.pos.set(x, 0, z);
  player.mesh.position.set(x, W.heightAt(x,z), z);
  if(W.outdoor) spawnFollower();
  camera.position.set(x, W.heightAt(x,z)+13, z+15);
  lastZone = null;
  $('mini').style.display = W.outdoor ? 'block' : 'none';
}
function transition(fn){
  if(transitioning) return;
  transitioning = true;
  $('fade').classList.add('on');
  setTimeout(()=>{
    fn();
    if(typeof scheduleSave==='function') scheduleSave(200);
    setTimeout(()=>{
      $('fade').classList.remove('on');
      setTimeout(()=>{ transitioning = false; }, 320);
    }, 80);
  }, 320);
}
function enterBuilding(b){
  transition(()=>{
    curBuilding = b;
    gotoWorld(getInterior(b), 0, 4.2);
  });
}
function exitBuilding(){
  transition(()=>{
    const b = curBuilding;
    gotoWorld(OUT, b.doorX, b.doorZ + b.face*1.4);
  });
}

// ================= TALL GRASS & ZONES =================
function grassAt(x,z){
  for(const g of W.grass){ if((x-g.x)*(x-g.x) + (z-g.z)*(z-g.z) < g.r*g.r) return g; }
  return null;
}
let lastZone = null, zoneT = null, encMeter = 30;
const TOWNS_NAMES = ['Oakvale Town','Mistport City','Harbor Town','Oasis Town'];
function zoneName(x,z){
  if(Math.hypot(x-OAK.x, z-OAK.z) < 26) return 'Oakvale Town';
  if(Math.hypot(x-MIST.x, z-MIST.z) < 28) return 'Mistport City';
  if(Math.hypot(x-HARBOR.x, z-HARBOR.z) < 24) return 'Harbor Town';
  if(Math.hypot(x, z-212) < 18) return 'Oasis Town';
  if(x > 248) return 'Open Sea';
  if(x > 22 && x < 56 && Math.abs(z) < 20) return 'Lake Bridge';
  if(z > 150) return 'Dune Desert';
  if(z < -165) return 'Dark Mountain';
  if(z < -25) return 'Route 1';
  if(x < -28) return 'Whispering Forest';
  return 'Route 2';
}
function showZone(name){
  $('zone').textContent = name;
  $('zone').classList.add('on');
  clearTimeout(zoneT);
  zoneT = setTimeout(()=> $('zone').classList.remove('on'), 2200);
}
// wild Pokémon for open routes (outside tall grass)
function routeEncounter(zn){
  if(zn === 'Route 1')          return { pool:['pidgey','rattata','charmander'], lv:[3,6] };
  if(zn === 'Whispering Forest') return { pool:['bulbasaur','rattata','pikachu','oddish'], lv:[4,7] };
  if(zn === 'Open Sea')          return { pool:['magikarp','squirtle','psyduck'], lv:[7,11] };
  if(zn === 'Dune Desert')       return { pool:['sandshrew','diglett','rattata'], lv:[8,12] };
  if(zn === 'Dark Mountain')     return { pool:['magnemite','sandshrew','diglett'], lv:[10,14] };
  return { pool:['squirtle','pidgey','pikachu','vulpix'], lv:[5,8] };   // Route 2, Lake Bridge
}
function wildEncounter(g){
  let pool = g.pool;
  if(typeof GS !== 'undefined' && GS.randomizer){
    pool = SPECIES.filter(s=>!EVOS[s.id]).map(s=>s.id); // base species
  }
  let id = pool[Math.floor(Math.random()*pool.length)];
  // night rares
  if(typeof isNight==='function' && isNight() && Math.random()<0.25){
    const night = ['vulpix','magnemite','oddish','psyduck'];
    id = night[Math.floor(Math.random()*night.length)];
  }
  const lvMin = g.lv[0], lvMax = g.lv[1];
  const lv = lvMin + Math.floor(Math.random()*(lvMax-lvMin+1));
  const sp = speciesById(id) || speciesById(g.pool[0]);
  if(typeof markSeen==='function') markSeen(sp.id);
  startBattle(mkMon(sp, lv), null);
}
// ================= OVERWORLD DRAWING =================
const miniCtx = $('mini').getContext('2d');
function drawMini(){
  const c = miniCtx;
  const px = x => (x+HALF)/(2*HALF)*170;
  c.clearRect(0,0,170,170);
  c.drawImage(GROUND_CV, 0,0,170,170);
  c.fillStyle = '#ffd600';
  for(const n of W.npcs) c.fillRect(px(n.x)-2, px(n.z)-2, 4, 4);
  c.fillStyle = '#ff3b30';
  c.beginPath(); c.arc(px(player.pos.x), px(player.pos.z), 4, 0, Math.PI*2); c.fill();
}
