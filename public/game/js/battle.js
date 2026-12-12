// ================= BATTLE STATE =================
let bScene = null, bCam = null, bMon = null;
let battle = null, lock = false, inBattle = false;
let camGoal = null, lookGoal = null, lookCur = new THREE.Vector3();
const BS = 1.6;
const POS_P = new THREE.Vector3(-2.4, .5, 5.2);
const POS_E = new THREE.Vector3( 2.4, .5, -3.4);

function defaultBattleCam(){
  const aspect = innerWidth / Math.max(1, innerHeight);
  if(aspect < 0.9){
    return { cam: new THREE.Vector3(0, 8.8, 19.8), look: new THREE.Vector3(0, 1.4, .5) };
  }
  return { cam: new THREE.Vector3(0, 6.8, 15.6), look: new THREE.Vector3(0, 1.6, .6) };
}
function resetBattleCam(){
  const c = defaultBattleCam();
  camGoal = c.cam;
  lookGoal = c.look;
}

function computeSlots(count, isPlayer){
  const n = Math.max(1, Math.min(6, count));
  const scale = n <= 1 ? 1.55 : n <= 3 ? 1.25 : 1.02;
  const slots = [];
  if(isPlayer){
    if(n === 1) slots.push(new THREE.Vector3(-2.2, .5, 5.2));
    else if(n === 2) slots.push(new THREE.Vector3(-3.1, .5, 5.4), new THREE.Vector3(-.3, .5, 4.9));
    else if(n === 3) slots.push(new THREE.Vector3(-3.8, .5, 5.6), new THREE.Vector3(-1.4, .5, 5.0), new THREE.Vector3(1.0, .5, 4.6));
    else {
      const front = [-3.4, -1.2, 1.0];
      for(let i=0; i<3; i++) slots.push(new THREE.Vector3(front[i], .5, 4.7 + (i===0?.3:0)));
      const backN = n - 3;
      for(let i=0; i<backN; i++){
        const span = (backN - 1) * 2.1;
        const x = -1.4 - span/2 + i*2.1;
        slots.push(new THREE.Vector3(x, .5, 6.4));
      }
    }
  } else {
    if(n === 1) slots.push(new THREE.Vector3(2.2, .5, -3.4));
    else if(n === 2) slots.push(new THREE.Vector3(.3, .5, -3.0), new THREE.Vector3(3.1, .5, -3.6));
    else if(n === 3) slots.push(new THREE.Vector3(-1.0, .5, -2.7), new THREE.Vector3(1.4, .5, -3.2), new THREE.Vector3(3.8, .5, -3.8));
    else {
      const front = [-1.0, 1.2, 3.4];
      for(let i=0; i<3; i++) slots.push(new THREE.Vector3(front[i], .5, -2.9 - (i===2?.3:0)));
      const backN = n - 3;
      for(let i=0; i<backN; i++){
        const span = (backN - 1) * 2.1;
        const x = 1.4 - span/2 + i*2.1;
        slots.push(new THREE.Vector3(x, .5, -4.7));
      }
    }
  }
  return { slots, scale };
}

function buildBattleScene(){
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x120a24);
  s.fog = new THREE.Fog(0x120a24, 35, 90);
  s.add(new THREE.HemisphereLight(0x8a78c8, 0x1a1030, 1.0));
  const l = new THREE.DirectionalLight(0xc9b4ff, .8);
  l.position.set(10,20,10); l.castShadow = true;
  l.shadow.mapSize.set(1024,1024);
  s.add(l);
  const rim = new THREE.DirectionalLight(0xe0245e, .5);
  rim.position.set(-12,8,-10); s.add(rim);
  bFxLight = new THREE.PointLight(0xffffff, 0, 30, 1.6);
  bFxLight.position.set(0,3,0); s.add(bFxLight);
  const g = new THREE.Mesh(new THREE.CircleGeometry(42,40),
    new THREE.MeshLambertMaterial({ color:0x2a2238 }));
  g.rotation.x = -Math.PI/2; g.receiveShadow = true; s.add(g);

  const padMat = new THREE.MeshLambertMaterial({ color:0x3a2a58, emissive:0x2a0f48 });
  const addPad = (x, z, r) => {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(r, r+.35, .4, 24), padMat);
    pad.position.set(x, .2, z); pad.receiveShadow = true; s.add(pad);
  };

  for(let i=0;i<16;i++){
    const a = i/16 * Math.PI*2;
    const tr = new THREE.Mesh(new THREE.ConeGeometry(1.6,4,8),
      new THREE.MeshLambertMaterial({ color:0x1d1430 }));
    tr.position.set(Math.cos(a)*28, 2, Math.sin(a)*28); s.add(tr);
    if(i%4===0){ const wisp = new THREE.PointLight(i%2 ? 0xb06cff : 0xe0245e, .6, 14); wisp.position.set(Math.cos(a)*23, 2.5, Math.sin(a)*23); s.add(wisp); }
  }

  const pLayout = computeSlots(battle.teamA.length, true);
  const eLayout = computeSlots(battle.teamB.length, false);
  const pList = battle.teamA.map((m, i)=>{
    const pos = pLayout.slots[i];
    addPad(pos.x, pos.z, pLayout.scale * .95);
    const mesh = makeMonster(m.sp, pLayout.scale);
    mesh.position.copy(pos);
    faceTo(mesh, 0, -3.4);
    mesh.userData.basePos = pos.clone();
    mesh.userData.baseScale = pLayout.scale;
    mesh.userData.baseRotY = mesh.rotation.y;
    if(m.hp <= 0){
      mesh.rotation.x = -Math.PI/2;
      mesh.position.y = pos.y - .4;
      mesh.userData.fainted = true;
    }
    s.add(mesh);
    return mesh;
  });

  const eList = battle.teamB.map((m, i)=>{
    const pos = eLayout.slots[i];
    addPad(pos.x, pos.z, eLayout.scale * .95);
    const mesh = makeMonster(m.sp, eLayout.scale);
    mesh.position.copy(pos);
    faceTo(mesh, 0, 5.0);
    mesh.userData.basePos = pos.clone();
    mesh.userData.baseScale = eLayout.scale;
    mesh.userData.baseRotY = mesh.rotation.y;
    if(m.hp <= 0){
      mesh.rotation.x = -Math.PI/2;
      mesh.position.y = pos.y - .4;
      mesh.userData.fainted = true;
    }
    s.add(mesh);
    return mesh;
  });

  // Player Master (Wizard)
  const wPos = new THREE.Vector3(3.1, .5, 5.8);
  addPad(wPos.x, wPos.z, 1.3);
  const wz = makePlayer();
  wz.scale.setScalar(1.2);
  wz.position.copy(wPos);
  faceTo(wz, 0, -3.5);
  wz.userData.basePos = wPos.clone();
  wz.userData.baseScale = 1.2;
  wz.userData.baseRotY = wz.rotation.y;
  s.add(wz);

  // Enemy Master (Trainer / MP opponent — omitted in wild battles)
  let tz = null;
  if(battle.masterB){
    const tPos = new THREE.Vector3(-3.1, .5, -4.2);
    addPad(tPos.x, tPos.z, 1.3);
    tz = (battle.trainer && battle.trainer.id !== 'mp')
      ? makeTrainerFighter(battle.trainer.id)
      : makePlayer();
    if(battle.trainer && battle.trainer.id === 'mp'){
      tz.children[0].material.color.setHex(0x8a1c3c);
      tz.children[2].material.color.setHex(0x4a0f22);
      if(tz.userData.orb) tz.userData.orb.material.color.setHex(0xff4a6a);
      if(tz.userData.halo) tz.userData.halo.material.color.setHex(0xe0245e);
    }
    tz.scale.setScalar(1.2);
    tz.position.copy(tPos);
    faceTo(tz, 0, 5.0);
    tz.userData.basePos = tPos.clone();
    tz.userData.baseScale = 1.2;
    tz.userData.baseRotY = tz.rotation.y;
    s.add(tz);
  }

  // Active turn indicator ring
  const turnRing = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.4, 36),
    new THREE.MeshBasicMaterial({ color:0xffb347, transparent:true, opacity:.85, side:THREE.DoubleSide, blending:THREE.AdditiveBlending, depthWrite:false })
  );
  turnRing.rotation.x = -Math.PI/2;
  turnRing.position.set(0, .44, 0);
  turnRing.visible = false;
  s.add(turnRing);

  const c = defaultBattleCam();
  camGoal = c.cam;
  lookGoal = c.look;
  lookCur.copy(c.look);
  return { scene:s, pList, eList, p:pList[0], e:eList[0], wz, tz, turnRing };
}

function disposeScene(s){
  s.traverse(o=>{
    if(o.geometry) o.geometry.dispose();
    if(o.material) (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());
  });
}
function setOverworldUI(on){
  for(const id of ['hud','quest','controls']) $(id).style.display = on ? 'block' : 'none';
  $('mini').style.display = on && W.outdoor ? 'block' : 'none';
  if(!on){ $('prompt').style.display = 'none'; $('dlg').style.display = 'none'; $('zone').classList.remove('on'); }
}

function meshForUnit(side, kind, idx){
  if(!bMon) return null;
  if(kind === 'master') return side === 'a' ? bMon.w : bMon.t;
  return side === 'a' ? bMon.pList[idx] : bMon.eList[idx];
}

function updateTurnRing(){
  if(!bMon || !bMon.turnRing) return;
  const act = battle && battle.activeActor;
  if(!act){ bMon.turnRing.visible = false; return; }
  const m = meshForUnit(act.side, act.kind, act.idx);
  if(!m || m.userData.fainted){ bMon.turnRing.visible = false; return; }
  const bp = m.userData.basePos || m.position;
  bMon.turnRing.position.set(bp.x, .44, bp.z);
  bMon.turnRing.material.color.setHex(act.side === 'a' ? 0xffb347 : 0xe0245e);
  bMon.turnRing.visible = true;
}

function tickBattleVisuals(t, tSec){
  if(!bMon) return;
  const bobMon = (list, teamList, phaseShift) => {
    if(!list) return;
    list.forEach((mesh, i)=>{
      if(!mesh || mesh.userData.fainted || mesh.userData.animating) return;
      if(battle && battle.capturing && phaseShift > 0) return;
      const bp = mesh.userData.basePos;
      if(bp && (!teamList || !teamList[i] || teamList[i].hp > 0)){
        mesh.position.y = bp.y + Math.sin(t + i*1.1 + phaseShift) * .07;
      }
      animFlame(mesh, tSec);
    });
  };
  bobMon(bMon.pList, battle && battle.teamA, 0);
  bobMon(bMon.eList, battle && battle.teamB, 2);

  if(bMon.w && !bMon.w.userData.fainted && !bMon.w.userData.animating){
    const bp = bMon.w.userData.basePos;
    if(bp) bMon.w.position.y = bp.y + Math.sin(t + 1) * .05;
    const o = bMon.w.userData.orb, h = bMon.w.userData.halo;
    if(h) h.scale.setScalar(.8 + Math.sin(tSec * 5) * .12);
    if(o) o.rotation.y = tSec;
  }
  if(bMon.t && !bMon.t.userData.fainted && !bMon.t.userData.animating){
    const bp = bMon.t.userData.basePos;
    if(bp) bMon.t.position.y = bp.y + Math.sin(t + 3) * .05;
    const h2 = bMon.t.userData.halo;
    if(h2) h2.scale.setScalar(.8 + Math.sin(tSec * 5 + 1) * .12);
  }
  if(bMon.turnRing && bMon.turnRing.visible){
    const s = 1 + Math.sin(tSec * 6) * .08;
    bMon.turnRing.scale.setScalar(s);
  }
}

// ================= BATTLE FLOW =================
function beginBattle(enemy, trainer, opts){
  if(inBattle || !team.length) return;
  inBattle = true; lock = true;
  opts = opts || {};

  const teamA = team;
  const teamB = (trainer && trainer.team && trainer.team.length) ? trainer.team : [enemy];
  teamA.forEach(ensureMonFields);
  teamB.forEach(ensureMonFields);
  teamB.forEach(m => { if(typeof markSeen === 'function') markSeen(m.sp.id); });

  const masterAName = opts.masterAName || 'Wizard';
  const masterA = createMasterState(masterAName, MASTER_SKILLS);
  const masterB = trainer ? createMasterState(trainer.name, MASTER_SKILLS) : null;

  battle = {
    enemy: teamB[0],
    teamA,
    teamB,
    masterA,
    masterB,
    trainer: trainer || null,
    round: 1,
    order: [],
    cursor: 0,
    activeActor: null,
    targetPick: null,
    mp: opts.mp || null,
    capturing: false
  };

  const B = buildBattleScene();
  bScene = B.scene;
  bMon = { pList:B.pList, eList:B.eList, p:B.p, e:B.e, w:B.wz, t:B.tz, turnRing:B.turnRing };
  bCam = new THREE.PerspectiveCamera(55, innerWidth/innerHeight, .1, 200);
  bCam.position.set(0, 18, 34);
  bCam.lookAt(lookCur);

  setOverworldUI(false);
  $('vsIntro').style.display = 'flex';
  $('enemyBox').style.display = 'block';
  $('playerBox').style.display = 'block';
  hideAllBattleMenus();
  refreshBattleUI();

  if(opts.skipIntroSeq){
    $('vsIntro').style.display = 'none';
    $('battleBottom').classList.add('show');
    return;
  }

  const lines = trainer
    ? [`${trainer.name} challenges you!`, `All monsters take the field — Wizard, stand ready!`]
    : [`A wild ${teamB[0].name} appeared!`, `Go, team! Wizard, stand ready!`];
  const seq = (i) => {
    if(i >= lines.length) return startRound();
    log(lines[i]);
    setTimeout(()=> seq(i+1), 1200);
  };
  setTimeout(()=>{
    $('vsIntro').style.display = 'none';
    $('battleBottom').classList.add('show');
    seq(0);
  }, 1200);
}

// ================= MENUS & TARGETING =================
function hideAllBattleMenus(){
  $('mainMenu').style.display = 'none';
  $('moveMenu').style.display = 'none';
  $('bagMenu').style.display = 'none';
  $('targetMenu').style.display = 'none';
  $('masterMenu').style.display = 'none';
}

function backToMenu(){
  if(!battle) return;
  battle.targetPick = null;
  refreshBattleUI();
  hideAllBattleMenus();
  const act = battle.activeActor;
  if(act && act.side === 'a' && act.kind === 'master'){
    showMasterMenu();
  } else {
    $('mainMenu').style.display = 'grid';
  }
}

function updateButtons(){
  document.querySelectorAll('#battleBottom button').forEach(b => {
    if(b.id === 'runBtn' && battle && (battle.trainer || battle.mp)){
      b.disabled = true;
      return;
    }
    if(b.id === 'bagBtn' && battle && battle.mp){
      b.disabled = true;
      return;
    }
    if(lock) b.disabled = true;
    else if(b.dataset.keepDisabled !== '1') b.disabled = false;
  });
}

function statusShort(s){
  if(s === 'poison') return 'PSN';
  if(s === 'burn') return 'BRN';
  if(s === 'sleep') return 'SLP';
  if(s === 'paralyze') return 'PAR';
  return '';
}

function renderUnitCard(unit, opts){
  const pct = Math.max(0, Math.min(100, (unit.hp / unit.maxHp) * 100));
  const faint = unit.hp <= 0;
  const cls = [
    'uCard',
    opts.isMaster ? 'master' : '',
    opts.isActive ? 'act' : '',
    faint ? 'faint' : '',
    opts.targetAttr ? 'targetable' : ''
  ].filter(Boolean).join(' ');
  const T = !opts.isMaster && TYPES[unit.type] ? TYPES[unit.type] : null;
  const icon = T ? `<span class="typeIcon">${T.icon}</span>` : '✨';
  const tags = [];
  if(opts.isMaster) tags.push('<span class="uTag">MASTER</span>');
  if(unit.ward) tags.push('<span class="uTag ward">WARD</span>');
  if(faint) tags.push('<span class="uTag st">KO</span>');
  else if(unit.status) tags.push(`<span class="uTag st">${statusShort(unit.status)}</span>`);
  const meta = opts.isMaster ? '' : `Lv${unit.level}`;
  return `<div class="${cls}" ${opts.targetAttr || ''}>
    <div class="uHead">
      <span class="uName">${opts.isActive ? '▶ ' : ''}${icon} ${unit.name}</span>
      <span class="uMeta">${meta}</span>
    </div>
    <div class="hpbar"><div class="hpfill" style="width:${pct}%;background:${hpColor(pct)}"></div></div>
    <div class="uSub">
      <span class="uTags">${tags.join('')}</span>
      <span>${Math.max(0, unit.hp)}/${unit.maxHp}</span>
    </div>
  </div>`;
}

function refreshBattleUI(){
  if(!battle) return;
  const act = battle.activeActor;
  const pick = battle.targetPick;
  const isAct = (side, kind, idx) => !!(act && act.side === side && act.kind === kind && (kind === 'master' || act.idx === idx));

  const targetAttrFor = (side, kind, idx) => {
    if(!pick || lock) return '';
    if(pick.side !== side) return '';
    if(kind === 'master' && !pick.allowMaster) return '';
    const unit = kind === 'master' ? (side === 'a' ? battle.masterA : battle.masterB) : (side === 'a' ? battle.teamA[idx] : battle.teamB[idx]);
    if(!unit || unit.hp <= 0) return '';
    return `onclick="chooseTarget('${side}','${kind}',${idx})"`;
  };

  $('eRosterTitle').textContent = battle.trainer ? battle.trainer.name.toUpperCase() : 'WILD';
  $('eMasterBar').innerHTML = battle.masterB
    ? renderUnitCard(battle.masterB, { isMaster:true, isActive:isAct('b','master',-1), targetAttr:targetAttrFor('b','master',-1) })
    : '';
  $('eTeamBars').innerHTML = battle.teamB.map((m, i)=>
    renderUnitCard(m, { isMaster:false, isActive:isAct('b','mon',i), targetAttr:targetAttrFor('b','mon',i) })
  ).join('');

  $('pRosterTitle').textContent = 'YOUR TEAM';
  $('pMasterBar').innerHTML = battle.masterA
    ? renderUnitCard(battle.masterA, { isMaster:true, isActive:isAct('a','master',-1), targetAttr:targetAttrFor('a','master',-1) })
    : '';
  $('pTeamBars').innerHTML = battle.teamA.map((m, i)=>
    renderUnitCard(m, { isMaster:false, isActive:isAct('a','mon',i), targetAttr:targetAttrFor('a','mon',i) })
  ).join('');
}

function effLabelAgainst(mv, attackerType, targetType){
  if(!targetType || targetType === 'typeless' || (mv && mv.p <= 0)) return '';
  const atkType = (mv && mv.fx === 'tackle') ? 'normal' : attackerType;
  const k = eff(atkType, targetType);
  if(k > 1) return '<span class="eff" style="color:#55d669">▲ SUPER EFFECTIVE</span>';
  if(k < 1) return '<span class="eff" style="color:#ff6b6b">▼ not very effective</span>';
  return '';
}

function legalTargets(side, allowMaster){
  const list = [];
  const teamList = side === 'a' ? battle.teamA : battle.teamB;
  const master = side === 'a' ? battle.masterA : battle.masterB;
  teamList.forEach((m, i)=>{
    if(m && m.hp > 0) list.push({ side, kind:'mon', idx:i, unit:m });
  });
  if(allowMaster && master && master.hp > 0){
    list.push({ side, kind:'master', idx:-1, unit:master });
  }
  return list;
}

function openTargetMenu(opts){
  const list = legalTargets(opts.side, opts.allowMaster);
  if(!list.length) return;
  if(list.length === 1 && !opts.alwaysPrompt){
    opts.onPick(list[0]);
    return;
  }
  battle.targetPick = opts;
  refreshBattleUI();
  hideAllBattleMenus();
  $('targetMenu').style.display = 'grid';
  $('targetMenu').innerHTML = list.map(t => {
    const label = t.kind === 'master' ? `${t.unit.name} (Master)` : `${t.unit.name} Lv${t.unit.level}`;
    const effHtml = opts.attackerType ? effLabelAgainst(opts.mv, opts.attackerType, t.unit.type) : '';
    return `<button class="mbtn" onclick="chooseTarget('${t.side}','${t.kind}',${t.idx})">
      ${label}<small>HP ${t.unit.hp}/${t.unit.maxHp}</small>${effHtml}
    </button>`;
  }).join('') + `<button class="mbtn wide" onclick="cancelTargetPick()">◀ BACK</button>`;
  log(opts.prompt || 'Choose a target...');
}

window.cancelTargetPick = function(){
  if(!battle) return;
  battle.targetPick = null;
  refreshBattleUI();
  if(battle.activeActor && battle.activeActor.kind === 'master'){
    showMasterMenu();
  } else if(battle._lastSubMenu === 'moves'){
    showMoves();
  } else if(battle._lastSubMenu === 'bag'){
    showBag();
  } else {
    backToMenu();
  }
};

window.chooseTarget = function(side, kind, idx){
  if(lock || !battle || !battle.targetPick) return;
  const pick = battle.targetPick;
  if(pick.side !== side) return;
  if(kind === 'master' && !pick.allowMaster) return;
  const unit = kind === 'master' ? (side === 'a' ? battle.masterA : battle.masterB) : (side === 'a' ? battle.teamA[idx] : battle.teamB[idx]);
  if(!unit || unit.hp <= 0) return;
  battle.targetPick = null;
  refreshBattleUI();
  pick.onPick({ side, kind, idx, unit });
};

function showMoves(){
  if(lock || !battle || !bScene) return;
  const act = battle.activeActor;
  if(!act || act.side !== 'a' || act.kind !== 'mon') return;
  const p = battle.teamA[act.idx];
  battle._lastSubMenu = 'moves';
  hideAllBattleMenus();
  $('moveMenu').style.display = 'grid';
  const singleEnemy = battle.teamB.filter(m => m.hp > 0).length === 1 && !battle.masterB
    ? battle.teamB.find(m => m.hp > 0) : null;
  $('moveMenu').innerHTML = p.moves.map((m,i)=>
    `<button class="mbtn" ${m.pp<=0?'disabled':''} onclick="pickMonsterMove(${i})">
       ${m.n}<small>PP ${m.pp}/${m.ppMax}${m.p>0?' • PWR '+m.p:' • STATUS'}</small>${singleEnemy ? effLabelAgainst(m, p.type, singleEnemy.type) : ''}
     </button>`).join('')
    + `<button class="mbtn wide" onclick="backToMenu()">◀ BACK</button>`;
}

window.pickMonsterMove = function(moveIdx){
  if(lock || !battle || !bScene) return;
  const act = battle.activeActor;
  if(!act || act.side !== 'a' || act.kind !== 'mon') return;
  const p = battle.teamA[act.idx];
  const mv = p.moves[moveIdx];
  if(!mv || mv.pp <= 0) return;
  openTargetMenu({
    side:'b',
    allowMaster: !!battle.masterB,
    attackerType: p.type,
    mv,
    prompt: `Choose target for ${mv.n}!`,
    onPick: (t) => executePlayerMonsterMove(act.idx, moveIdx, t)
  });
};

function showMasterMenu(){
  if(!battle || !bScene || !battle.masterA) return;
  const ma = battle.masterA;
  hideAllBattleMenus();
  $('masterMenu').style.display = 'grid';
  $('masterMenu').innerHTML = ma.skills.map((sk, i)=>{
    const fullMend = sk.kind === 'heal' && ma.hp >= ma.maxHp;
    const dis = sk.pp <= 0 || fullMend;
    return `<button class="mbtn masterSkill" ${dis?'disabled':''} onclick="pickMasterSkill(${i})">
      ${sk.name}<small>PP ${sk.pp}/${sk.ppMax} • ${sk.desc}</small>
    </button>`;
  }).join('');
  log(`${ma.name}'s turn! Choose a Master skill:`);
}

window.pickMasterSkill = function(skillIdx){
  if(lock || !battle || !bScene) return;
  const act = battle.activeActor;
  if(!act || act.side !== 'a' || act.kind !== 'master') return;
  const ma = battle.masterA;
  const sk = ma.skills[skillIdx];
  if(!sk || sk.pp <= 0) return;
  if(sk.kind === 'heal' && ma.hp >= ma.maxHp) return;

  if(battle.mp && typeof mpPickMasterSkill === 'function'){
    if(sk.kind === 'damage'){
      openTargetMenu({
        side:'b',
        allowMaster: true,
        prompt: `Choose target for ${sk.name}!`,
        onPick: (t) => mpPickMasterSkill(skillIdx, t)
      });
    } else {
      mpPickMasterSkill(skillIdx, null);
    }
    return;
  }

  if(sk.kind === 'damage'){
    openTargetMenu({
      side:'b',
      allowMaster: !!battle.masterB,
      prompt: `Choose target for ${sk.name}!`,
      onPick: (t) => executeMasterSkill('a', skillIdx, t, advanceTurn)
    });
  } else {
    executeMasterSkill('a', skillIdx, null, advanceTurn);
  }
};

// ---- BAG (consumes acting monster's turn) ----
function showBag(){
  if(lock || !battle || !bScene) return;
  if(battle.mp){ log('No items in PvP battles!'); return; }
  battle._lastSubMenu = 'bag';
  const btn = (id, desc, disabled) =>
    `<button class="mbtn" ${disabled?'disabled':''} onclick="useItem('${id}')">
       ${ITEMS[id].name} x${bag[id]||0}<small>${desc}</small>
     </button>`;
  const catchDesc = battle.trainer ? "Can't catch a Trainer's monster" : 'Catch a wild monster';
  hideAllBattleMenus();
  $('bagMenu').style.display = 'grid';
  $('bagMenu').innerHTML =
    btn('potion', 'Heals 60 HP', (bag.potion||0) <= 0) +
    btn('superPotion', 'Heals 140 HP', (bag.superPotion||0) <= 0) +
    btn('ball', catchDesc, (bag.ball||0) <= 0 || !!battle.trainer) +
    btn('antidote','Cures poison',(bag.antidote||0)<=0) +
    btn('awaken','Wakes sleep',(bag.awaken||0)<=0) +
    btn('paralyzeHeal','Cures paralysis',(bag.paralyzeHeal||0)<=0) +
    `<button class="mbtn wide" onclick="backToMenu()">◀ BACK</button>`;
}

window.useItem = function(id){
  if(lock || !battle || !bScene || battle.mp) return;
  if((bag[id]||0) <= 0) return;
  if(id === 'ball'){
    if(battle.trainer) return say("You can't catch a Trainer's monster!", 1100, promptCurrentActor);
    openTargetMenu({
      side:'b',
      allowMaster: false,
      prompt: 'Choose a wild monster to seal!',
      onPick: (t) => throwBall(t.idx)
    });
    return;
  }
  openTargetMenu({
    side:'a',
    allowMaster: false,
    prompt: `Use ${ITEMS[id].name} on which monster?`,
    onPick: (t) => applyBagItemToMonster(id, t.idx)
  });
};

function applyBagItemToMonster(id, targetIdx){
  const p = battle.teamA[targetIdx];
  if(!p || p.hp <= 0) return;
  ensureMonFields(p);
  const item = ITEMS[id];
  lock = true; updateButtons(); hideAllBattleMenus();
  if(item.cure){
    if(p.status !== item.cure) return say(`${p.name} doesn't need that.`, 1000, promptCurrentActor);
    p.status = null; p.sleepTurns = 0; bag[id]--;
    refreshBattleUI(); renderTeam(); refreshQuest();
    return say(`${p.name} was cured!`, 1000, advanceTurn);
  }
  if(p.hp >= p.maxHp){
    return say(`${p.name} is already at full HP!`, 1000, promptCurrentActor);
  }
  bag[id]--;
  const before = p.hp;
  p.hp = Math.min(p.maxHp, p.hp + item.heal);
  refreshBattleUI(); renderTeam(); refreshQuest();
  say(`${p.name} recovered ${p.hp - before} HP!`, 1100, advanceTurn);
}

$('fightBtn').onclick = showMoves;
$('bagBtn').onclick = showBag;

$('runBtn').onclick = () => {
  if(lock || !battle) return;
  if(battle.mp) return;
  lock = true; updateButtons(); hideAllBattleMenus();
  if(battle.trainer) return say("No running from a Trainer battle!", 1000, promptCurrentActor);
  const avgP = battle.teamA.reduce((s,m)=>s+(m.hp>0?(m.speed||10):0),0) / Math.max(1, battle.teamA.filter(m=>m.hp>0).length);
  const avgE = battle.teamB.reduce((s,m)=>s+(m.hp>0?(m.speed||10):0),0) / Math.max(1, battle.teamB.filter(m=>m.hp>0).length);
  const chance = Math.min(.95, 0.55 + (avgP - avgE) * 0.03);
  if(Math.random() < chance){
    say('Got away safely!', 900, endBattle);
  } else {
    say("Couldn't escape!", 900, advanceTurn);
  }
};

// ================= ROUND & TURN ENGINE =================
function startRound(){
  if(!battle || !bScene) return;
  battle.order = buildTurnOrder(battle.teamA, battle.masterA, battle.teamB, battle.masterB);
  battle.cursor = 0;
  advanceTurn();
}

function unitHp(step){
  if(!battle || !step) return 0;
  if(step.kind === 'master'){
    const m = step.side === 'a' ? battle.masterA : battle.masterB;
    return m ? m.hp : 0;
  }
  const list = step.side === 'a' ? battle.teamA : battle.teamB;
  return (list[step.idx] && list[step.idx].hp) || 0;
}

function checkBattleEnd(){
  if(!battle) return true;
  if(battle.ending) return true;
  if(isSideDefeated(battle.teamB, battle.masterB)){
    battle.ending = true;
    setTimeout(winBattle, 650);
    return true;
  }
  if(isSideDefeated(battle.teamA, battle.masterA)){
    battle.ending = true;
    setTimeout(loseBattle, 650);
    return true;
  }
  return false;
}

function advanceTurn(){
  if(!battle || !bScene) return;
  if(battle.mp) return;
  battle.targetPick = null;
  if(checkBattleEnd()) return;

  while(battle.cursor < battle.order.length && unitHp(battle.order[battle.cursor]) <= 0){
    battle.cursor++;
  }
  if(battle.cursor >= battle.order.length){
    battle.activeActor = null;
    updateTurnRing();
    refreshBattleUI();
    return endRoundPhase();
  }

  const step = battle.order[battle.cursor++];
  battle.activeActor = step;
  updateTurnRing();

  if(step.side === 'a' && step.kind === 'mon'){
    const p = battle.teamA[step.idx];
    if(p.status === 'sleep'){
      const ca = canAct(p);
      refreshBattleUI();
      if(!ca.ok) return say(ca.msg, 1000, advanceTurn);
      if(ca.wake) return say(ca.wake, 1000, promptCurrentActor);
    }
    promptCurrentActor();
    return;
  }

  if(step.side === 'a' && step.kind === 'master'){
    battle.masterA.ward = false;
    refreshBattleUI();
    promptCurrentActor();
    return;
  }

  if(step.side === 'b' && step.kind === 'mon'){
    lock = true; updateButtons(); hideAllBattleMenus(); refreshBattleUI();
    setTimeout(()=> runEnemyMonsterTurn(step.idx), 400);
    return;
  }

  if(step.side === 'b' && step.kind === 'master'){
    battle.masterB.ward = false;
    lock = true; updateButtons(); hideAllBattleMenus(); refreshBattleUI();
    setTimeout(runEnemyMasterTurn, 400);
  }
}

function promptCurrentActor(){
  if(!battle || !bScene) return;
  const act = battle.activeActor;
  if(!act) return;
  lock = false;
  battle.targetPick = null;
  refreshBattleUI();
  if(act.side === 'a' && act.kind === 'master'){
    showMasterMenu();
  } else if(act.side === 'a' && act.kind === 'mon'){
    const p = battle.teamA[act.idx];
    log(`What will ${p.name} do?`);
    backToMenu();
  }
  updateButtons();
}

function promptPlayer(){
  promptCurrentActor();
}

function endRoundPhase(){
  lock = true; updateButtons(); hideAllBattleMenus();
  const ticks = collectStatusTicks(battle.teamA, battle.teamB, (m, side) =>
    (side === 'b' && !battle.trainer) ? `Wild ${m.name}` : m.name
  );
  if(!ticks.length){
    battle.round++;
    return startRound();
  }
  const runTick = (i) => {
    if(!battle || !bScene) return;
    if(i >= ticks.length){
      if(checkBattleEnd()) return;
      battle.round++;
      return startRound();
    }
    const tk = ticks[i];
    refreshBattleUI(); renderTeam();
    say(tk.msg, 1000, ()=>{
      if(tk.fainted){
        const mesh = meshForUnit(tk.side, 'mon', tk.idx);
        const label = (tk.side === 'b' && !battle.trainer) ? `Wild ${tk.mon.name}` : tk.mon.name;
        faintAnim(mesh, ()=> say(`${label} fainted!`, 1000, ()=>{
          if(checkBattleEnd()) return;
          runTick(i + 1);
        }));
      } else {
        runTick(i + 1);
      }
    });
  };
  runTick(0);
}

// ---- message box: typewriter + blips ----
let typeTimer = null, actx = null;
function blip(){
  try{
    actx = actx || new (window.AudioContext||window.webkitAudioContext)();
    if(actx.state === 'suspended') actx.resume();
    const o = actx.createOscillator(), gn = actx.createGain();
    o.type = 'square'; o.frequency.value = 760 + Math.random()*180;
    gn.gain.value = .03;
    o.connect(gn); gn.connect(actx.destination);
    const t = actx.currentTime;
    gn.gain.exponentialRampToValueAtTime(.001, t+.05);
    o.start(t); o.stop(t+.06);
  }catch(e){}
}
function log(msg){
  if(typeTimer){ clearInterval(typeTimer); typeTimer = null; }
  const el = $('blog'); el.textContent = '';
  let i = 0;
  typeTimer = setInterval(()=>{
    el.textContent = msg.slice(0, ++i);
    if(i % 2 === 0) blip();
    if(i >= msg.length){ clearInterval(typeTimer); typeTimer = null; }
  }, 16);
}
function say(msg, ms, cb){ log(msg); setTimeout(cb, ms); }

function hitEffect(mesh){
  if(!mesh) return;
  const saved = [];
  mesh.traverse(o=>{
    if(o.isMesh){ saved.push([o, o.material.color.getHex()]);
      o.material.color.setHex(0xff5544); }
  });
  const bp = mesh.userData.basePos || mesh.position;
  const x0 = bp.x, y0 = bp.y;
  mesh.userData.animating = true;
  tween(.4, k=>{
    mesh.position.x = x0 + Math.sin(k*40)*.15*(1-k);
    mesh.position.y = y0 + Math.sin(k*Math.PI)*.1;
  }, ()=>{
    saved.forEach(([o,c]) => o.material.color.setHex(c));
    mesh.position.x = x0; mesh.position.y = y0;
    mesh.userData.animating = false;
  });
}

function attackAnim(att, def, fx, onHit){
  if(!att || !def || !bScene){ onHit(); return; }
  const scn = bScene;
  const mid = att.position.clone().lerp(def.position, .45);
  camGoal = new THREE.Vector3(mid.x*.35, 5.2, 12.5);
  lookGoal = def.position.clone().add(new THREE.Vector3(0,1.1,0));

  const a0 = (att.userData.basePos || att.position).clone();
  const leap = a0.clone().lerp(def.position, .48);
  leap.y += (fx === 'bodyslam' ? 3.2 : fx === 'quick' ? .6 : 1.0);
  att.userData.animating = true;

  tween(.28, k=>{
    att.position.lerpVectors(a0, leap, EZ.out(k));
  }, ()=>{
    playMoveFx(scn, fx, att, def, ()=>{
      impactBurst(scn, def.position, FX_COL[fx] || 0xffeb3b);
      hitEffect(def);
      onHit();
      tween(.28, k=>{
        att.position.lerpVectors(leap, a0, EZ.io(k));
      }, ()=>{
        att.position.copy(a0);
        att.userData.animating = false;
        resetBattleCam();
      });
    });
  });
}

function faintAnim(mesh, cb){
  if(!mesh || mesh.userData.fainted){ if(cb) cb(); return; }
  mesh.userData.fainted = true;
  mesh.userData.animating = true;
  const y0 = (mesh.userData.basePos ? mesh.userData.basePos.y : mesh.position.y);
  tween(.65, k=>{
    mesh.rotation.x = -k * Math.PI/2;
    mesh.position.y = y0 - k*.4;
  }, ()=>{
    mesh.userData.animating = false;
    if(cb) cb();
  });
}

function masterCastAnim(mesh, cb){
  if(!mesh){ cb(); return; }
  const y0 = (mesh.userData.basePos ? mesh.userData.basePos.y : mesh.position.y);
  const o = mesh.userData.halo;
  mesh.userData.animating = true;
  tween(.35, k=>{
    mesh.position.y = y0 + Math.sin(k*Math.PI)*.7;
    if(o) o.scale.setScalar(.9 + Math.sin(k*Math.PI)*1.6);
  }, ()=>{
    mesh.position.y = y0;
    mesh.userData.animating = false;
    cb();
  });
}

// ---- EXECUTE MONSTER MOVE ----
function executePlayerMonsterMove(monIdx, moveIdx, target){
  const p = battle.teamA[monIdx];
  const mv = p.moves[moveIdx];
  if(!p || !mv || mv.pp <= 0) return;
  lock = true; updateButtons(); hideAllBattleMenus();
  mv.pp--;

  if(battle.mp && typeof mpQueueMonsterMove === 'function'){
    mpQueueMonsterMove(monIdx, moveIdx, target);
    return;
  }

  if(p.status === 'paralyze'){
    const ca = canAct(p);
    if(!ca.ok) return say(ca.msg, 1000, advanceTurn);
  }

  const attMesh = meshForUnit('a', 'mon', monIdx);
  const defMesh = meshForUnit(target.side, target.kind, target.idx);
  const defUnit = target.unit;
  const who = p.name;
  const defLabel = target.kind === 'master'
    ? defUnit.name
    : (!battle.trainer ? `Wild ${defUnit.name}` : defUnit.name);

  masterCastAnim(bMon.w, ()=>{});
  say(`${who} used ${mv.n}!`, 850, ()=>{
    const D = (typeof diff==='function') ? diff() : {dmgTaken:1, dmgDealt:1};
    const wardActive = (target.side === 'b' && battle.masterB && battle.masterB.ward);
    const res = calcDamage(p, defUnit, mv, {
      dmgDealt: D.dmgDealt * (wardActive ? .5 : 1),
      playerAttacking: true
    });
    if(res.miss) return say(`${who}'s attack missed!`, 950, advanceTurn);

    if(res.dmg <= 0){
      if(target.kind === 'master'){
        return say(`${defLabel} resisted the status effect!`, 950, advanceTurn);
      }
      const stMsg = applyStatus(defUnit, mv, defLabel);
      refreshBattleUI();
      return say(stMsg || 'But it failed!', 1000, advanceTurn);
    }

    attackAnim(attMesh, defMesh, mv.fx, ()=>{
      defUnit.hp = Math.max(0, defUnit.hp - res.dmg);
      refreshBattleUI();
      const msgs = [];
      if(wardActive) msgs.push('The enemy Ward absorbed half the damage!');
      if(res.crit) msgs.push('A critical hit!');
      if(target.kind !== 'master'){
        if(res.m > 1) msgs.push("It's super effective!");
        else if(res.m < 1) msgs.push("It's not very effective...");
        const stMsg = applyStatus(defUnit, mv, defLabel);
        if(stMsg) msgs.push(stMsg);
      }
      const runMsgs = (i) => {
        if(i >= msgs.length){
          if(defUnit.hp <= 0){
            return faintAnim(defMesh, ()=> say(`${defLabel} fainted!`, 1000, advanceTurn));
          }
          return advanceTurn();
        }
        say(msgs[i], 900, ()=> runMsgs(i+1));
      };
      setTimeout(()=> runMsgs(0), 220);
    });
  });
}

// ---- EXECUTE MASTER SKILL ----
function executeMasterSkill(side, skillIdx, target, done){
  const master = side === 'a' ? battle.masterA : battle.masterB;
  const sk = master && master.skills[skillIdx];
  if(!master || !sk || sk.pp <= 0) return done();
  lock = true; updateButtons(); hideAllBattleMenus();
  sk.pp--;

  const casterMesh = meshForUnit(side, 'master', -1);
  const foeSide = side === 'a' ? 'b' : 'a';
  const foeMaster = foeSide === 'a' ? battle.masterA : battle.masterB;

  say(`${master.name} casts ${sk.name}!`, 800, ()=> masterCastAnim(casterMesh, ()=>{
    if(sk.kind === 'heal'){
      const before = master.hp;
      master.hp = Math.min(master.maxHp, master.hp + sk.heal);
      const col = side === 'a' ? 0x8ce05a : 0xe0245e;
      if(casterMesh){
        const at = casterMesh.position.clone().add(new THREE.Vector3(0,1.2,0));
        sparkBurst(bScene, at, col, 18, 2.2, .7);
        fxRing(bScene, casterMesh.position, col, 4.5, .7);
        flashLight(col, 2.5, at, .5);
      }
      refreshBattleUI();
      return say(`${master.name} recovered ${master.hp - before} HP!`, 1000, done);
    }

    if(sk.kind === 'ward'){
      master.ward = true;
      const col = side === 'a' ? 0x9fb4ff : 0xb06cff;
      if(casterMesh){
        const at = casterMesh.position.clone().add(new THREE.Vector3(0,1.2,0));
        sparkBurst(bScene, at, col, 16, 2, .7);
        fxRing(bScene, casterMesh.position, col, 4.5, .7);
        flashLight(col, 2.5, at, .5);
      }
      refreshBattleUI();
      const teamLabel = side === 'a' ? 'your team' : `${master.name}'s team`;
      return say(`A protective Ward shields ${teamLabel} for 1 turn!`, 1000, done);
    }

    // Arcane Bolt (50 power typeless damage)
    const defUnit = target.unit;
    const defMesh = meshForUnit(target.side, target.kind, target.idx);
    const defLabel = target.kind === 'master'
      ? defUnit.name
      : (!battle.trainer && target.side === 'b' ? `Wild ${defUnit.name}` : defUnit.name);

    const D = (typeof diff==='function') ? diff() : {dmgTaken:1, dmgDealt:1};
    const wardActive = !!(foeMaster && foeMaster.ward);
    const res = calcDamage(master, defUnit, { p: sk.power, acc: 100, fx: 'arcane' }, {
      dmgDealt: side === 'a' ? D.dmgDealt * (wardActive ? .5 : 1) : 1,
      dmgTaken: side === 'b' ? D.dmgTaken * (wardActive ? .5 : 1) : 1,
      playerAttacking: side === 'a'
    });

    camGoal = new THREE.Vector3(side === 'a' ? -1 : 1, 5.2, 12.5);
    if(defMesh) lookGoal = defMesh.position.clone().add(new THREE.Vector3(0,1.2,0));

    playMoveFx(bScene, 'arcane', casterMesh, defMesh, ()=>{
      if(defMesh){
        impactBurst(bScene, defMesh.position, 0x9fb4ff);
        hitEffect(defMesh);
      }
      defUnit.hp = Math.max(0, defUnit.hp - res.dmg);
      refreshBattleUI();
      resetBattleCam();
      const msgs = [];
      if(wardActive) msgs.push('The Ward absorbed half the damage!');
      if(res.crit) msgs.push('A critical hit!');
      msgs.push(`${defLabel} took ${res.dmg} damage!`);
      const runMsgs = (i) => {
        if(i >= msgs.length){
          if(defUnit.hp <= 0){
            return faintAnim(defMesh, ()=> say(`${defLabel} fainted!`, 1000, done));
          }
          return done();
        }
        say(msgs[i], 900, ()=> runMsgs(i+1));
      };
      setTimeout(()=> runMsgs(0), 220);
    });
  }));
}

// ---- ENEMY AI ----
function pickEnemyTarget(){
  const mons = legalTargets('a', false);
  const ma = battle.masterA;
  if(!mons.length && ma && ma.hp > 0) return { side:'a', kind:'master', idx:-1, unit:ma };
  if(ma && ma.hp > 0){
    // Attack Master A ~25% of the time (more if Master A is low HP)
    const masterWeight = ma.hp <= 45 ? 0.5 : 0.25;
    if(Math.random() < masterWeight) return { side:'a', kind:'master', idx:-1, unit:ma };
  }
  return mons[Math.floor(Math.random() * mons.length)];
}

function runEnemyMonsterTurn(monIdx){
  if(!battle || !bScene) return;
  const e = battle.teamB[monIdx];
  if(!e || e.hp <= 0) return advanceTurn();
  ensureMonFields(e);

  const ca = canAct(e);
  if(ca.wake){
    refreshBattleUI();
    return say(ca.wake, 900, ()=> runEnemyMonsterTurnAfterCheck(monIdx));
  }
  if(!ca.ok) return say(ca.msg, 950, advanceTurn);
  runEnemyMonsterTurnAfterCheck(monIdx);
}

function runEnemyMonsterTurnAfterCheck(monIdx){
  if(!battle || !bScene) return;
  const e = battle.teamB[monIdx];
  const target = pickEnemyTarget();
  if(!target) return advanceTurn();

  const usable = e.moves.filter(m => m.pp > 0);
  const pool = usable.length ? usable : [e.moves[0]];
  // Avoid status-only moves if targeting Master (Master is immune to status)
  const dmgPool = target.kind === 'master' ? pool.filter(m => m.p > 0) : pool;
  const pickPool = dmgPool.length ? dmgPool : pool;
  const mv = pickPool[Math.floor(Math.random() * pickPool.length)];
  mv.pp = Math.max(0, (mv.pp || 0) - 1);

  const attMesh = meshForUnit('b', 'mon', monIdx);
  const defMesh = meshForUnit(target.side, target.kind, target.idx);
  const defUnit = target.unit;
  const who = battle.trainer ? e.name : `Wild ${e.name}`;
  const defLabel = defUnit.name;

  say(`${who} used ${mv.n}!`, 850, ()=>{
    const D = (typeof diff==='function') ? diff() : {dmgTaken:1, dmgDealt:1};
    const wardActive = !!(battle.masterA && battle.masterA.ward);
    const res = calcDamage(e, defUnit, mv, {
      dmgTaken: D.dmgTaken * (wardActive ? .5 : 1),
      playerAttacking: false
    });
    if(res.miss) return say(`${who}'s attack missed!`, 950, advanceTurn);

    if(res.dmg <= 0){
      if(target.kind === 'master') return say('But it failed!', 900, advanceTurn);
      const stMsg = applyStatus(defUnit, mv, defLabel);
      refreshBattleUI(); renderTeam();
      return say(stMsg || 'But it failed!', 950, advanceTurn);
    }

    attackAnim(attMesh, defMesh, mv.fx, ()=>{
      defUnit.hp = Math.max(0, defUnit.hp - res.dmg);
      refreshBattleUI(); renderTeam();
      const msgs = [];
      if(wardActive) msgs.push('Your Ward absorbed half the damage!');
      if(res.crit) msgs.push('A critical hit!');
      if(target.kind !== 'master'){
        if(res.m > 1) msgs.push("It's super effective!");
        else if(res.m < 1) msgs.push("It's not very effective...");
        const stMsg = applyStatus(defUnit, mv, defLabel);
        if(stMsg) msgs.push(stMsg);
      }
      const runMsgs = (i) => {
        if(i >= msgs.length){
          if(defUnit.hp <= 0){
            return faintAnim(defMesh, ()=> say(`${defLabel} fainted!`, 1000, advanceTurn));
          }
          return advanceTurn();
        }
        say(msgs[i], 900, ()=> runMsgs(i+1));
      };
      setTimeout(()=> runMsgs(0), 220);
    });
  });
}

function runEnemyMasterTurn(){
  if(!battle || !bScene || !battle.masterB) return advanceTurn();
  const mb = battle.masterB;
  if(mb.hp <= 0) return advanceTurn();

  const idxOf = id => mb.skills.findIndex(s => s.id === id);
  const mendIdx = idxOf('mend');
  const wardIdx = idxOf('ward');
  const boltIdx = idxOf('bolt');

  const mendOk = mendIdx >= 0 && mb.skills[mendIdx].pp > 0;
  const wardOk = wardIdx >= 0 && mb.skills[wardIdx].pp > 0;
  const boltOk = boltIdx >= 0 && mb.skills[boltIdx].pp > 0;

  if(mendOk && mb.hp <= mb.maxHp * 0.55){
    return executeMasterSkill('b', mendIdx, null, advanceTurn);
  }
  if(wardOk && mb.hp <= mb.maxHp * 0.75 && Math.random() < 0.35){
    return executeMasterSkill('b', wardIdx, null, advanceTurn);
  }
  if(boltOk){
    const target = pickEnemyTarget();
    if(!target) return advanceTurn();
    return executeMasterSkill('b', boltIdx, target, advanceTurn);
  }
  if(mendOk && mb.hp < mb.maxHp){
    return executeMasterSkill('b', mendIdx, null, advanceTurn);
  }
  if(wardOk){
    return executeMasterSkill('b', wardIdx, null, advanceTurn);
  }
  say(`${mb.name} has no skill PP left!`, 900, advanceTurn);
}

// ---- SOUL GEM (wild only) ----
function levelUp(m){ m.level++; m.maxHp += 14; m.hp = Math.min(m.maxHp, m.hp + 14); if(typeof scheduleSave==='function') scheduleSave(0); }
function throwBall(targetIdx){
  if(lock || !battle || !bScene) return;
  lock = true; updateButtons(); hideAllBattleMenus();
  if(battle.trainer) return say("You can't catch a Trainer's monster!", 1100, promptCurrentActor);
  if(bag.ball <= 0) return say('You have no Soul Gems left!', 1000, promptCurrentActor);
  const idx = targetIdx == null ? battle.teamB.findIndex(m => m.hp > 0) : targetIdx;
  const e = battle.teamB[idx];
  const eMesh = meshForUnit('b', 'mon', idx);
  if(!e || e.hp <= 0 || !eMesh) return promptCurrentActor();

  bag.ball--; refreshQuest();
  const hpRate = Math.max(0, Math.min(1, e.hp/e.maxHp));
  const statusBonus = e.status ? 0.15 : 0;
  const rate = Math.min(.95, .25 + (1-hpRate)*0.55 + statusBonus);

  say('The Wizard hurls a Soul Gem!', 700, ()=>{
    const gem = makeBall();
    const w = bMon.w;
    const from = (w ? w.position.clone() : eMesh.position.clone()).add(new THREE.Vector3(.7,2.7,0));
    const above = eMesh.position.clone().add(new THREE.Vector3(0,3.4,0));
    const baseP = eMesh.userData.basePos || eMesh.position;
    const ground = baseP.clone().setY(baseP.y + .45);
    const e0 = baseP.clone(), s0 = eMesh.userData.baseScale || eMesh.scale.x;
    gem.position.copy(from); bScene.add(gem);
    const halo = gem.userData.halo;
    masterCastAnim(w, ()=>{});
    camGoal = new THREE.Vector3(4,6.5,13);
    lookGoal = above.clone().setY(2.2);

    tween(.6, k=>{
      gem.position.lerpVectors(from, above, EZ.io(k));
      gem.position.y += Math.sin(k*Math.PI) * 1.6;
      gem.rotation.y += .4; gem.rotation.z += .12;
      if(Math.random() < .8) sparkBurst(bScene, gem.position.clone(), 0xd9a6ff, 1, .7, .35);
    }, ()=>{
      battle.capturing = true;
      flashLight(0xb06cff, 6, above, .7); shake(.18);
      const pullRing = (delay, col) => setTimeout(()=>{
        const m = new THREE.Mesh(new THREE.RingGeometry(.9,1.05,40),
          new THREE.MeshBasicMaterial({ color:col, transparent:true, opacity:0, side:THREE.DoubleSide, blending:THREE.AdditiveBlending, depthWrite:false }));
        m.rotation.x = -Math.PI/2; m.position.copy(above); bScene.add(m);
        tween(.55, k=>{ m.scale.setScalar(5.5*(1-k)+.3); m.material.opacity = Math.sin(k*Math.PI)*.9; }, ()=> fxRemove(bScene, m));
      }, delay);
      for(let i=0;i<5;i++) pullRing(i*200, i%2 ? 0xe0245e : 0xb06cff);
      const pull = above.clone().setY(above.y - .9);
      const bits = Array.from({length:30}, (_, i)=>({
        s: glowSprite(bScene, e0, i%3 ? 0xd9a6ff : 0xe0245e, .3 + Math.random()*.25),
        a: Math.random()*6.28, r: .5 + Math.random()*1.3, d: Math.random()*.45, y: .3 + Math.random()*2.2 }));
      tween(1.2, k=>{
        const p = Math.min(1, k/.92), pp = p*p;
        eMesh.position.lerpVectors(e0, pull, pp);
        eMesh.scale.setScalar(Math.max(.01, s0*(1-pp)));
        eMesh.rotation.y += .25 + pp*.9;
        for(const o of bits){
          const kk = Math.min(1, Math.max(0, (k - o.d)/(1 - o.d))), ee = kk*kk, ang = o.a + kk*7, rr = o.r*(1-ee);
          o.s.position.set(e0.x*(1-ee) + above.x*ee + Math.cos(ang)*rr,
                           e0.y + o.y*(1-ee) + (above.y - e0.y)*ee,
                           e0.z*(1-ee) + above.z*ee + Math.sin(ang)*rr);
          o.s.material.opacity = 1 - kk*.35;
        }
        gem.rotation.y += .5;
        if(halo) halo.scale.setScalar(1.6 + Math.sin(k*30)*.35 + pp*1.2);
      }, ()=>{
        bits.forEach(o => fxRemove(bScene, o.s));
        eMesh.scale.setScalar(.01);
        flashLight(0xffffff, 5, above, .4); shake(.12);
        sparkBurst(bScene, above, 0xffffff, 18, 2, .5);
        tween(.45, k=>{
          gem.position.lerpVectors(above, ground, EZ.out(k));
          gem.rotation.x = k*5; gem.rotation.y += .3;
        }, ()=>{
          fxRing(bScene, ground, 0xb06cff, 3.5, .5); shake(.1);
          camGoal = new THREE.Vector3(4,4.5,11); lookGoal = ground.clone().setY(1.2);
          const t0 = performance.now();
          let lastPulse = -1;
          const wobble = () => {
            const el = (performance.now()-t0)/1000;
            gem.rotation.set(0, el*2, Math.sin(el*18)*.5);
            if(halo) halo.scale.setScalar(1.5 + (Math.sin(el*14)*.5+.5)*.9);
            const pulse = Math.floor(el/.45);
            if(pulse !== lastPulse && pulse < 3){ lastPulse = pulse; flashLight(0xb06cff, 2.5, ground.clone().setY(1), .3); fxRing(bScene, ground, pulse===2 ? 0xe0245e : 0xb06cff, 2.6, .4); }
            if(el < 1.45) return requestAnimationFrame(wobble);
            if(Math.random() < rate){
              battle.capturing = false;
              e.hp = 0;
              eMesh.userData.fainted = true;
              sparkBurst(bScene, ground.clone().setY(1.2), 0xffd54f, 26, 3, .9);
              flashLight(0xffd54f, 4, ground.clone().setY(1.5), .6);
              const owned = team.find(m => m.sp.id === e.sp.id);
              const afterCatch = () => {
                renderTeam(); refreshQuest();
                if(typeof scheduleSave==='function') scheduleSave(0);
                if(battle.teamB.some(m => m.hp > 0)){
                  resetBattleCam();
                  advanceTurn();
                } else {
                  endBattle();
                }
              };
              if(owned){
                levelUp(owned);
                if(typeof markCaught==='function') markCaught(e.sp.id);
                say(`Gotcha! ${e.name} is already yours, so ${owned.name} absorbed its soul and grew!`, 1400, ()=>{
                  say(`${owned.name} grew to Lv${owned.level}!`, 1300, afterCatch);
                });
              } else {
                say(`Gotcha! ${e.name} was sealed in the Soul Gem!`, 1400, ()=>{
                  if(typeof markCaught==='function') markCaught(e.sp.id);
                  const caught = {...e, hp:e.maxHp, status:null, sleepTurns:0};
                  ensureMonFields(caught);
                  if(team.length < 6) team.push(caught);
                  else { GS.flags.box = GS.flags.box || []; GS.flags.box.push({id:caught.sp.id,name:caught.name,type:caught.type,level:caught.level,maxHp:caught.maxHp,hp:caught.hp,xp:caught.xp||0,status:null,sleepTurns:0,speed:caught.speed||10,moves:caught.moves}); showZone('Sent to storage box'); }
                  afterCatch();
                });
              }
            } else {
              flashLight(0xe0245e, 5, ground.clone().setY(1.5), .6); shake(.2);
              fxRing(bScene, ground, 0xe0245e, 5, .6);
              sparkBurst(bScene, ground.clone().setY(1), 0xe0245e, 24, 3, .7);
              bScene.remove(gem);
              eMesh.position.copy(e0); eMesh.rotation.set(0, eMesh.userData.baseRotY || 0, 0);
              battle.capturing = false;
              say(`Oh no! ${e.name} broke out of the Soul Gem!`, 1100, ()=>{
                tween(.3, k=> eMesh.scale.setScalar(.01 + k*(s0-.01)), ()=>{
                  resetBattleCam();
                  advanceTurn();
                });
              });
            }
          };
          wobble();
        });
      });
    });
  });
}

// ---- BATTLE RESULTS ----
function winBattle(){
  if(!battle) return;
  lock = true; updateButtons(); hideAllBattleMenus();
  const living = battle.teamA.filter(m => m.hp > 0);
  const totalXp = battle.teamB.reduce((sum, e)=> sum + 8 + e.level*6 + (battle.trainer ? 10 : 0), 0);
  const eachXp = Math.max(8, Math.floor(totalXp / Math.max(1, Math.ceil(living.length * 0.75))));

  const evoQueue = [];
  let gainedSample = eachXp;
  living.forEach(p => {
    ensureMonFields(p);
    const res = (typeof gainXp==='function') ? gainXp(p, eachXp) : {gained:eachXp, ups:[]};
    gainedSample = res.gained;
    p.hp = Math.min(p.maxHp, p.hp + 8);
    const evo = (res.ups.find(u => u.evo) || {}).evo;
    if(evo) evoQueue.push(`What? ${evo.from} is evolving... into ${evo.to}!`);
  });

  if(!battle.trainer && typeof addMoney==='function'){
    const prize = battle.teamB.reduce((s, e)=> s + 15 + e.level*4, 0);
    addMoney(prize);
  }
  battle.teamB.forEach(e => { if(typeof markSeen==='function') markSeen(e.sp.id); });
  if(typeof scheduleSave==='function') scheduleSave(0);

  const headMsg = battle.masterB && battle.masterB.hp <= 0
    ? `${battle.trainer.name} fell! Living monsters gained +${gainedSample} XP!`
    : `Victory! Living monsters gained +${gainedSample} XP!`;

  say(headMsg, 1400, ()=>{
    const showEvos = (i) => {
      if(i < evoQueue.length) return say(evoQueue[i], 1600, ()=> showEvos(i+1));
      renderTeam(); refreshQuest();
      if(battle.trainer){
        const t = battle.trainer;
        say(`${t.name} admits defeat!`, 1200, ()=>{
          t.onBeat();
          if(typeof scheduleSave==='function') scheduleSave(0);
          renderTeam(); refreshQuest();
          const msg = t.id === 'vale'
            ? `You beat the Champion, ${t.name}! You are the new Monsterlands champion!`
            : `You beat ${t.name}! Got rewards!`;
          say(msg, 1600, endBattle);
        });
      } else {
        endBattle();
      }
    };
    showEvos(0);
  });
}

function loseBattle(){
  if(!battle) return;
  lock = true; updateButtons(); hideAllBattleMenus();
  const msg = (battle.masterA && battle.masterA.hp <= 0)
    ? 'Your Master fell in battle! You hurry home to rest...'
    : 'You have no more monsters! You hurry home to rest...';
  say(msg, 1800, ()=>{
    team.forEach(m => { m.hp = m.maxHp; m.status = null; m.sleepTurns = 0; });
    endBattle(); renderTeam();
    transition(()=> gotoWorld(OUT, 0, 6));
  });
}

function endBattle(){
  if(bScene){ disposeScene(bScene); }
  bScene = null; bMon = null; bCam = null;
  inBattle = false; battle = null; lock = false;
  if(typeof scheduleSave==='function') scheduleSave(0);
  $('battleBottom').classList.remove('show');
  $('enemyBox').style.display = 'none';
  $('playerBox').style.display = 'none';
  setOverworldUI(true);
  renderTeam();
  refreshQuest();
}
