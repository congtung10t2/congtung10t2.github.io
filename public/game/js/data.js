// ================= DATA =================
const TYPES = {
  fire:    { icon:'🔥', color:0xf08030, css:'#f08030', moves:[{n:'Ember',p:40,pp:25,acc:100,fx:'ember',status:null},{n:'Fire Fang',p:60,pp:15,acc:95,fx:'firefang',status:{kind:'burn',chance:.1}}] },
  water:   { icon:'💧', color:0x6890f0, css:'#6890f0', moves:[{n:'Bubble',p:40,pp:30,acc:100,fx:'bubble',status:null},{n:'Aqua Jet',p:55,pp:20,acc:100,fx:'aquajet',status:null}] },
  grass:   { icon:'🌿', color:0x78c850, css:'#78c850', moves:[{n:'Vine Whip',p:45,pp:25,acc:100,fx:'vinewhip',status:null},{n:'Sleep Powder',p:0,pp:10,acc:75,fx:'razorleaf',status:{kind:'sleep',chance:1}}] },
  electric:{ icon:'⚡', color:0xf8d030, css:'#f8d030', moves:[{n:'Thunder Shock',p:40,pp:30,acc:100,fx:'thundershock',status:{kind:'paralyze',chance:.1}},{n:'Thunderbolt',p:70,pp:15,acc:95,fx:'thunderbolt',status:{kind:'paralyze',chance:.1}}] },
  normal:  { icon:'⭐', color:0xa8a878, css:'#a8a878', moves:[{n:'Quick Attack',p:40,pp:30,acc:100,fx:'quick',status:null},{n:'Body Slam',p:60,pp:15,acc:95,fx:'bodyslam',status:{kind:'paralyze',chance:.2}}] },
  ground:  { icon:'🪨', color:0xb08850, css:'#b08850', moves:[{n:'Mud Slap',p:40,pp:30,acc:95,fx:'mud',status:null},{n:'Earthquake',p:70,pp:12,acc:100,fx:'quake',status:null}] },
};
// CHART[attacker type][defender type] -> multiplier
const CHART = { fire:{grass:2,water:.5}, water:{fire:2,grass:.5,ground:2}, grass:{water:2,fire:.5,ground:2},
  electric:{water:2,grass:.5}, ground:{electric:2,fire:2,grass:.5} };
const SPECIES = [
  { id:'pikachu',    name:'Pikachu',   type:'electric', base:{hp:90,spd:14} },
  { id:'charmander', name:'Charmander',type:'fire',     base:{hp:100,spd:10} },
  { id:'squirtle',   name:'Squirtle',  type:'water',    base:{hp:110,spd:9} },
  { id:'bulbasaur',  name:'Bulbasaur', type:'grass',    base:{hp:110,spd:9} },
  { id:'rattata',    name:'Rattata',   type:'normal',   base:{hp:80,spd:13} },
  { id:'pidgey',     name:'Pidgey',    type:'normal',   base:{hp:85,spd:13} },
  { id:'sandshrew',  name:'Sandshrew', type:'ground',   base:{hp:105,spd:8} },
  { id:'diglett',    name:'Diglett',   type:'ground',   base:{hp:75,spd:16} },
  { id:'magikarp',   name:'Magikarp',  type:'water',    base:{hp:70,spd:12} },
  { id:'psyduck',    name:'Psyduck',   type:'water',    base:{hp:100,spd:10} },
  { id:'vulpix',     name:'Vulpix',    type:'fire',     base:{hp:95,spd:12} },
  { id:'magnemite',  name:'Magnemite', type:'electric', base:{hp:90,spd:11} },
  { id:'oddish',     name:'Oddish',    type:'grass',    base:{hp:95,spd:8} },
  // evolutions
  { id:'raichu',     name:'Raichu',    type:'electric', base:{hp:120,spd:18} },
  { id:'charmeleon', name:'Charmeleon',type:'fire',     base:{hp:130,spd:13} },
  { id:'wartortle',  name:'Wartortle', type:'water',    base:{hp:140,spd:11} },
  { id:'ivysaur',    name:'Ivysaur',   type:'grass',    base:{hp:140,spd:11} },
  { id:'raticate',   name:'Raticate',  type:'normal',   base:{hp:110,spd:16} },
  { id:'pidgeotto',  name:'Pidgeotto', type:'normal',   base:{hp:115,spd:16} },
  { id:'gyarados',   name:'Gyarados',  type:'water',    base:{hp:160,spd:14} },
  { id:'gloom',      name:'Gloom',     type:'grass',    base:{hp:125,spd:10} },
  { id:'golduck',    name:'Golduck',   type:'water',    base:{hp:130,spd:14} },
  { id:'ninetales',  name:'Ninetales', type:'fire',     base:{hp:130,spd:16} },
  { id:'sandslash',  name:'Sandslash', type:'ground',   base:{hp:135,spd:12} },
  { id:'dugtrio',    name:'Dugtrio',   type:'ground',   base:{hp:100,spd:20} },
  { id:'magneton',   name:'Magneton',  type:'electric', base:{hp:120,spd:13} },
];
const STARTERS = SPECIES.slice(0,4);
let chosenStarter = null;
const speciesById = id => SPECIES.find(s => s.id === id);

function mkMon(sp, lvl){
  const baseHp = (sp.base && sp.base.hp) || 100;
  const maxHp = baseHp + lvl*12;
  const spd = (sp.base && sp.base.spd) || (8 + lvl);
  return { sp, name:sp.name, type:sp.type, level:lvl, maxHp, hp:maxHp, xp:0, status:null, sleepTurns:0, speed:spd+Math.floor(lvl/2),
    moves:[{n:'Tackle',p:40,pp:35,ppMax:35,fx:'tackle',acc:100,status:null},
           ...TYPES[sp.type].moves.map(m=>({n:m.n, p:m.p, pp:m.pp, ppMax:m.pp, fx:m.fx, acc:(m.acc||100), status:m.status||null }))] };
}

// ================= ITEMS / BAG =================
const ITEMS = {
  potion:      { name:'Potion',       heal:60,  price:100 },
  superPotion: { name:'Super Potion', heal:140, price:250 },
  ball:        { name:"Poké Ball",    price:100 },
  antidote:    { name:'Antidote',     cure:'poison', price:80 },
  awaken:      { name:'Awakening',    cure:'sleep',  price:120 },
  paralyzeHeal:{ name:'Paralyze Heal',cure:'paralyze', price:120 },
};
const bag = { potion:5, superPotion:2, ball:8, antidote:1, awaken:1, paralyzeHeal:1 };
