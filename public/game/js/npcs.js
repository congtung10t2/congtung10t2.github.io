// ================= TRAINERS, NPCs, DIALOG DATA =================
const TRAINERS = {
  tim:   { name:'Sighter Tim', team:[['flitwing',5],['scamper',5]],
           before:['Hey! You look like a new trainer!','Let\'s battle!'],
           after:['Aww, you\'re stronger than me...'] },
  jo:    { name:'Pathfinder Jo', team:[['sporeling',7],['scamper',7]],
           before:['Rrgh! Nobody passes Pathfinder Jo!'],
           after:['Fine, you may pass...'] },
  coral: { name:'Warden Coral', team:[['tidling',10],['sparkit',10],['emberpup',11]],
           before:['Welcome to the Galeport Gym!','Show me what you can do!'],
           after:['You earned the Galeport Badge. Take care!'] },
  wave:  { name:'Tidewarden Wave', team:[['fizzlefin',8],['mireling',9],['tidling',10]],
           before:['Ahoy! The open sea is MY territory.','Prove you can handle the waves!'],
           after:['The tide is turning... You win, trainer!'] },
  dune:  { name:'Dunewarden Dune', team:[['dunepaw',11],['muddling',11],['scamper',12]],
           before:['This desert is harsh. Are you tough enough?'],
           after:['The sand shifts in your favor now. Go on!'] },
  guardian: { name:'Warden Rex', team:[['muddling',13],['orbiter',13],['dunepaw',14]],
           before:['Halt! Only the strong may go deeper into the dark.'],
           after:['Impressive. Go on, deeper into the cave...'] },
  vale:  { name:'Grand Warden Vale', team:[['emberfox',16],['orbiter',16],['mosskin',16],['emberpup',17],['devilghost',18]],
           before:['So you reached the deepest cave. I am Grand Warden Vale!','Let\'s see your true power!'],
           after:['You have beaten the Champion. Welcome to the top!'] },
};
// the story: beat each trainer in order (any order works, this is the suggested path)
const STORY = [
  ['tim',      'Sighter Tim',  'Beat Sighter Tim on Bramble Path'],
  ['jo',       'Pathfinder Jo',         'Beat Pathfinder Jo in the Hollow Wood'],
  ['coral',    'Warden Coral',     'Beat Warden Coral at the Galeport Gym'],
  ['wave',     'Tidewarden Wave',     'Beat Tidewarden Wave on the island in the sea'],
  ['dune',     'Dunewarden Dune',      'Beat Dunewarden Dune in the Ashen Dunes'],
  ['guardian', 'Warden Rex',     'Get past Warden Rex in the Dark Cave'],
  ['vale',     'Grand Warden Vale',    'Defeat Grand Warden Vale, deepest in the cave'],
];
const currentObjective = () => { const o = STORY.find(([id]) => !beaten.has(id)); return o ? o[2] : null; };
const OUT_NPCS = [
  { name:'Villager', x:7, z:-8, shirt:0xffb74d,
    lines:['The road north leads to Bramble Path.','Watch out for tall grass. Wild monsters hide there!'] },
  { name:'Healer Sable', x:19, z:-5, shirt:0xff8fb1, hat:0xffffff, heal:true, talkR:3.4, cooldown:90000,
    lines:['Hello, trainer! I can heal your monsters for free.','Come back and see me any time. Your team needs a rest between battles.'] },
  { name:'Trader Pell', x:14, z:16, shirt:0x6d9eeb, shop:true,
    lines:['Welcome to the Supply Depot!','Need supplies for your adventure?'] },
  { name:'Sailor', x:91, z:-2, shirt:0x42a5f5,
    lines:['The lake bridge is the quickest way to Galeport.','Rumor: rare monsters appear at night.'] },
  { name:'Sighter Tim', x:0, z:-72, shirt:0x7cb342, trainer:'tim' },
  { name:'Pathfinder Jo', x:-64, z:-4, shirt:0x8d6e63, trainer:'jo' },
  { name:'Tidewarden Wave', x:265, z:-3, shirt:0x1e88e5, trainer:'wave' },
  { name:'Dunewarden Dune', x:0, z:186, shirt:0xc0a060, trainer:'dune' },
  { name:'Ranger Mira', x:-20, z:-90, shirt:0x66bb6a,
    lines:()=>{ updateSideQuests(); const s=GS.sideQuests.herbs; if(s && s.done && !s.claimed) return ['You found the forest herb! Claim your reward in the menu (Quests).']; return ['I lost a herb near the forest road. If you find a Super Potion there, check your Quests!']; } },
];
function profLines(){
  const o = currentObjective();
  if(!o) return ['You beat the whole story! Incredible!','You are a true Monsterlands champion!'];
  return ['Welcome, trainer! Here is your next goal:', o,
          'You have beaten ' + beaten.size + ' of ' + STORY.length + ' trainers so far.'];
}
const INT_NPCS = {
  prof:  { name:'Warden Elara', x:-3, z:-1, shirt:0xf5f5f5, hat:0x9e9e9e, lines:profLines },
  lass:  { name:'Lass', x:3, z:-0.5, shirt:0xff77aa, lines:['Galeport has a big gym. Warden Coral is tough!'] },
  old:   { name:'Grandpa', x:-3, z:-0.5, shirt:0x9e7e3f, lines:['Back in my day, we walked everywhere!'] },
  kid:   { name:'Kid', x:3, z:-0.5, shirt:0x4caf50, lines:['Tall grass hides the wildest monsters!'] },
  nurse: { name:'Healer Sable', x:0, z:-2.6, shirt:0xff8fb1, heal:true, talkR:3.4,
           lines:['Welcome to the HEAL HOUSE!','Shall I heal your monsters?'] },
  coral: { name:'Warden Coral', x:0, z:-2.8, shirt:0x1e88e5, hat:0x0d47a1, trainer:'coral' },
};

// ================= NPC HELPERS =================
const ALL_NPCS = [];
function bangSprite(txt, col){
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const c = cv.getContext('2d');
  c.font = 'bold 48px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.strokeStyle = '#222'; c.lineWidth = 6; c.strokeText(txt, 32, 34);
  c.fillStyle = col; c.fillText(txt, 32, 34);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:new THREE.CanvasTexture(cv), transparent:true }));
  s.position.y = 3.0; s.scale.set(1,1,1);
  return s;
}
function makeNPC(parent, d, x, z, y, wld){
  const g = new THREE.Group();
  g.position.set(x, y, z);
  bx(.8,1,.5, d.shirt, 0,1,0, g);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.42,16,16), new THREE.MeshLambertMaterial({ color:0xffcc99 }));
  head.position.y = 1.95; head.castShadow = true; g.add(head);
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(.45,.48,.25,16), new THREE.MeshLambertMaterial({ color:d.hat || 0x5a3b1e }));
  hat.position.y = 2.25; g.add(hat);
  bx(.7,.6,.45, 0x2b3a67, 0,.3,0, g);
  let marker = null;
  if(d.trainer){ marker = bangSprite('!', '#ffd600'); g.add(marker); }
  if(d.heal){ marker = bangSprite('+', '#43a047'); g.add(marker); }
  if(d.shop){ marker = bangSprite('$', '#4fc3f7'); g.add(marker); }
  parent.add(g);
  const npc = { name:d.name, x, z, mesh:g, lines:d.lines, trainer:d.trainer, heal:d.heal, shop:d.shop,
                talkR:d.talkR || 2.8, marker, cooldown:d.cooldown || 0, lastHeal:0 };
  wld.npcs.push(npc);
  ALL_NPCS.push(npc);
  return npc;
}
