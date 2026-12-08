// ================= POKÉ MENU (V): bag + party stats, out of battle =================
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
function pokeCard(m){
  const pic = PORTRAITS[m.sp.id] ? `<img src="${PORTRAITS[m.sp.id]}">` : '';
  const pct = Math.max(0, m.hp/m.maxHp*100);
  const phys = m.moves[0];
  const skills = m.moves.slice(1).map(s => `${s.n}: ${statDmg(s.p, m.level)} dmg (PP ${s.pp}/${s.ppMax})`).join('<br>');
  return `<div class="pCard">${pic}<div class="pInfo">
    <div><b>${m.name}</b> &nbsp;Lv${m.level} ${typeBadge(m.type)}</div>
    <div class="miniHp"><div class="miniFill" style="width:${pct}%;background:${hpColor(pct)}"></div></div>
    <div>HP ${Math.max(0,m.hp)} / ${m.maxHp}</div>
    <div>Physical (${phys.n}): ${statDmg(phys.p, m.level)} dmg</div>
    <div>Skills<br>${skills}</div>
  </div></div>`;
}
function renderMenu(){
  const tab = (id, label) => `<button class="mbtn" onclick="setMenuTab('${id}')">${menuTab===id?'▶ ':''}${label}</button>`;
  let body = '';
  if(menuTab === 'bag'){
    if(menuUseItem){
      body = `<p>Use ${ITEMS[menuUseItem].name} on which Pokémon?</p>` +
        team.map((m,i)=> pokeCard(m) + `<button class="mbtn" onclick="menuUseOn(${i})">Use on ${m.name}</button>`).join('') +
        `<button class="mbtn" onclick="menuUseItem=null;menuMsg='';renderMenu()">◀ BACK</button>`;
    } else {
      const row = (id, desc) => `<button class="mbtn" ${bag[id] > 0 ? '' : 'disabled'} onclick="menuPickItem('${id}')">
        ${ITEMS[id].name} x${bag[id]}<small> &nbsp;${desc}</small></button>`;
      body = row('potion', 'Heals 60 HP') + row('superPotion', 'Heals 140 HP') +
        `<button class="mbtn" disabled>Poké Ball x${bag.ball}<small> &nbsp;Only used in battle to catch wild Pokémon</small></button>`;
    }
  } else {
    body = team.map(pokeCard).join('') || '<p>No Pokémon yet.</p>';
  }
  $('menuPanel').innerHTML = `<h3>POKÉ MENU</h3>
    <div class="menuGrid">${tab('bag','BAG')}${tab('party','POKÉMON')}</div>
    ${menuMsg ? `<p class="menuMsg">${menuMsg}</p>` : ''}
    <div>${body}</div>
    <button class="mbtn wide" onclick="closeMenu()">◀ CLOSE</button>
    <p class="menuHint">${chosenControl === 'touch' ? 'Tap CLOSE to exit' : 'Press V or ESC to close'}</p>`;
}
window.setMenuTab = t => { menuTab = t; menuUseItem = null; menuMsg = ''; renderMenu(); };
window.menuPickItem = id => { if(bag[id] > 0){ menuUseItem = id; menuMsg = ''; renderMenu(); } };
window.menuUseOn = i => {
  const p = team[i], id = menuUseItem;
  if(!p || !id) return;
  if(p.hp <= 0) menuMsg = `${p.name} has fainted and cannot be healed with items.`;
  else if(p.hp >= p.maxHp) menuMsg = `${p.name} is already at full HP.`;
  else {
    const before = p.hp;
    p.hp = Math.min(p.maxHp, p.hp + ITEMS[id].heal);
    bag[id]--;
    menuMsg = `${p.name} recovered ${p.hp - before} HP!`;
    menuUseItem = null;
    renderTeam(); refreshQuest();
    scheduleSave(0);
  }
  renderMenu();
};
