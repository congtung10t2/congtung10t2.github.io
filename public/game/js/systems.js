// ================= GAME SYSTEMS (progression, economy, dex, quests, settings) =================
const GS = {
  money: 300,
  difficulty: 'normal', // easy | normal | hard
  randomizer: false,
  dayNight: true,
  achievements: {},
  dexSeen: {},
  dexCaught: {},
  badges: {},
  flags: {}, // story/side flags
  sideQuests: {},
  shopStock: { potion: 999, superPotion: 999, ball: 999 },
  clockMin: 8 * 60, // in-game minutes
};

const DIFF = {
  easy:   { dmgTaken:.8, dmgDealt:1.2, money:1.3, xp:1.3 },
  normal: { dmgTaken:1,  dmgDealt:1,   money:1,   xp:1   },
  hard:   { dmgTaken:1.25,dmgDealt:.85,money:.8,  xp:.85 },
};
const diff = () => DIFF[GS.difficulty] || DIFF.normal;

function addMoney(n){ GS.money = Math.max(0, GS.money + n); if(typeof refreshQuest==='function') refreshQuest(); if(typeof scheduleSave==='function') scheduleSave(400); }
function spendMoney(n){ if(GS.money < n) return false; GS.money -= n; if(typeof refreshQuest==='function') refreshQuest(); if(typeof scheduleSave==='function') scheduleSave(400); return true; }

function xpToNext(lvl){ return 18 + lvl * 12; }
function gainXp(mon, amount){
  amount = Math.max(1, Math.floor(amount * diff().xp));
  mon.xp = (mon.xp || 0) + amount;
  const ups = [];
  while(mon.xp >= xpToNext(mon.level)){
    mon.xp -= xpToNext(mon.level);
    mon.level++;
    mon.maxHp += 10;
    mon.hp = Math.min(mon.maxHp, mon.hp + 10);
    // learn/evolve check
    const evo = maybeEvolve(mon);
    if(evo) ups.push({ level:mon.level, evo });
    else ups.push({ level:mon.level });
  }
  return { gained:amount, ups };
}

const EVOS = {
  sparkit:   { at:16, to:'arcanox' },
  emberpup:{ at:16, to:'pyreclaw' },
  tidling:  { at:16, to:'tideback' },
  sporeling: { at:16, to:'verdantyr' },
  scamper:   { at:14, to:'gritfang' },
  flitwing:    { at:14, to:'galewing' },
  fizzlefin:  { at:15, to:'krakenjaw' },
  mosskin:    { at:16, to:'bloomshade' },
  mireling:   { at:16, to:'mirelisk' },
  emberfox:    { at:16, to:'solflame' },
  dunepaw: { at:16, to:'cragspine' },
  muddling:   { at:16, to:'deepdelver' },
  orbiter: { at:16, to:'stormcore' },
  devilghost: { at:18, to:'archghost' },
};
function maybeEvolve(mon){
  const e = EVOS[mon.sp.id];
  if(!e || mon.level < e.at) return null;
  const ns = speciesById(e.to);
  if(!ns) return null;
  const oldName = mon.name;
  mon.sp = ns; mon.name = ns.name; mon.type = ns.type;
  // refresh moves to include type moves of new species while keeping tackle
  const base = mon.moves && mon.moves[0] ? [mon.moves[0]] : [{n:'Tackle',p:40,pp:35,ppMax:35,fx:'tackle'}];
  mon.moves = base.concat(TYPES[ns.type].moves.map(m=>({n:m.n, p:m.p, pp:m.pp, ppMax:m.pp, fx:m.fx, acc:(m.acc||100), status:m.status||null })));
  GS.dexSeen[ns.id]=true; GS.dexCaught[ns.id]=true;
  unlockAch('evolve','Evolution!', 'Evolve a monster.');
  return { from:oldName, to:ns.name };
}

function ensureMonFields(m){
  if(m.xp == null) m.xp = 0;
  if(m.status == null) m.status = null; // poison|paralyze|sleep
  if(m.sleepTurns == null) m.sleepTurns = 0;
  if(m.speed == null) m.speed = 8 + (m.level||1) + ((m.type==='electric'||m.type==='fire')?2:0);
  if(m.moves) m.moves.forEach(mv=>{ if(mv.acc==null) mv.acc=100; if(mv.status===undefined) mv.status=null; if(mv.ppMax==null) mv.ppMax=mv.pp; });
  return m;
}

function markSeen(id){ GS.dexSeen[id]=true; }
function markCaught(id){ GS.dexSeen[id]=true; GS.dexCaught[id]=true; unlockAch('catch1','First Catch','Catch a monster.'); if(Object.keys(GS.dexCaught).length>=5) unlockAch('catch5','Collector','Catch 5 species.'); if(typeof scheduleSave==='function') scheduleSave(400); }
function dexCount(){ return { seen:Object.keys(GS.dexSeen).length, caught:Object.keys(GS.dexCaught).length, total:SPECIES.length }; }

function unlockAch(id, name, desc){
  if(GS.achievements[id]) return false;
  GS.achievements[id] = { name, desc, at: Date.now() };
  if(typeof showZone==='function') showZone(`Achievement: ${name}`);
  if(typeof scheduleSave==='function') scheduleSave(200);
  return true;
}
function achList(){ return Object.values(GS.achievements); }

function buyItem(id){
  const it = ITEMS[id]; if(!it || !it.price) return false;
  if(GS.money < it.price) return false;
  GS.money -= it.price; bag[id] = (bag[id]||0)+1;
  if(typeof refreshQuest==='function') refreshQuest(); if(typeof scheduleSave==='function') scheduleSave(200); return true;
}

function gameClockStr(){
  const m = ((GS.clockMin%1440)+1440)%1440;
  const h = Math.floor(m/60), mm = m%60;
  return `${String(h).padStart(2,'0')}:${String(mm).padStart(2,'0')}`;
}
function isNight(){
  const h = Math.floor((((GS.clockMin%1440)+1440)%1440)/60);
  return h >= 20 || h < 6;
}
function tickClock(dt){
  // 1 real second = 1 in-game minute
  GS.clockMin = (GS.clockMin + dt*60) % 1440;
}
