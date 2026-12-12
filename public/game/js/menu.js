// ================= FIELD MENU (V): bag + party stats, out of battle =================
let menuOpen = false, menuTab = 'bag', menuUseItem = null, menuMsg = '';
function toggleMenu(){
  if(menuOpen) return closeMenu();
  if(!gameOn || inBattle || preBattleOpen || transitioning || dialogOpen || introActive) return;
  menuOpen = true; menuTab = 'bag'; menuUseItem = null; menuMsg = '';
  for(const k in keys) keys[k] = false;
  $('menuPanel').style.display = 'block';
  renderMenu();
}
function closeMenu(){ menuOpen = false; $('menuPanel').style.display = 'none'; }
// estimated damage of a move at a level, before the random roll and type multiplier
const statDmg = (power, lvl) => Math.floor(power * (1 + .08*lvl) * DMG_SCALE);
function monCard(m){
  ensureMonFields(m);
  const pic = PORTRAITS[m.sp.id] ? `<img src="${PORTRAITS[m.sp.id]}">` : '';
  const pct = Math.max(0, m.hp/m.maxHp*100);
  const xpNeed = (typeof xpToNext==='function') ? xpToNext(m.level) : 0;
  const phys = m.moves[0];
  const skills = m.moves.slice(1).map(s => `${s.n}: ${statDmg(s.p, m.level)} dmg (PP ${s.pp}/${s.ppMax})${s.status?` [${s.status.kind}]`:''}`).join('<br>');
  const st = m.status ? ` | ${m.status.toUpperCase()}` : '';
  return `<div class="pCard">${pic}<div class="pInfo">
    <div><b>${m.name}</b> &nbsp;Lv${m.level} ${typeBadge(m.type)}${st}</div>
    <div class="miniHp"><div class="miniFill" style="width:${pct}%;background:${hpColor(pct)}"></div></div>
    <div>HP ${Math.max(0,m.hp)} / ${m.maxHp} | XP ${m.xp||0}/${xpNeed}</div>
    <div>Physical (${phys.n}): ${statDmg(phys.p, m.level)} dmg</div>
    <div>Skills<br>${skills}</div>
  </div></div>`;
}
function renderMenu(){
  const tab = (id, label) => `<button class="mbtn" onclick="setMenuTab('${id}')">${menuTab===id?'▶ ':''}${label}</button>`;
  let body = '';
  if(menuTab === 'bag'){
    if(menuUseItem){
      body = `<p>Use ${ITEMS[menuUseItem].name} on which monster?</p>` +
        team.map((m,i)=> monCard(m) + `<button class="mbtn" onclick="menuUseOn(${i})">Use on ${m.name}</button>`).join('') +
        `<button class="mbtn" onclick="menuUseItem=null;menuMsg='';renderMenu()">◀ BACK</button>`;
    } else {
      const row = (id, desc) => `<button class="mbtn" ${bag[id] > 0 ? '' : 'disabled'} onclick="menuPickItem('${id}')">
        ${ITEMS[id].name} x${bag[id]}<small> &nbsp;${desc}</small></button>`;
      body = row('potion', 'Heals 60 HP') + row('superPotion', 'Heals 140 HP') +
        row('antidote','Cures poison') + row('awaken','Wakes sleep') + row('paralyzeHeal','Cures paralysis') +
        `<button class="mbtn" disabled>Soul Gem x${bag.ball}<small> &nbsp;Only used in battle to catch wild monsters</small></button>`;
    }
  } else if(menuTab === 'party'){
    body = team.map(monCard).join('') || '<p>No monsters yet.</p>';
  } else if(menuTab === 'dex'){
    const dc = dexCount();
    body = `<p>Field Guide: ${dc.caught}/${dc.total} caught (${dc.seen} seen)</p>` +
      SPECIES.filter(s=>!EVOS[s.id] || s.base).map(s=>{
        const seen = GS.dexSeen[s.id], caught = GS.dexCaught[s.id];
        const name = (seen||caught) ? s.name : '???';
        return `<div class="pCard"><div class="pInfo"><b>${name}</b> <span style="opacity:.7">${caught?'Caught':(seen?'Seen':'Unknown')}</span></div></div>`;
      }).join('');
  } else if(menuTab === 'quests'){
    updateSideQuests();
    body = SIDE_QUESTS.map(q=>{
      const st = GS.sideQuests[q.id] || {};
      const status = st.claimed ? 'Claimed' : (st.done ? 'Done!' : 'In progress');
      const btn = (st.done && !st.claimed) ? `<button class="mbtn" onclick="claimSideQuest('${q.id}')">Claim reward</button>` : '';
      return `<div class="pCard"><div class="pInfo"><b>${q.name}</b><div>${q.desc}</div><div style="opacity:.8">${status}</div>${btn}</div></div>`;
    }).join('');
  } else if(menuTab === 'options'){
    body = `
      <button class="mbtn" onclick="toggleControlMode()">Controls: ${chosenControl === 'touch' ? 'Touch' : 'Keyboard'}</button>
      <button class="mbtn" onclick="toggleDifficulty()">Difficulty: ${GS.difficulty}</button>
      <button class="mbtn" onclick="toggleDayNight()">Day/Night: ${GS.dayNight?'ON':'OFF'}</button>
      <button class="mbtn" onclick="toggleRandomizer()">Randomizer: ${GS.randomizer?'ON':'OFF'}</button>
      <button class="mbtn" onclick="saveGame();menuMsg='Game saved.';renderMenu()">Save now</button>
      <button class="mbtn danger" onclick="resetGameFromMenu()">Delete save & restart</button>
      <p class="menuHint">Randomizer affects new wild encounters.</p>`;
  } else if(menuTab === 'achievements'){
    const list = achList();
    body = list.length ? list.map(a=>`<div class="pCard"><div class="pInfo"><b>${a.name}</b><div>${a.desc}</div></div></div>`).join('') : '<p>No achievements yet.</p>';
  }

  $('menuPanel').innerHTML = `<h3>FIELD MENU <span style="font-size:9px;opacity:.7"> $${GS.money||0}</span></h3>
    <div class="menuGrid">${tab('bag','BAG')}${tab('party','MONSTERS')}${tab('dex','FIELD GUIDE')}${tab('quests','QUESTS')}${tab('options','OPTIONS')}${tab('achievements','AWARDS')}</div>
    ${menuMsg ? `<p class="menuMsg">${menuMsg}</p>` : ''}
    <div>${body}</div>
    <button class="mbtn wide" onclick="closeMenu()">◀ CLOSE</button>
    <p class="menuHint">${chosenControl === 'touch' ? 'Tap CLOSE to exit' : 'Press V or ESC to close'}</p>`;
}
window.toggleDifficulty = ()=>{ GS.difficulty = GS.difficulty==='easy'?'normal':GS.difficulty==='normal'?'hard':'easy'; menuMsg=`Difficulty set to ${GS.difficulty}.`; scheduleSave(0); renderMenu(); };
window.toggleDayNight = ()=>{ GS.dayNight=!GS.dayNight; menuMsg=`Day/Night ${GS.dayNight?'enabled':'disabled'}.`; scheduleSave(0); renderMenu(); };
window.toggleRandomizer = ()=>{ GS.randomizer=!GS.randomizer; menuMsg=`Randomizer ${GS.randomizer?'enabled':'disabled'}.`; scheduleSave(0); renderMenu(); };

function openShopMenu(){
  if(menuOpen) closeMenu();
  menuOpen = true; menuTab = 'shop'; menuUseItem = null; menuMsg = '';
  for(const k in keys) keys[k] = false;
  $('menuPanel').style.display = 'block';
  renderShopMenu();
}
function renderShopMenu(){
  const row = (id, label) => `<button class="mbtn" ${(GS.money < ITEMS[id].price)?'disabled':''} onclick="shopBuy('${id}')">${label} - $${ITEMS[id].price}<small>You have x${bag[id]||0} | $${GS.money}</small></button>`;
  $('menuPanel').innerHTML = `<h3>SUPPLY DEPOT <span style="font-size:9px;opacity:.7">$${GS.money}</span></h3>
    <div>${row('potion','Potion (heal 60)')}${row('superPotion','Super Potion (heal 140)')}${row('ball','Soul Gem')}${row('antidote','Antidote')}${row('awaken','Awakening')}${row('paralyzeHeal','Paralyze Heal')}</div>
    ${menuMsg?`<p class="menuMsg">${menuMsg}</p>`:''}
    <button class="mbtn wide" onclick="closeMenu()">◀ CLOSE</button>`;
}
window.shopBuy = (id)=>{
  if(buyItem(id)){ menuMsg = `Bought ${ITEMS[id].name}!`; }
  else menuMsg = `Not enough money for ${ITEMS[id].name}.`;
  renderShopMenu();
};
window.openShopMenu = openShopMenu;

window.setMenuTab = t => { menuTab = t; menuUseItem = null; menuMsg = ''; renderMenu(); };
window.menuPickItem = id => { if(bag[id] > 0){ menuUseItem = id; menuMsg = ''; renderMenu(); } };
window.menuUseOn = i => {
  const p = team[i], id = menuUseItem;
  if(!p || !id) return;
  ensureMonFields(p);
  const item = ITEMS[id];
  if(item.cure){
    if(p.hp <= 0) menuMsg = `${p.name} has fainted.`;
    else if(p.status !== item.cure) menuMsg = `${p.name} is not ${item.cure}.`;
    else { p.status = null; p.sleepTurns = 0; bag[id]--; menuMsg = `${p.name} was cured!`; menuUseItem=null; renderTeam(); refreshQuest(); scheduleSave(0); }
    renderMenu(); return;
  }
  if(p.hp <= 0) menuMsg = `${p.name} has fainted and cannot be healed with items.`;
  else if(p.hp >= p.maxHp) menuMsg = `${p.name} is already at full HP.`;
  else {
    const before = p.hp;
    p.hp = Math.min(p.maxHp, p.hp + item.heal);
    bag[id]--;
    menuMsg = `${p.name} recovered ${p.hp - before} HP!`;
    menuUseItem = null;
    renderTeam(); refreshQuest();
    scheduleSave(0);
  }
  renderMenu();
};
