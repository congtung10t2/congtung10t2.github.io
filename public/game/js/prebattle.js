// ================= PRE-BATTLE POKÉMON SELECT =================
let preBattleOpen = false;
let pendingBattle = null;

function startBattle(enemy, trainer){
  if(inBattle || preBattleOpen || !team.length) return;
  const able = team.map((m,i) => ({ m, i })).filter(x => x.m.hp > 0);
  if(!able.length) return;
  if(typeof saveGame==='function') saveGame(); // save before battle
  for(const k in keys) keys[k] = false;
  if(able.length === 1){
    activeIdx = able[0].i;
    beginBattle(enemy, trainer || null);
    return;
  }

  pendingBattle = { enemy, trainer: trainer || null };
  preBattleOpen = true;
  setOverworldUI(false);
  renderPreBattle();
  $('preBattle').classList.add('show');
}

function renderPreBattle(){
  if(!pendingBattle) return;
  const { enemy, trainer } = pendingBattle;
  const enemyPic = PORTRAITS[enemy.sp.id] ? `<img class="pbEnemyPic" src="${PORTRAITS[enemy.sp.id]}" alt="${enemy.name}">` : '';
  const lead = trainer ? `${trainer.name} wants to battle!` : `A wild ${enemy.name} appeared!`;
  const cards = team.map((m,i)=>{
    const pct = Math.max(0, m.hp/m.maxHp*100);
    const pic = PORTRAITS[m.sp.id] ? `<img src="${PORTRAITS[m.sp.id]}" alt="${m.name}">` : '';
    const dis = m.hp <= 0 ? 'disabled' : '';
    const tags = `${i===activeIdx?' • LEAD':''}${m.hp<=0?' • FAINTED':''}`;
    return `<button class="pbCard ${i===activeIdx?'lead':''}" ${dis} onclick="chooseBattleMon(${i})">
      ${pic}
      <div class="pbInfo">
        <div class="pbName"><b>${m.name}</b><span>Lv${m.level}</span></div>
        ${typeBadge(m.type)}
        <div class="miniHp"><div class="miniFill" style="width:${pct}%;background:${hpColor(pct)}"></div></div>
        <div class="pbHp">${Math.max(0,m.hp)}/${m.maxHp} HP${tags}</div>
      </div>
    </button>`;
  }).join('');
  $('preBattle').innerHTML = `<div class="pbWrap">
    <div class="pbTitle">CHOOSE YOUR POKÉMON</div>
    <div class="pbOpp">
      ${enemyPic}
      <div class="pbOppText">
        <div class="pbLead">${lead}</div>
        <div class="pbEnemyName"><b>${enemy.name}</b>${typeBadge(enemy.type)}<span class="blv">Lv${enemy.level}</span></div>
      </div>
    </div>
    <div class="pbList">${cards}</div>
    <p class="pbHint">Choose who leads your team — fainted Pokémon can't battle</p>
  </div>`;
}

window.chooseBattleMon = function(i){
  if(!preBattleOpen || !pendingBattle) return;
  const mon = team[i];
  if(!mon || mon.hp <= 0) return;
  const pending = pendingBattle;
  pendingBattle = null;
  preBattleOpen = false;
  activeIdx = i;
  $('preBattle').classList.remove('show');
  $('preBattle').innerHTML = '';
  beginBattle(pending.enemy, pending.trainer);
};
