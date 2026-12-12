// ================= PRE-BATTLE ENTRY =================
let preBattleOpen = false;
let pendingBattle = null;

function startBattle(enemy, trainer){
  if(inBattle || preBattleOpen || !team.length) return;
  const able = team.map((m,i) => ({ m, i })).filter(x => x.m.hp > 0);
  if(!able.length) return;
  if(typeof saveGame==='function') saveGame(); // save before battle
  for(const k in keys) keys[k] = false;
  activeIdx = able[0].i;
  beginBattle(enemy, trainer || null);
}
