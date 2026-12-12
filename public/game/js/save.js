// ================= SAVE / LOAD (localStorage) =================
const SAVE_KEY = 'monsterlands-save-v1';
const SAVE_VERSION = 3;
function readRawSave(){
  return localStorage.getItem(SAVE_KEY);
}
let saveTimer = null;

function hasSave(){
  try{ return !!readRawSave(); }catch(e){ return false; }
}
function clearSave(){
  try{ localStorage.removeItem(SAVE_KEY); }catch(e){}
}
function scheduleSave(delay){
  if(!gameOn) return;
  if(saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(saveGame, delay == null ? 400 : delay);
}
function serializeMon(m){
  return {
    id: m.sp.id, name: m.name, type: m.type, level: m.level,
    maxHp: m.maxHp, hp: m.hp, xp: m.xp||0,
    status: m.status||null, sleepTurns: m.sleepTurns||0, speed: m.speed||10,
    moves: m.moves.map(v => ({ n:v.n, p:v.p, pp:v.pp, ppMax:v.ppMax, fx:v.fx, acc:v.acc==null?100:v.acc, status:v.status||null }))
  };
}
function deserializeMon(d){
  const sp = speciesById(d.id);
  if(!sp) return null;
  const m = {
    sp, name: d.name || sp.name, type: d.type || sp.type,
    level: d.level|0, maxHp: d.maxHp|0, hp: d.hp|0, xp: d.xp|0,
    status: d.status||null, sleepTurns: d.sleepTurns|0, speed: d.speed|| (8+(d.level|0)),
    moves: (d.moves||[]).map(v => ({ n:v.n, p:v.p|0, pp:v.pp|0, ppMax:(v.ppMax|0)|| (v.pp|0), fx:v.fx, acc:v.acc==null?100:v.acc, status:v.status||null }))
  };
  return ensureMonFields(m);
}
function saveGame(){
  if(!gameOn || inBattle || preBattleOpen) return;
  try{
    const data = {
      v: SAVE_VERSION,
      starter: chosenStarter ? chosenStarter.id : null,
      team: team.map(serializeMon),
      activeIdx,
      bag: { ...bag },
      beaten: Array.from(beaten),
      world: { id: (curBuilding && W && !W.outdoor) ? curBuilding.id : 'outdoor' },
      player: { x: player.pos.x, z: player.pos.z, dir: player.dir || 0 },
      pickups: (OUT && OUT.pickups ? OUT.pickups.map(p => !!p.taken) : []),
      gs: {
        money:GS.money, difficulty:GS.difficulty, randomizer:GS.randomizer, dayNight:GS.dayNight,
        achievements:GS.achievements, dexSeen:GS.dexSeen, dexCaught:GS.dexCaught, badges:GS.badges,
        flags:GS.flags, sideQuests:GS.sideQuests, clockMin:GS.clockMin
      }
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  }catch(e){}
}
function loadGame(){
  try{
    const raw = readRawSave();
    if(!raw) return null;
    const d = JSON.parse(raw);
    if(!d || (d.v|0) !== SAVE_VERSION || !Array.isArray(d.team) || !d.team.length) return null;
    return d;
  }catch(e){ return null; }
}
function applySave(d){
  chosenStarter = d.starter ? speciesById(d.starter) : null;
  team = d.team.map(deserializeMon).filter(Boolean);
  if(!team.length) return false;
  activeIdx = Math.min(Math.max(0, d.activeIdx|0), team.length-1);
  if(team[activeIdx].hp <= 0){
    const alt = team.findIndex(m => m.hp > 0);
    if(alt >= 0) activeIdx = alt;
  }
  const db = d.bag || {};
  bag.potion = Math.max(0, db.potion|0);
  bag.superPotion = Math.max(0, db.superPotion|0);
  bag.ball = Math.max(0, db.ball|0);
  bag.antidote = Math.max(0, db.antidote|0);
  bag.awaken = Math.max(0, db.awaken|0);
  bag.paralyzeHeal = Math.max(0, db.paralyzeHeal|0);

  beaten.clear();
  (d.beaten || []).forEach(id => { if(typeof id === 'string') beaten.add(id); });

  // systems
  const gs = d.gs || {};
  GS.money = typeof gs.money==='number' ? gs.money : 300;
  GS.difficulty = gs.difficulty || 'normal';
  GS.randomizer = !!gs.randomizer;
  GS.dayNight = gs.dayNight !== false;
  GS.achievements = gs.achievements || {};
  GS.dexSeen = gs.dexSeen || {};
  GS.dexCaught = gs.dexCaught || {};
  GS.badges = gs.badges || {};
  GS.flags = gs.flags || {};
  GS.sideQuests = gs.sideQuests || {};
  GS.clockMin = typeof gs.clockMin==='number' ? gs.clockMin : 8*60;

  // ensure dex has current team
  team.forEach(m=>{ GS.dexSeen[m.sp.id]=true; GS.dexCaught[m.sp.id]=true; });

  // restore pickups
  if(OUT && OUT.pickups && Array.isArray(d.pickups)){
    OUT.pickups.forEach((p, i) => {
      if(d.pickups[i]){ p.taken = true; if(p.mesh && p.mesh.parent) p.mesh.parent.remove(p.mesh); }
    });
  }
  // hide markers for beaten trainers
  ALL_NPCS.forEach(n => { if(n.trainer && beaten.has(n.trainer) && n.marker) n.marker.visible = false; });

  gameOn = true;
  const px = d.player && typeof d.player.x === 'number' ? d.player.x : 0;
  const pz = d.player && typeof d.player.z === 'number' ? d.player.z : 6;
  const worldId = d.world && d.world.id ? d.world.id : 'outdoor';
  if(worldId !== 'outdoor'){
    const b = BUILDINGS.find(x => x.id === worldId);
    if(b){ curBuilding = b; gotoWorld(getInterior(b), px, pz); }
    else gotoWorld(OUT, px, pz);
  } else {
    gotoWorld(OUT, px, pz);
  }
  if(d.player && typeof d.player.dir === 'number') player.dir = d.player.dir;
  renderTeam();
  refreshQuest();
  return true;
}
function resetRuntimeState(){
  beaten.clear();
  bag.potion = 5; bag.superPotion = 2; bag.ball = 8; bag.antidote=1; bag.awaken=1; bag.paralyzeHeal=1;
  GS.money = 300; GS.difficulty = GS.difficulty || 'normal'; GS.randomizer = !!GS.randomizer; GS.dayNight = true;
  GS.achievements={}; GS.dexSeen={}; GS.dexCaught={}; GS.badges={}; GS.flags={}; GS.sideQuests={}; GS.clockMin=8*60;
  if(OUT && OUT.pickups){
    OUT.pickups.forEach(p => { p.taken = false; if(p.mesh && !p.mesh.parent) OUT.scene.add(p.mesh); });
  }
  ALL_NPCS.forEach(n => { if(n.trainer && n.marker) n.marker.visible = true; n.lastHeal = 0; });
}
function startNewGame(){
  clearSave();
  const keepDiff = GS.difficulty, keepRand = GS.randomizer, keepDay = GS.dayNight;
  resetRuntimeState();
  GS.difficulty = keepDiff; GS.randomizer = keepRand; GS.dayNight = keepDay;
  team = [ ensureMonFields(mkMon(chosenStarter, 5)) ];
  activeIdx = 0;
  GS.dexSeen[chosenStarter.id]=true; GS.dexCaught[chosenStarter.id]=true;
  gameOn = true;
  gotoWorld(OUT, 0, 6);
  renderTeam();
  refreshQuest();
  saveGame();
  playIntro();
}
function continueGame(){
  const d = loadGame();
  if(!d || !applySave(d)) { showNewGamePane(); return; }
  // skip intro for continue; just show world
  $('title').classList.add('out');
  setTimeout(()=> { $('title').style.display = 'none'; }, 400);
  $('fade').classList.remove('on');
  showZone(W.outdoor ? zoneName(player.pos.x, player.pos.z) : W.name);
}
function resetGameFromMenu(){
  if(!confirm('Delete saved progress and start a new game?')) return;
  clearSave();
  location.reload();
}

addEventListener('beforeunload', () => { if(gameOn && !inBattle && !preBattleOpen) saveGame(); });
