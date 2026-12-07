// ================= TEAM / UI =================
let team = [];
let activeIdx = 0;
function hpColor(pct){ return pct>50 ? '#55b855' : pct>20 ? '#f8c830' : '#e8503c'; }
function typeBadge(t){
  const T = TYPES[t];
  return `<span class="typeBadge" style="background:${T.css}">${T.icon} ${t.toUpperCase()}</span>`;
}
function renderTeam(){
  $('team').innerHTML = team.map((m,i)=>{
    const pct = Math.max(0, m.hp/m.maxHp*100);
    const pic = PORTRAITS[m.sp.id] ? `<img class="tmPic" src="${PORTRAITS[m.sp.id]}">` : '';
    return `<div class="tmRow ${i===activeIdx?'act':''}">
      ${pic}
      <div class="tmInfo">
        <div class="tmHead"><span>${i===activeIdx?'▶':' '}${m.name}</span><span>L${m.level}</span></div>
        <div class="miniHp"><div class="miniFill" style="width:${pct}%;background:${hpColor(pct)}"></div></div>
      </div>
      <span class="tmHp">${Math.max(0,m.hp)}/${m.maxHp}</span>
    </div>`;
  }).join('');
}
function renderStarters(){
  $('starterPick').innerHTML = STARTERS.map((sp,i)=>{
    const sel = chosenStarter === sp;
    const T = TYPES[sp.type];
    const mv = ['Tackle', ...T.moves.map(m=>m.n)].join(' • ');
    const pic = PORTRAITS[sp.id]
      ? `<img src="${PORTRAITS[sp.id]}" alt="${sp.name}">`
      : `<div class="noImg">${T.icon}</div>`;
    return `<div class="starterCard ${sel?'sel':''}" onclick="pickStarter(${i})">
      ${pic}
      <b>${sp.name}</b>
      ${typeBadge(sp.type)}
      <div class="mvs">${mv}</div>
    </div>`;
  }).join('');
}
window.pickStarter = function(i){
  chosenStarter = STARTERS[i];
  renderStarters();
  $('startBtn').disabled = false;
  $('startBtn').textContent = `▶ START with ${chosenStarter.name}!`;
  $('pickHint').style.display = 'none';
};
