// ================= DATA =================
const TYPES = {
  fire:    { icon:'🔥', color:0xf08030, css:'#f08030', moves:[{n:'Ember',p:40,pp:25,fx:'ember'},{n:'Fire Fang',p:60,pp:15,fx:'firefang'}] },
  water:   { icon:'💧', color:0x6890f0, css:'#6890f0', moves:[{n:'Bubble',p:40,pp:30,fx:'bubble'},{n:'Aqua Jet',p:55,pp:20,fx:'aquajet'}] },
  grass:   { icon:'🌿', color:0x78c850, css:'#78c850', moves:[{n:'Vine Whip',p:45,pp:25,fx:'vinewhip'},{n:'Razor Leaf',p:55,pp:25,fx:'razorleaf'}] },
  electric:{ icon:'⚡', color:0xf8d030, css:'#f8d030', moves:[{n:'Thunder Shock',p:40,pp:30,fx:'thundershock'},{n:'Thunderbolt',p:70,pp:15,fx:'thunderbolt'}] },
  normal:  { icon:'⭐', color:0xa8a878, css:'#a8a878', moves:[{n:'Quick Attack',p:40,pp:30,fx:'quick'},{n:'Body Slam',p:60,pp:15,fx:'bodyslam'}] },
  ground:  { icon:'🪨', color:0xb08850, css:'#b08850', moves:[{n:'Mud Slap',p:40,pp:30,fx:'mud'},{n:'Earthquake',p:70,pp:12,fx:'quake'}] },
};
// CHART[attacker type][defender type] -> multiplier
const CHART = { fire:{grass:2,water:.5}, water:{fire:2,grass:.5,ground:2}, grass:{water:2,fire:.5,ground:2},
  electric:{water:2,grass:.5}, ground:{electric:2,fire:2,grass:.5} };
const SPECIES = [
  { id:'pikachu',    name:'Pikachu',   type:'electric' },
  { id:'charmander', name:'Charmander',type:'fire'     },
  { id:'squirtle',   name:'Squirtle',  type:'water'    },
  { id:'bulbasaur',  name:'Bulbasaur', type:'grass'    },
  { id:'rattata',    name:'Rattata',   type:'normal'   },
  { id:'pidgey',     name:'Pidgey',    type:'normal'   },
  { id:'sandshrew',  name:'Sandshrew', type:'ground'   },
  { id:'diglett',    name:'Diglett',   type:'ground'   },
  { id:'magikarp',   name:'Magikarp',  type:'water'    },
  { id:'psyduck',    name:'Psyduck',   type:'water'    },
  { id:'vulpix',     name:'Vulpix',    type:'fire'     },
  { id:'magnemite',  name:'Magnemite', type:'electric' },
  { id:'oddish',     name:'Oddish',    type:'grass'    },
];
const STARTERS = SPECIES.slice(0,4);
let chosenStarter = null;
const speciesById = id => SPECIES.find(s => s.id === id);

function mkMon(sp, lvl){
  const maxHp = 110 + lvl*14;      // long, drawn-out fights
  return { sp, name:sp.name, type:sp.type, level:lvl, maxHp, hp:maxHp,
    moves:[{n:'Tackle',p:40,pp:35,ppMax:35,fx:'tackle'},
           ...TYPES[sp.type].moves.map(m=>({n:m.n, p:m.p, pp:m.pp, ppMax:m.pp, fx:m.fx}))] };
}

// ================= ITEMS / BAG =================
const ITEMS = {
  potion:      { name:'Potion',       heal:60  },
  superPotion: { name:'Super Potion', heal:140 },
  ball:        { name:"Poké Ball" },
};
const bag = { potion:5, superPotion:2, ball:8 };
