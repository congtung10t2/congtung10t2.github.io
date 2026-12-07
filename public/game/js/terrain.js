// ================= TERRAIN =================
function distSeg(px,pz,x1,z1,x2,z2){
  const dx=x2-x1, dz=z2-z1;
  const t = Math.max(0, Math.min(1, ((px-x1)*dx + (pz-z1)*dz) / (dx*dx + dz*dz || 1)));
  return Math.hypot(px-(x1+t*dx), pz-(z1+t*dz));
}
function roadDist(x,z){
  let d = 1e9;
  for(const r of ROADS) d = Math.min(d, distSeg(x,z,r[0],r[1],r[2],r[3]));
  return d;
}
function lakeDist(x,z){
  const dx = Math.max(LAKE.x0-x, 0, x-LAKE.x1), dz = Math.max(LAKE.z0-z, 0, z-LAKE.z1);
  return Math.hypot(dx,dz);
}
function inLake(x,z){ return x > LAKE.x0 && x < LAKE.x1 && z > LAKE.z0 && z < LAKE.z1; }
function baseHill(x,z){
  return 2.4*Math.sin(x*.035+1.3)*Math.cos(z*.03) + 1.6*Math.sin(z*.07 - x*.025) + .8*Math.cos((x+z)*.11);
}
const HARBOR = { x:172, z:0, flat:18 };
const ISLAND = { x0:255, x1:275, z0:-8, z1:8 };          // Captain Wave's island at the end of the pier
function inIsland(x,z){ return x > ISLAND.x0 && x < ISLAND.x1 && z > ISLAND.z0 && z < ISLAND.z1; }
// normal land: rolling hills, flattened around towns and roads, with a mountain in the far north
function landHeight(x,z){
  const d = Math.min(roadDist(x,z)-2,
                     Math.hypot(x-OAK.x, z-OAK.z) - OAK.flat,
                     Math.hypot(x-MIST.x, z-MIST.z) - MIST.flat,
                     Math.hypot(x-HARBOR.x, z-HARBOR.z) - HARBOR.flat,
                     lakeDist(x,z) - 3);
  let h = baseHill(x,z) * Math.max(0, Math.min(1, d/18));
  const peak = Math.max(0, Math.min(1, (-z-215)/15));          // zero near the cave so it stays buildable
  h += 12*Math.exp(-(x*x + (z+262)*(z+262))/2000) * peak;
  return h;
}
function heightAtWorld(x,z){
  if(inLake(x,z)) return -1.2;
  const seaT = inIsland(x,z) ? 0 : Math.max(0, Math.min(1, (x-198)/8));  // shoreline drops into the sea
  const dT = Math.max(0, Math.min(1, (z-140)/10));                        // blend into the desert
  let land = landHeight(x,z);
  if(dT > 0){
    const flat = Math.max(0, Math.min(1, Math.min(roadDist(x,z)-2, Math.hypot(x, z-212)-22) / 14));
    const dunes = 3*Math.sin(x*.05)*Math.cos(z*.04) + 1.2*Math.sin(x*.13 + z*.07);
    land = land*(1-dT) + dunes*flat*dT;
  }
  return land*(1-seaT) + (-2.5)*seaT;
}

function hex(c){ return '#' + c.toString(16).padStart(6,'0'); }
let GROUND_CV = null;
// desert sand in the south and rocky mountain ground in the north
function paintRegions(g, P){
  const sandTop = P(160);
  const dg = g.createLinearGradient(0, P(138), 0, sandTop);
  dg.addColorStop(0, 'rgba(230,201,138,0)'); dg.addColorStop(1, 'rgba(230,201,138,1)');
  g.fillStyle = dg; g.fillRect(0, P(138), CANVAS, sandTop - P(138));
  g.fillStyle = '#e6c98a'; g.fillRect(0, sandTop, CANVAS, CANVAS - sandTop);
  for(let i=0;i<3500;i++){
    g.fillStyle = Math.random() < .5 ? 'rgba(190,150,90,.25)' : 'rgba(255,238,190,.28)';
    g.beginPath(); g.arc(Math.random()*CANVAS, sandTop + Math.random()*(CANVAS-sandTop), 2+Math.random()*5, 0, Math.PI*2); g.fill();
  }
  const rockBot = P(-168);
  g.fillStyle = '#6f757d'; g.fillRect(0, 0, CANVAS, rockBot);
  for(let i=0;i<3500;i++){
    g.fillStyle = Math.random() < .5 ? 'rgba(60,64,72,.35)' : 'rgba(175,181,190,.25)';
    g.beginPath(); g.arc(Math.random()*CANVAS, Math.random()*rockBot, 2+Math.random()*5, 0, Math.PI*2); g.fill();
  }
}
// the sea east of the lake, the shoreline, the pier and Harbor Island
function paintSea(g, P){
  g.fillStyle = '#e9d9a0'; g.fillRect(P(193), 0, (198-193)*S, CANVAS);
  g.fillStyle = '#2f7fc1'; g.fillRect(P(198), 0, CANVAS - P(198), CANVAS);
  for(let i=0;i<1500;i++){
    g.fillStyle = Math.random() < .5 ? 'rgba(180,230,255,.35)' : 'rgba(20,80,140,.3)';
    g.beginPath(); g.arc(P(198)+Math.random()*(CANVAS-P(198)), Math.random()*CANVAS, 2+Math.random()*4, 0, Math.PI*2); g.fill();
  }
  g.fillStyle = '#9a6a35'; g.fillRect(P(198), P(-3), (255-198)*S, 6*S);          // pier planks
  g.fillStyle = '#e9d9a0'; g.fillRect(P(ISLAND.x0), P(ISLAND.z0), (ISLAND.x1-ISLAND.x0)*S, (ISLAND.z1-ISLAND.z0)*S);
}
function paintGround(){
  const cv = document.createElement('canvas'); cv.width = CANVAS; cv.height = CANVAS;
  const g = cv.getContext('2d');
  const P = v => (v + HALF) * S;
  g.fillStyle = '#5fa843'; g.fillRect(0,0,CANVAS,CANVAS);
  for(let i=0;i<9000;i++){
    g.fillStyle = Math.random()<.5 ? 'rgba(40,90,30,.22)' : 'rgba(170,220,110,.2)';
    g.beginPath(); g.arc(Math.random()*1024, Math.random()*1024, 2+Math.random()*6, 0, Math.PI*2); g.fill();
  }
  for(const z of GRASS_ZONES){
    const gr = g.createRadialGradient(P(z.x),P(z.z),0,P(z.x),P(z.z),z.r*S);
    gr.addColorStop(0,'rgba(25,80,20,.95)'); gr.addColorStop(1,'rgba(25,80,20,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(P(z.x),P(z.z),z.r*S,0,Math.PI*2); g.fill();
  }
  paintRegions(g, P);
  g.fillStyle = '#e6d59a';
  g.fillRect(P(LAKE.x0-1.5), P(LAKE.z0-1.5), (LAKE.x1-LAKE.x0+3)*S, (LAKE.z1-LAKE.z0+3)*S);
  g.fillStyle = '#3a8fd6';
  g.fillRect(P(LAKE.x0), P(LAKE.z0), (LAKE.x1-LAKE.x0)*S, (LAKE.z1-LAKE.z0)*S);
  g.lineCap = 'round';
  const stroke = (r, w, col) => { g.strokeStyle = col; g.lineWidth = w*S; g.beginPath();
    g.moveTo(P(r[0]),P(r[1])); g.lineTo(P(r[2]),P(r[3])); g.stroke(); };
  for(const r of ROADS) stroke(r, 5.6, '#b58d4e');
  for(const r of ROADS) stroke(r, 4, '#dcb878');
  g.fillStyle = '#9a6a35'; g.fillRect(P(LAKE.x0), P(-3), (LAKE.x1-LAKE.x0)*S, 6*S);     // bridge planks
  paintSea(g, P);
  for(const t of [OAK, MIST, HARBOR]){ g.fillStyle = '#e0c28a'; g.beginPath(); g.arc(P(t.x),P(t.z),6*S,0,Math.PI*2); g.fill(); }
  const fl = ['#ffffff','#ffe066','#ff8fb1','#c39bff'];
  for(let i=0;i<2000;i++){ g.fillStyle = fl[i%4]; g.fillRect(Math.random()*CANVAS, Math.random()*CANVAS, 4, 4); }
  for(const b of BUILDINGS){ g.fillStyle = hex(b.roof); g.fillRect(P(b.x-b.w/2), P(b.z-b.d/2), b.w*S, b.d*S); }
  return cv;
}
GROUND_CV = paintGround();
