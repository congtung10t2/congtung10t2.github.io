// ================= BATTLE STATE =================
let bScene = null, bCam = null, bMon = null;
let battle = null, lock = false, inBattle = false;
let camGoal = null, lookGoal = null, lookCur = new THREE.Vector3();
const BS = 1.6;
const POS_P = new THREE.Vector3(-3.5, .5, 5.5);
const POS_E = new THREE.Vector3( 3.5, .5, -3);

function buildBattleScene(){
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x9fd8ff);
  s.fog = new THREE.Fog(0x9fd8ff, 45, 100);
  s.add(new THREE.HemisphereLight(0xbfe8ff, 0x3a7d2c, .95));
  const l = new THREE.DirectionalLight(0xfff2cc, .9);
  l.position.set(10,20,10); l.castShadow = true;
  l.shadow.mapSize.set(1024,1024);
  s.add(l);
  const rim = new THREE.DirectionalLight(0xbfd8ff, .4);
  rim.position.set(-12,8,-10); s.add(rim);
  bFxLight = new THREE.PointLight(0xffffff, 0, 30, 1.6);
  bFxLight.position.set(0,3,0); s.add(bFxLight);
  const g = new THREE.Mesh(new THREE.CircleGeometry(40,40),
    new THREE.MeshLambertMaterial({ color:0x6cb84e }));
  g.rotation.x = -Math.PI/2; g.receiveShadow = true; s.add(g);
  const padMat = new THREE.MeshLambertMaterial({ color:0x8fd06a });
  const ePad = new THREE.Mesh(new THREE.CylinderGeometry(2.4,2.8,.5,24), padMat);
  ePad.position.set(POS_E.x, .25, POS_E.z); ePad.receiveShadow = true; s.add(ePad);
  const pPad = new THREE.Mesh(new THREE.CylinderGeometry(2.4,2.8,.5,24), padMat);
  pPad.position.set(POS_P.x, .25, POS_P.z); pPad.receiveShadow = true; s.add(pPad);
  for(let i=0;i<16;i++){
    const a = i/16 * Math.PI*2;
    const tr = new THREE.Mesh(new THREE.ConeGeometry(1.6,4,8),
      new THREE.MeshLambertMaterial({ color:0x2e7d32 }));
    tr.position.set(Math.cos(a)*26, 2, Math.sin(a)*26); s.add(tr);
  }
  const pMon = makeMonster(team[activeIdx].sp, BS);
  pMon.position.copy(POS_P); s.add(pMon);
  faceTo(pMon, POS_E.x, POS_E.z);
  const eMon = makeMonster(battle.enemy.sp, BS);
  eMon.position.copy(POS_E); s.add(eMon);
  faceTo(eMon, POS_P.x, POS_P.z);

  camGoal = new THREE.Vector3(0, 6, 14);
  lookGoal = new THREE.Vector3(0, 2, 1);
  lookCur.set(0,2,1);
  return { scene:s, pMon, eMon };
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

// ================= BATTLE FLOW =================
function beginBattle(enemy, trainer){
  if(inBattle || !team.length) return;
  inBattle = true; lock = true;
  ensureMonFields(enemy);
  if(trainer) trainer.team.forEach(ensureMonFields);
  team.forEach(ensureMonFields);
  if(typeof markSeen==='function') markSeen(enemy.sp.id);
  battle = { enemy, trainer: trainer || null, queue: trainer ? trainer.team.slice(1) : [] };

  const B = buildBattleScene();
  bScene = B.scene; bMon = { p:B.pMon, e:B.eMon };
  bCam = new THREE.PerspectiveCamera(55, innerWidth/innerHeight, .1, 200);
  bCam.position.set(0, 18, 34);
  bCam.lookAt(lookCur);

  setOverworldUI(false);
  $('vsIntro').style.display = 'flex';
  $('enemyBox').style.display = 'block';
  $('playerBox').style.display = 'block';
  backToMenu();

  const p = team[activeIdx];
  $('eName').textContent = enemy.name;
  $('eLvl').textContent = 'Lv'+enemy.level;
  $('eType').innerHTML = typeBadge(enemy.type);
  $('pName').textContent = p.name;
  $('pLvl').textContent = 'Lv'+p.level;
  $('pType').innerHTML = typeBadge(p.type);
  refreshBattleUI();

  const lines = trainer
    ? [`${trainer.name} wants to battle!`, `${trainer.name} sent out ${enemy.name}!`, `Go! ${p.name}! I choose you!`]
    : [`Go! ${p.name}! I choose you!`];
  const seq = (i) => {
    if(i >= lines.length) return promptPlayer();
    log(lines[i]);
    setTimeout(()=> seq(i+1), 1300);
  };
  setTimeout(()=>{
    $('vsIntro').style.display = 'none';
    $('battleBottom').classList.add('show');
    seq(0);
  }, 1400);
}

function backToMenu(){
  $('moveMenu').style.display = 'none';
  $('partyMenu').style.display = 'none';
  $('bagMenu').style.display = 'none';
  $('mainMenu').style.display = 'grid';
}
function showMoves(){
  if(lock || !battle || !bScene) return;
  const p = team[activeIdx];
  $('mainMenu').style.display = 'none';
  $('moveMenu').style.display = 'grid';
  $('moveMenu').innerHTML = p.moves.map((m,i)=>
    `<button class="mbtn" ${m.pp<=0?'disabled':''} onclick="useMove(${i})">
       ${m.n}<small>PP ${m.pp}/${m.ppMax}</small>${effLabel(m, p)}
     </button>`).join('')
    + `<button class="mbtn wide" onclick="backToMenu()">◀ BACK</button>`;
}
function showParty(){
  if(lock || !battle || !bScene) return;
  $('mainMenu').style.display = 'none';
  $('partyMenu').style.display = 'grid';
  $('partyMenu').innerHTML = team.map((m,i)=>{
    const dis = (i===activeIdx || m.hp<=0) ? 'disabled' : '';
    const pic = PORTRAITS[m.sp.id] ? `<img src="${PORTRAITS[m.sp.id]}">` : '';
    return `<button class="mbtn pmBtn" ${dis} onclick="switchTo(${i})">
      ${pic}<span>${m.name}<small>Lv${m.level} • ${Math.max(0,m.hp)}/${m.maxHp} HP</small></span>
    </button>`;
  }).join('') + `<button class="mbtn wide" onclick="backToMenu()">◀ BACK</button>`;
  log('Choose a Pokémon to switch to...');
}
// effectiveness hint shown on each move button
function effLabel(m, p){
  const k = eff(m.fx === 'tackle' ? 'normal' : p.type, battle.enemy.type);
  if(k > 1) return '<span class="eff" style="color:#2e7d32">▲ SUPER EFFECTIVE</span>';
  if(k < 1) return '<span class="eff" style="color:#c62828">▼ not very effective</span>';
  return '';
}

// ---- BAG ----
function showBag(){
  if(lock || !battle || !bScene) return;
  const btn = (id, desc, disabled) =>
    `<button class="mbtn" ${disabled?'disabled':''} onclick="useItem('${id}')">
       ${ITEMS[id].name} x${bag[id]||0}<small>${desc}</small>
     </button>`;
  const catchDesc = battle.trainer ? "Can't catch a Trainer's Pokémon" : 'Catch the wild Pokémon';
  $('mainMenu').style.display = 'none';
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
  if(lock || !battle || !bScene) return;
  if((bag[id]||0) <= 0) return;
  if(id === 'ball') return throwBall();
  const p = team[activeIdx]; ensureMonFields(p);
  lock = true; updateButtons(); backToMenu();
  const item = ITEMS[id];
  if(item.cure){
    if(p.status !== item.cure) return say(`${p.name} doesn't need that.`, 1000, promptPlayer);
    p.status=null; p.sleepTurns=0; bag[id]--; refreshBattleUI(); renderTeam(); refreshQuest();
    return say(`${p.name} was cured!`, 1000, ()=> setTimeout(enemyTurn, 400));
  }
  if(p.hp >= p.maxHp){
    return say(`${p.name} is already at full HP!`, 1000, promptPlayer);
  }
  bag[id]--;
  const before = p.hp;
  p.hp = Math.min(p.maxHp, p.hp + item.heal);
  refreshBattleUI(); renderTeam(); refreshQuest();
  say(`${p.name} recovered ${p.hp - before} HP!`, 1100, ()=> setTimeout(enemyTurn, 400));
};

$('fightBtn').onclick = showMoves;
$('bagBtn').onclick = showBag;
$('switchBtn').onclick = showParty;

function promptPlayer(){
  lock = false;
  const p = team[activeIdx];
  log(`What will ${p.name} do?`);
  backToMenu();
  updateButtons();
}
function updateButtons(){
  document.querySelectorAll('#battleBottom button').forEach(b => b.disabled = lock);
}
function refreshBattleUI(){
  const e = battle.enemy, p = team[activeIdx];
  // keep the player's name, level and type in sync with the Pokémon on the field
  $('pName').textContent = p.name;
  $('pLvl').textContent = 'Lv'+p.level;
  $('pType').innerHTML = typeBadge(p.type);
  const set = (id, m) => {
    const pct = Math.max(0, m.hp/m.maxHp*100);
    $(id).style.width = pct+'%';
    $(id).style.background = hpColor(pct);
  };
  set('eHp', e); set('pHp', p);
  $('eHpTxt').textContent = `${Math.max(0,e.hp)}/${e.maxHp}`;
  $('pHpTxt').textContent = `${Math.max(0,p.hp)}/${p.maxHp}`;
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
const DMG_SCALE = .45;             // scales move damage down so fights last several turns
function eff(a,d){ return (CHART[a] && CHART[a][d]) || 1; }
function say(msg, ms, cb){ log(msg); setTimeout(cb, ms); }

function hitEffect(mesh){
  const saved = [];
  mesh.traverse(o=>{
    if(o.isMesh){ saved.push([o, o.material.color.getHex()]);
      o.material.color.setHex(0xff5544); }
  });
  const x0 = mesh.position.x, y0 = mesh.position.y;
  tween(.4, k=>{
    mesh.position.x = x0 + Math.sin(k*40)*.15*(1-k);
    mesh.position.y = y0 + Math.sin(k*Math.PI)*.1;
  }, ()=>{
    saved.forEach(([o,c]) => o.material.color.setHex(c));
    mesh.position.x = x0; mesh.position.y = y0;
  });
}

// fx = 'tackle' for the basic move, otherwise the attacker's type
function attackAnim(att, def, fx, onHit){
  const scn = bScene;
  const mid = att.position.clone().lerp(def.position, .4);
  camGoal = new THREE.Vector3(mid.x*.3, 4.5, 10);
  lookGoal = def.position.clone().add(new THREE.Vector3(0,1.2,0));

  const a0 = att.position.clone();
  const leap = a0.clone().lerp(def.position, .55); leap.y += (fx === 'bodyslam' ? 3.4 : fx === 'quick' ? .6 : 1.1);

  tween(.3, k=>{
    att.position.lerpVectors(a0, leap, EZ.out(k));
  }, ()=>{
    playMoveFx(scn, fx, att, def, ()=>{
      impactBurst(scn, def.position, FX_COL[fx] || 0xffeb3b);
      hitEffect(def);
      onHit();
      tween(.3, k=>{
        att.position.lerpVectors(leap, a0, EZ.io(k));
      }, ()=>{
        camGoal = new THREE.Vector3(0,6,14);
        lookGoal = new THREE.Vector3(0,2,1);
      });
    });
  });
}
function faintAnim(mesh, cb){
  const y0 = mesh.position.y;
  tween(.7, k=>{
    mesh.rotation.x = -k * Math.PI/2;
    mesh.position.y = y0 - k*.4;
  }, cb);
}

function statusName(s){ return s==='poison'?'poisoned':s==='burn'?'burned':s==='paralyze'?'paralyzed':s==='sleep'?'asleep':''; }
function canAct(mon){
  ensureMonFields(mon);
  if(mon.status==='sleep'){
    mon.sleepTurns = (mon.sleepTurns||1) - 1;
    if(mon.sleepTurns > 0){ return {ok:false, msg:`${mon.name} is fast asleep!`}; }
    mon.status=null; return {ok:true, wake:`${mon.name} woke up!`};
  }
  if(mon.status==='paralyze' && Math.random()<.25){ return {ok:false, msg:`${mon.name} is paralyzed! It can't move!`}; }
  return {ok:true};
}
function applyStatus(target, mv, who){
  const st = mv && mv.status;
  if(!st || !target || target.hp<=0) return null;
  if(target.status) return null;
  if(Math.random() > (st.chance==null?1:st.chance)) return null;
  target.status = st.kind;
  if(st.kind==='sleep') target.sleepTurns = 2 + Math.floor(Math.random()*2);
  return `${who} is ${statusName(st.kind)}!`;
}
function endTurnStatus(mon, label){
  if(!mon || mon.hp<=0 || !mon.status) return null;
  if(mon.status==='poison' || mon.status==='burn'){
    const dmg = Math.max(1, Math.floor(mon.maxHp/10));
    mon.hp -= dmg;
    return `${label} is hurt by ${statusName(mon.status)}! (-${dmg})`;
  }
  return null;
}
function calcDamage(attacker, defender, mv){
  const power = mv.p || 0;
  if(power <= 0) return { dmg:0, m:1, crit:false, miss:false };
  const acc = mv.acc == null ? 100 : mv.acc;
  if(Math.random()*100 > acc) return { dmg:0, m:1, crit:false, miss:true };
  const m = eff(mv.fx === 'tackle' ? 'normal' : attacker.type, defender.type);
  const crit = Math.random() < 0.08;
  let dmg = Math.floor(power * (1+.08*attacker.level) * m * DMG_SCALE * (.85+Math.random()*.3));
  if(crit) dmg = Math.floor(dmg*1.5);
  // difficulty scaling
  const D = (typeof diff==='function') ? diff() : {dmgTaken:1,dmgDealt:1};
  const playerAttacking = attacker === team[activeIdx];
  if(playerAttacking) dmg = Math.floor(dmg * D.dmgDealt);
  else dmg = Math.floor(dmg * D.dmgTaken);
  return { dmg:Math.max(1,dmg), m, crit, miss:false };
}

function useMoveCommon(attacker, defender, mv, isPlayer, done){
  const who = isPlayer ? attacker.name : (battle.trainer ? attacker.name : `Wild ${attacker.name}`);
  const targetName = isPlayer ? defender.name : attacker.name;
  say(`${who} used ${mv.n}!`, 900, ()=>{
    const res = calcDamage(attacker, defender, mv);
    if(res.miss){
      return say(`${who}'s attack missed!`, 1000, done);
    }
    if(res.dmg <= 0){
      // status-only move
      const msg = applyStatus(defender, mv, isPlayer?defender.name:(battle.trainer?defender.name:`Wild ${defender.name}`));
      refreshBattleUI();
      return say(msg || 'But it failed!', 1100, done);
    }
    const doHit = ()=>{
      attackAnim(isPlayer?bMon.p:bMon.e, isPlayer?bMon.e:bMon.p, mv.fx, ()=>{
        defender.hp -= res.dmg;
        refreshBattleUI();
        const msgs = [];
        if(res.crit) msgs.push('A critical hit!');
        if(res.m>1) msgs.push("It's super effective!");
        else if(res.m<1) msgs.push("It's not very effective...");
        const stMsg = applyStatus(defender, mv, isPlayer?defender.name:(battle.trainer?defender.name:`Wild ${defender.name}`));
        if(stMsg) msgs.push(stMsg);
        const runMsgs = (i)=>{
          if(i>=msgs.length) return done();
          say(msgs[i], 1000, ()=> runMsgs(i+1));
        };
        setTimeout(()=> runMsgs(0), 250);
      });
    };
    doHit();
  });
}

// ---- player turn ----
window.useMove = function(i){
  if(lock || !battle || !bScene) return;
  const p = team[activeIdx], e = battle.enemy;
  ensureMonFields(p); ensureMonFields(e);
  const pm = p.moves[i];
  if(!pm || pm.pp <= 0) return;
  lock = true; updateButtons(); backToMenu();
  pm.pp--;

  const ca = canAct(p);
  if(ca.wake){ log(ca.wake); }
  if(!ca.ok){
    return say(ca.msg, 1000, ()=> afterPlayerAction());
  }

  // speed check: if enemy faster and hasn't acted this turn, enemy goes first? simplified: player chose move; compare speeds for order only on free turns.
  // We'll use simple order: faster goes first when both act; here player already committed, so just execute player then enemy.
  useMoveCommon(p, e, pm, true, ()=> afterPlayerAction());
};

// ---- switching (costs a turn) ----
function swapPlayerMon(idx, cb){
  const old = bMon.p;
  tween(.35, k=>{
    old.scale.setScalar(Math.max(.01, BS*(1-k)));
    old.rotation.y += .25;
  }, ()=>{
    bScene.remove(old);
    activeIdx = idx;
    bMon.p = makeMonster(team[idx].sp, BS);
    bMon.p.position.copy(POS_P);
    bMon.p.scale.setScalar(.01);
    faceTo(bMon.p, POS_E.x, POS_E.z);
    bScene.add(bMon.p);
    refreshBattleUI(); renderTeam();
    tween(.4, k=>{
      bMon.p.scale.setScalar(.01 + k*(BS-.01));
      bMon.p.position.y = POS_P.y + Math.sin(k*Math.PI)*.6;
    }, cb);
  });
}
window.switchTo = function(i){
  if(lock || !battle || !bScene) return;
  if(i === activeIdx || !team[i] || team[i].hp <= 0) return;
  lock = true; updateButtons();
  const from = team[activeIdx], to = team[i];
  say(`Come back, ${from.name}! Go, ${to.name}!`, 1000, ()=>{
    swapPlayerMon(i, ()=>{
      log(`Go! ${to.name}!`);
      setTimeout(enemyTurn, 700);
    });
  });
};

function afterPlayerAction(){
  const e = battle.enemy, p = team[activeIdx];
  if(e.hp <= 0){ faintAnim(bMon.e, ()=> setTimeout(winBattle, 800)); return; }
  // end-turn status on enemy
  const es = endTurnStatus(e, e.name);
  if(es){
    refreshBattleUI();
    return say(es, 1000, ()=>{
      if(e.hp <= 0){ faintAnim(bMon.e, ()=> setTimeout(winBattle, 800)); return; }
      setTimeout(enemyTurn, 400);
    });
  }
  setTimeout(enemyTurn, 500);
}

// ---- enemy turn ----
function enemyTurn(){
  const p = team[activeIdx], e = battle.enemy;
  ensureMonFields(p); ensureMonFields(e);
  const ca = canAct(e);
  if(!ca.ok){
    return say(ca.msg, 1000, ()=> afterEnemyAction());
  }
  // choose move (prefer damaging, sometimes status)
  const usable = e.moves.filter(m=>m.pp>0);
  const pool = usable.length ? usable : [e.moves[0]];
  const em = pool[Math.floor(Math.random()*pool.length)];
  em.pp = Math.max(0, (em.pp||0)-1);
  useMoveCommon(e, p, em, false, ()=> afterEnemyAction());
}

function afterEnemyAction(){
  const p = team[activeIdx], e = battle.enemy;
  refreshBattleUI();
  if(p.hp <= 0){
    if(typeof scheduleSave==='function') scheduleSave(0);
    faintAnim(bMon.p, ()=> setTimeout(loseBattle, 800));
    return;
  }
  const ps = endTurnStatus(p, p.name);
  if(ps){
    refreshBattleUI();
    return say(ps, 1000, ()=>{
      if(p.hp <= 0){ if(typeof scheduleSave==='function') scheduleSave(0); faintAnim(bMon.p, ()=> setTimeout(loseBattle, 800)); return; }
      promptPlayer();
    });
  }
  promptPlayer();
}

// ---- ball (wild only) ----
// Rare Candy: +1 level, +14 max HP, and the same amount healed
function levelUp(m){ m.level++; m.maxHp += 14; m.hp = Math.min(m.maxHp, m.hp + 14); if(typeof scheduleSave==='function') scheduleSave(0); }
function throwBall(){
  if(lock || !battle || !bScene) return;
  lock = true; updateButtons(); backToMenu();
  if(battle.trainer) return say("You can't catch a Trainer's Pokémon!", 1100, promptPlayer);
  if(bag.ball <= 0) return say('You have no Poké Balls left!', 1000, promptPlayer);
  bag.ball--; refreshQuest();
  const e = battle.enemy;
  const hpRate = Math.max(0, Math.min(1, e.hp/e.maxHp));
  const statusBonus = e.status ? 0.15 : 0;
  const rate = Math.min(.95, .25 + (1-hpRate)*0.55 + statusBonus);

  say('You threw a Poké Ball!', 700, ()=>{
    const ball = makeBall();
    const from = bMon.p.position.clone().add(new THREE.Vector3(0,1.8,0));
    const to = bMon.e.position.clone().add(new THREE.Vector3(0,1.2,0));
    ball.position.copy(from); bScene.add(ball);
    camGoal = new THREE.Vector3(1,4,10);
    lookGoal = bMon.e.position.clone().setY(2);

    tween(.55, k=>{
      ball.position.lerpVectors(from, to, k);
      ball.position.y += Math.sin(k*Math.PI) * 3.5;
      ball.rotation.z += .35;
    }, ()=>{
      const s0 = bMon.e.scale.x;
      tween(.35, k=> bMon.e.scale.setScalar(Math.max(.01, s0*(1-k))), ()=>{
        const t0 = performance.now();
        const shake = () => {
          const el = (performance.now()-t0)/1000;
          ball.rotation.z = Math.sin(el*22)*.55;
          if(el < 1.1) requestAnimationFrame(shake);
          else if(Math.random() < rate){
            const owned = team.find(m => m.sp.id === e.sp.id);
            if(owned){
              // already on the team: no duplicate, the caught Pokémon becomes a Rare Candy for the owned one
              levelUp(owned);
              if(typeof markCaught==='function') markCaught(e.sp.id);
              say(`Gotcha! ${e.name} is already yours, so ${owned.name} ate a Rare Candy!`, 1400, ()=>{
                say(`${owned.name} grew to Lv${owned.level}!`, 1300, ()=>{ renderTeam(); if(typeof scheduleSave==='function') scheduleSave(0); endBattle(); });
              });
            } else {
              say(`Gotcha! ${e.name} was caught!`, 1400, ()=>{
                if(typeof markCaught==='function') markCaught(e.sp.id);
                const caught = {...e, hp:e.maxHp, status:null, sleepTurns:0};
                ensureMonFields(caught);
                if(team.length < 6) team.push(caught);
                else { GS.flags.box = GS.flags.box || []; GS.flags.box.push({id:caught.sp.id,name:caught.name,type:caught.type,level:caught.level,maxHp:caught.maxHp,hp:caught.hp,xp:caught.xp||0,status:null,sleepTurns:0,speed:caught.speed||10,moves:caught.moves}); showZone('Sent to storage box'); }
                renderTeam(); refreshQuest(); if(typeof scheduleSave==='function') scheduleSave(0); endBattle();
              });
            }
          } else {
            say(`Oh no! ${e.name} broke free!`, 1100, ()=>{
              const s1 = bMon.e.scale.x;
              tween(.3, k=> bMon.e.scale.setScalar(s1 + k*(BS-s1)), ()=>{
                bScene.remove(ball);
                camGoal = new THREE.Vector3(0,6,14);
                lookGoal = new THREE.Vector3(0,2,1);
                lock = false; promptPlayer();
              });
            });
          }
        };
        shake();
      });
    });
  });
}

$('runBtn').onclick = () => {
  if(lock || !battle) return;
  lock = true; updateButtons(); backToMenu();
  if(battle.trainer) return say("No running from a Trainer battle!", 1000, promptPlayer);
  const p = team[activeIdx], e = battle.enemy;
  const chance = Math.min(.95, 0.5 + ((p.speed||10) - (e.speed||10))*0.03);
  if(Math.random() < chance){
    say('Got away safely!', 900, endBattle);
  } else {
    say("Couldn't escape!", 900, ()=> setTimeout(enemyTurn, 300));
  }
};

// ---- trainer swaps in their next Pokémon ----
function swapEnemy(mon){
  const old = bMon.e;
  tween(.35, k=>{ old.scale.setScalar(Math.max(.01, BS*(1-k))); }, ()=>{
    bScene.remove(old);
    battle.enemy = mon;
    bMon.e = makeMonster(mon.sp, BS);
    bMon.e.position.copy(POS_E); bMon.e.scale.setScalar(.01);
    faceTo(bMon.e, POS_P.x, POS_P.z);
    bScene.add(bMon.e);
    $('eName').textContent = mon.name;
    $('eLvl').textContent = 'Lv'+mon.level;
    $('eType').innerHTML = typeBadge(mon.type);
    refreshBattleUI();
    tween(.4, k=>{ bMon.e.scale.setScalar(.01 + k*(BS-.01)); }, ()=>{
      setTimeout(promptPlayer, 500);
    });
  });
}

// ---- battle results ----
function winBattle(){
  const e = battle.enemy, p = team[activeIdx];
  ensureMonFields(p);
  const xpGain = 8 + e.level*6 + (battle.trainer ? 10 : 0);
  const res = (typeof gainXp==='function') ? gainXp(p, xpGain) : {gained:xpGain, ups:[]};
  p.hp = Math.min(p.maxHp, p.hp + 8); // small post-battle recovery
  if(!battle.trainer && typeof addMoney==='function') addMoney(15 + e.level*4);
  if(typeof markSeen==='function') markSeen(e.sp.id);
  if(typeof scheduleSave==='function') scheduleSave(0);
  const lvlMsg = res.ups.length ? ` ${p.name} grew to Lv${p.level}!` : '';
  const evoMsg = (res.ups.find(u=>u.evo)||{}).evo;
  say(`${e.name} fainted! +${res.gained} XP.${lvlMsg}`, 1500, ()=>{
    const afterEvo = (cb)=>{
      if(evoMsg){ say(`What? ${evoMsg.from} is evolving... into ${evoMsg.to}!`, 1700, cb); }
      else cb();
    };
    afterEvo(()=>{
      renderTeam(); refreshQuest();
      if(battle.queue.length){
        const nxt = battle.queue.shift();
        say(`${battle.trainer.name} sends out ${nxt.name}!`, 1300, ()=> swapEnemy(nxt));
      } else if(battle.trainer){
        const t = battle.trainer;
        say(`${t.name} admits defeat!`, 1300, ()=>{
          t.onBeat();
          if(typeof scheduleSave==='function') scheduleSave(0);
          renderTeam(); refreshQuest();
          const msg = t.id === 'vale' ? `You beat the Champion, ${t.name}! You are the new PokéLands champion!`
            : `You beat ${t.name}! Got rewards!`;
          say(msg, 1700, endBattle);
        });
      } else {
        endBattle();
      }
    });
  });
}
function loseBattle(){
  const survivor = team.findIndex(m => m.hp > 0);
  say(`${team[activeIdx].name} fainted!`, 1300, ()=>{
    if(survivor >= 0){
      say(`Go! ${team[survivor].name}! I choose you!`, 1300, ()=>{
        if(bScene){
          bScene.remove(bMon.p);
          activeIdx = survivor;
          bMon.p = makeMonster(team[activeIdx].sp, BS);
          bMon.p.position.copy(POS_P);
          bMon.p.scale.setScalar(.01);
          faceTo(bMon.p, POS_E.x, POS_E.z);
          bScene.add(bMon.p);
          tween(.4, k=> bMon.p.scale.setScalar(.01 + k*(BS-.01)));
        }
        refreshBattleUI(); renderTeam();
        promptPlayer();
      });
    } else {
      say('You have no more Pokémon! You hurry home to rest...', 1800, ()=>{
        team.forEach(m => m.hp = m.maxHp);
        endBattle(); renderTeam();
        transition(()=> gotoWorld(OUT, 0, 6));
      });
    }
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
