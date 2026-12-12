const WORLD_SEED = 20261210;
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const wrng = mulberry32(WORLD_SEED);

// ================= MAP LAYOUT =================
const HALF = 300;                 // map runs -300..300 on x and z
const CANVAS = 2048;              // ground texture size
const S = CANVAS/(HALF*2);        // canvas pixels per world unit
const WALL_H = 3.2;
const HOME_TOWN  = { x:0,  z:0, flat:22 };     // starting town
const MIST = { x:95, z:0, flat:26 };     // big city to the east
const LAKE = { x0:28, x1:52, z0:-14, z1:14 };
const ROADS = [
  [0,-5, 0,-200],       // north: Bramble Path up to the Dark Cave
  [0,0, 262,0],         // east: lake bridge, Galeport, Harbor pier
  [0,0, -74,0],         // west: into the forest
  [0,0, 0,208],         // south: to the desert oasis
];
const BUILDINGS = [
  { id:'lab',     name:"SCHOLAR'S LAB", x:-14, z:8,   w:8,  d:7, h:3.2, wall:0xf3e7c9, roof:0x3f7fd9, kind:'home',   npc:'prof'  },
  { id:'house1',  name:'HOUSE',     x:14,  z:8,   w:7,  d:7, h:3,   wall:0xf9d6a8, roof:0xc0392b, kind:'home',   npc:'lass'  },
  { id:'house2',  name:'HOUSE',     x:-14, z:-10, w:7,  d:7, h:3,   wall:0xd9f0ff, roof:0x8e5b2c, kind:'home',   npc:'old'   },
  { id:'center1', name:'HEAL HOUSE', x:14, z:-12, w:9, d:7, h:3.6, wall:0xffffff, roof:0xe53935, kind:'center', npc:'nurse' },
  { id:'house3',  name:'HOUSE',     x:86,  z:-9,  w:7,  d:7, h:3,   wall:0xe6f5c9, roof:0x6d4c41, kind:'home',   npc:'kid'   },
  { id:'center2', name:'HEAL HOUSE', x:84, z:9,  w:9,  d:7, h:3.6, wall:0xffffff, roof:0xe53935, kind:'center', npc:'nurse' },
  { id:'gym',     name:'GYM',       x:110, z:9,  w:11, d:9, h:4.4, wall:0x9fb8d9, roof:0x1e88e5, kind:'gym',    npc:'coral' },
  { id:'harbor1', name:'HOUSE',     x:172, z:-10, w:7,  d:7, h:3,   wall:0xfff1d6, roof:0x2a9d8f, kind:'home',   npc:'kid'   },
  { id:'harbor2', name:'HEAL HOUSE', x:172, z:12, w:9, d:7, h:3.6, wall:0xffffff, roof:0xe53935, kind:'center', npc:'nurse' },
  { id:'oasis1',  name:'HOUSE',     x:-14, z:212, w:7,  d:7, h:3,   wall:0xf4d9a0, roof:0xb5651d, kind:'home',   npc:'lass', link:'x' },
  { id:'oasis2',  name:'HEAL HOUSE', x:14, z:212, w:9, d:7, h:3.6, wall:0xffffff, roof:0xe53935, kind:'center', npc:'nurse', link:'x' },
  { id:'cave',    name:'DARK CAVE', x:0, z:-205, w:10, d:9, h:4,   wall:0x5c5c66, roof:0x33333b, kind:'dungeon', npc:null },
];
// each door sits just in front of its building, facing the nearest road, and gets a short path to it
for(const b of BUILDINGS){
  b.face = b.z > 0 ? -1 : 1;
  b.doorX = b.x;
  b.doorZ = b.z + b.face*(b.d/2 + 1.8);
  if(b.link === 'x') ROADS.push([b.doorX, b.doorZ, 0, b.doorZ]);   // desert: link sideways to the south road
  else ROADS.push([b.doorX, b.doorZ, b.doorX, 0]);
}
// tall grass: wild monsters only appear here
const GRASS_ZONES = [
  { x:-14, z:-44, r:9,  pool:['flitwing','scamper','emberpup'], lv:[3,6] },
  { x:14,  z:-62, r:10, pool:['flitwing','scamper','emberpup'], lv:[3,6] },
  { x:-68, z:-18, r:10, pool:['sporeling','scamper','sparkit'], lv:[4,7] },
  { x:-58, z:16,  r:9,  pool:['sporeling','scamper','sparkit'], lv:[4,7] },
  { x:72,  z:-22, r:9,  pool:['tidling','flitwing','sparkit'],   lv:[6,9] },
  { x:74,  z:24,  r:8,  pool:['tidling','flitwing','sparkit'],   lv:[6,9] },
];
const NO_SPAWN = [{x:0,z:-72,r:6},{x:-64,z:-4,r:5},{x:7,z:-8,r:3},{x:91,z:-2,r:3}];
const ROCKS = [[58,-66],[63,-70],[60,-75],[66,-64]];
