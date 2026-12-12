// ================= DATA =================
const TYPES = {
  fire:    { icon:'🔥', color:0xf08030, css:'#f08030', moves:[{n:'Cinder',p:40,pp:25,acc:100,fx:'ember',status:null},{n:'Flame Bite',p:60,pp:15,acc:95,fx:'firefang',status:{kind:'burn',chance:.1}}] },
  water:   { icon:'💧', color:0x6890f0, css:'#6890f0', moves:[{n:'Aqua Bubble',p:40,pp:30,acc:100,fx:'bubble',status:null},{n:'Riptide',p:55,pp:20,acc:100,fx:'aquajet',status:null}] },
  grass:   { icon:'🌿', color:0x78c850, css:'#78c850', moves:[{n:'Bramble Lash',p:45,pp:25,acc:100,fx:'vinewhip',status:null},{n:'Spore Cloud',p:0,pp:10,acc:75,fx:'razorleaf',status:{kind:'sleep',chance:1}}] },
  electric:{ icon:'⚡', color:0xf8d030, css:'#f8d030', moves:[{n:'Spark Arc',p:40,pp:30,acc:100,fx:'thundershock',status:{kind:'paralyze',chance:.1}},{n:'Arc Bolt',p:70,pp:15,acc:95,fx:'thunderbolt',status:{kind:'paralyze',chance:.1}}] },
  normal:  { icon:'⭐', color:0xa8a878, css:'#a8a878', moves:[{n:'Swift Jab',p:40,pp:30,acc:100,fx:'quick',status:null},{n:'Weight Blow',p:60,pp:15,acc:95,fx:'bodyslam',status:{kind:'paralyze',chance:.2}}] },
  shadow:  { icon:'👻', color:0x7a3fb0, css:'#7a3fb0', moves:[{n:'Hex Bolt',p:45,pp:25,acc:100,fx:'hex',status:{kind:'poison',chance:.2}},{n:'Soul Drain',p:70,pp:12,acc:95,fx:'drain',status:null}] },
  ground:  { icon:'🪨', color:0xb08850, css:'#b08850', moves:[{n:'Mud Sling',p:40,pp:30,acc:95,fx:'mud',status:null},{n:'Tremor',p:70,pp:12,acc:100,fx:'quake',status:null}] },
};
const SPECIES = [
  { id:'sparkit',    name:'Sparkit',   type:'electric', base:{hp:90,spd:14} },
  { id:'emberpup',   name:'Emberpup',  type:'fire',     base:{hp:100,spd:10} },
  { id:'tidling',    name:'Tidling',   type:'water',    base:{hp:110,spd:9} },
  { id:'sporeling',  name:'Sporeling', type:'grass',    base:{hp:110,spd:9} },
  { id:'scamper',    name:'Scamper',   type:'normal',   base:{hp:80,spd:13} },
  { id:'flitwing',   name:'Flitwing',  type:'normal',   base:{hp:85,spd:13} },
  { id:'dunepaw',    name:'Dunepaw',   type:'ground',   base:{hp:105,spd:8} },
  { id:'muddling',   name:'Muddling',  type:'ground',   base:{hp:75,spd:16} },
  { id:'fizzlefin',  name:'Fizzlefin', type:'water',    base:{hp:70,spd:12} },
  { id:'mireling',   name:'Mireling',  type:'water',    base:{hp:100,spd:10} },
  { id:'emberfox',   name:'Emberfox',  type:'fire',     base:{hp:95,spd:12} },
  { id:'orbiter',    name:'Orbiter',   type:'electric', base:{hp:90,spd:11} },
  { id:'mosskin',    name:'Mosskin',   type:'grass',    base:{hp:95,spd:8} },
  // evolutions
  { id:'arcanox',    name:'Arcanox',   type:'electric', base:{hp:120,spd:18} },
  { id:'pyreclaw',   name:'Pyreclaw',  type:'fire',     base:{hp:130,spd:13} },
  { id:'tideback',   name:'Tideback',  type:'water',    base:{hp:140,spd:11} },
  { id:'verdantyr',  name:'Verdantyr', type:'grass',    base:{hp:140,spd:11} },
  { id:'gritfang',   name:'Gritfang',  type:'normal',   base:{hp:110,spd:16} },
  { id:'galewing',   name:'Galewing',  type:'normal',   base:{hp:115,spd:16} },
  { id:'krakenjaw',  name:'Krakenjaw', type:'water',    base:{hp:160,spd:14} },
  { id:'bloomshade', name:'Bloomshade',type:'grass',    base:{hp:125,spd:10} },
  { id:'mirelisk',   name:'Mirelisk',  type:'water',    base:{hp:130,spd:14} },
  { id:'solflame',   name:'Solflame',  type:'fire',     base:{hp:130,spd:16} },
  { id:'cragspine',  name:'Cragspine', type:'ground',   base:{hp:135,spd:12} },
  { id:'deepdelver', name:'Deepdelver',type:'ground',   base:{hp:100,spd:20} },
  { id:'stormcore',  name:'Stormcore', type:'electric', base:{hp:120,spd:13} },
  // devil ghosts (shadow type)
  { id:'devilghost', name:'Devil Ghost',type:'shadow',  base:{hp:95,spd:15} },
  { id:'archghost',  name:'Arch Ghost', type:'shadow',  base:{hp:140,spd:17} },
];
const STARTERS = SPECIES.slice(0,4);
let chosenStarter = null;
const speciesById = id => SPECIES.find(s => s.id === id);

function mkMon(sp, lvl){
  const baseHp = (sp.base && sp.base.hp) || 100;
  const maxHp = baseHp + lvl*12;
  const spd = (sp.base && sp.base.spd) || (8 + lvl);
  return { sp, name:sp.name, type:sp.type, level:lvl, maxHp, hp:maxHp, xp:0, status:null, sleepTurns:0, speed:spd+Math.floor(lvl/2),
    moves:[{n:'Strike',p:40,pp:35,ppMax:35,fx:'tackle',acc:100,status:null},
           ...TYPES[sp.type].moves.map(m=>({n:m.n, p:m.p, pp:m.pp, ppMax:m.pp, fx:m.fx, acc:(m.acc||100), status:m.status||null }))] };
}

// ================= ITEMS / BAG =================
const ITEMS = {
  potion:      { name:'Minor Tonic',    heal:60,  price:100 },
  superPotion: { name:'Greater Tonic',  heal:140, price:250 },
  ball:        { name:'Soul Gem',    price:100 },
  antidote:    { name:'Warding Salve',  cure:'poison', price:80 },
  awaken:      { name:'Waking Charm',   cure:'sleep',  price:120 },
  paralyzeHeal:{ name:'Grounding Charm',cure:'paralyze', price:120 },
};
const bag = { potion:5, superPotion:2, ball:8, antidote:1, awaken:1, paralyzeHeal:1 };

const MASTER_SKILLS = [
  { id:'bolt', name:'Arcane Bolt', kind:'damage', power:50, pp:4, fx:'arcane', desc:'50 power arcane strike' },
  { id:'mend', name:'Mend',        kind:'heal',   heal:60, pp:3, fx:'mend',   desc:'Heal Master 60 HP' },
  { id:'ward', name:'Ward',        kind:'ward',   pp:3,     fx:'ward',   desc:'Halve incoming damage for 1 turn' },
];