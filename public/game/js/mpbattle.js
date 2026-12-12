// ================= MULTIPLAYER BATTLE CLIENT =================
var mpCur = null;
var mpOrigBegin = beginBattle;
var mpOrigBag = $('bagBtn').onclick;

function mpBusy(){
  return inBattle || preBattleOpen || transitioning || introActive;
}
function mpRestore(cur){
  if(!cur.snap) return;
  cur.snap.forEach(function(d, i){
    var m = team[i];
    if(!m) return;
    m.hp = d.hp; m.status = d.status; m.sleepTurns = d.sleepTurns;
    d.moves.forEach(function(v, j){ if(m.moves[j]) m.moves[j].pp = v.pp; });
  });
  activeIdx = cur.snapActive;
}
function mpFinish(cur, msg){
  if(mpCur !== cur) return;
  mpCur = null;
  mpRestore(cur);
  if(battle && battle.mp === cur) endBattle();
  else { setOverworldUI(true); renderTeam(); }
  if(msg) showZone(msg);
}
function mpAbort(msg){
  var cur = mpCur;
  if(!cur) return;
  if(cur.replaying){ cur.aborted = msg; return; }
  mpFinish(cur, msg);
}

function mpChallenge(r){
  if(!MP.online() || mpCur) return;
  if(!team.some(function(m){ return m.hp > 0; })){ showZone('Your monsters are all fainted!'); return; }
  mpCur = { id:null, phase:'inviting', side:null };
  mpSendTeam();
  MP.send({ t:'battle', targetId:r.id, team: team.map(serializeMon) });
  showZone('Challenge sent to ' + r.rname + '...');
}

MP.on('battleInviteSent', function(m){
  if(mpCur && !mpCur.id && m.battleId) mpCur.id = m.battleId;
});

MP.on('battleInvite', function(m){
  var cur = mpCur;
  if(cur || !gameOn || dialogOpen || menuOpen || mpBusy()){
    MP.send({ t:'battleDecline', battleId:m.battleId });
    return;
  }
  var fromName = (m.from && m.from.name) || m.fromName || 'Trainer';
  var t0 = performance.now();
  var ok = confirm(fromName + ' challenges you to a battle! Accept?');
  if(!ok || performance.now() - t0 > 25000 || mpCur || !MP.online() || mpBusy()){
    MP.send({ t:'battleDecline', battleId:m.battleId });
    return;
  }
  mpCur = { id:m.battleId, phase:'accepted', side:null };
  mpSendTeam();
  MP.send({ t:'battleConfirm', battleId:m.battleId, team: team.map(serializeMon) });
});

MP.on('battleStart', function(m){
  var cur = mpCur;
  if(!cur || (cur.id && cur.id !== m.battleId)){
    MP.send({ t:'battleEnd', battleId:m.battleId });
    return;
  }
  var rawOpp = m.snapshotOpp || (m.opponent && m.opponent.team) || [];
  var oppTeam = rawOpp.map(deserializeMon);
  var able = team.some(function(x){ return x.hp > 0; });
  if(oppTeam.indexOf(null) >= 0 || !oppTeam.length || !able || mpBusy()){
    mpCur = null;
    MP.send({ t:'battleEnd', battleId:m.battleId });
    return;
  }
  if(menuOpen) closeMenu();
  if(dialogOpen){ dlgLines = []; dlgOnEnd = null; closeDialog(); }
  cur.id = m.battleId;
  cur.side = m.yourSide || m.side || 'a';
  cur.phase = 'fight';
  cur.oppName = (m.opponent && m.opponent.name) || 'Opponent';
  cur.oppTeam = oppTeam;
  cur.snap = team.map(serializeMon);
  cur.snapActive = activeIdx;

  var trainer = { id:'mp', name:cur.oppName, mp:true, team:oppTeam, onBeat:function(){} };
  mpOrigBegin(oppTeam[0], trainer, {
    mp: cur,
    masterAName: MP.name || 'Wizard',
    skipIntroSeq: true
  });
  if(!battle){
    mpFinish(cur, 'Could not start battle');
    return;
  }
  log('Battle vs ' + cur.oppName + '! Round ' + (m.round || 1) + '!');
  battle.round = m.round || 1;
  setTimeout(function(){
    if(battle && battle.mp === cur) mpStartPickingRound(cur, battle.round);
  }, 900);
});

MP.on('battleEvents', function(m){
  var cur = mpCur;
  if(!cur || cur.id !== m.battleId || !battle || battle.mp !== cur) return;
  mpReplay(cur, m.events, m.over);
});

MP.on('battleRound', function(m){
  var cur = mpCur;
  if(!cur || cur.id !== m.battleId || !battle || battle.mp !== cur) return;
  battle.round = m.round || (battle.round + 1);
  if(!cur.replaying) mpStartPickingRound(cur, battle.round);
});

MP.on('battleDeclined', function(m){
  if(mpCur && (!mpCur.id || mpCur.id === m.battleId)){
    mpAbort('Challenge declined');
  }
});

MP.on('battleError', function(m){
  var cur = mpCur;
  if(!cur || !battle || battle.mp !== cur) return;
  log('Action rejected: ' + (m.reason || 'invalid'));
  cur.pickingRound = 0;
  mpStartPickingRound(cur, battle.round);
});

MP.on('battleEnd', function(m){
  var cur = mpCur;
  if(!cur) return;
  if(cur.id && m.battleId !== cur.id) return;
  if(m.reason === 'over') return;
  var msg = m.reason === 'disconnect' ? 'Opponent disconnected'
    : m.reason === 'declined' ? 'Challenge declined'
    : m.reason === 'expired' ? 'No answer to your challenge'
    : 'Battle cancelled';
  mpAbort(msg);
});

MP.on('close', function(){
  mpAbort('Disconnected from server');
});

$('bagBtn').onclick = function(){
  if(battle && battle.mp){ log('No items in PvP battles!'); return; }
  mpOrigBag();
};

// ---- Round picking (all living monsters in roster order, then Master) ----
function mpStartPickingRound(cur, roundNum){
  if(!battle || battle.mp !== cur) return;
  var r = roundNum || battle.round || 1;
  if(cur.pickingRound === r) return;
  cur.pickingRound = r;
  cur.picks = [];
  cur.masterPick = null;
  battle.order = buildTurnOrder(battle.teamA, battle.masterA, [], null);
  battle.cursor = 0;
  mpAdvancePick(cur);
}

function mpAdvancePick(cur){
  if(!battle || battle.mp !== cur) return;
  while(battle.cursor < battle.order.length && unitHp(battle.order[battle.cursor]) <= 0){
    battle.cursor++;
  }
  if(battle.cursor >= battle.order.length){
    battle.activeActor = null;
    updateTurnRing();
    refreshBattleUI();
    lock = true; updateButtons(); hideAllBattleMenus();
    log('Waiting for ' + cur.oppName + '...');
    MP.send({
      t:'round',
      battleId: cur.id,
      acts: cur.picks,
      masterAct: cur.masterPick
    });
    return;
  }
  battle.activeActor = battle.order[battle.cursor++];
  updateTurnRing();
  if(battle.activeActor.kind === 'master'){
    battle.masterA.ward = false;
  }
  promptCurrentActor();
}

function mpQueueMonsterMove(monIdx, moveIdx, target){
  var cur = battle && battle.mp;
  if(!cur) return;
  cur.picks.push({
    monIdx: monIdx,
    moveIdx: moveIdx,
    target: target.kind === 'master' ? 'master' : { monIdx: target.idx }
  });
  mpAdvancePick(cur);
}

function mpPickMasterSkill(skillIdx, target){
  var cur = battle && battle.mp;
  if(!cur || !battle.masterA) return;
  var sk = battle.masterA.skills[skillIdx];
  if(!sk || sk.pp <= 0) return;
  sk.pp--;
  cur.masterPick = {
    skill: sk.id,
    pp: sk.pp,
    target: target ? (target.kind === 'master' ? 'master' : { monIdx: target.idx }) : null
  };
  mpAdvancePick(cur);
}

// ---- Replay server round events ----
function mpReplay(cur, evs, overSide){
  var i = 0;
  var lastMove = null;
  cur.replaying = true;
  lock = true; updateButtons(); hideAllBattleMenus();

  var isMine = function(side){ return side === cur.side; };
  var localSide = function(side){ return isMine(side) ? 'a' : 'b'; };
  var unitOf = function(side, targetType, monIdx){
    var ls = localSide(side);
    if(targetType === 'master' || monIdx === -1){
      return ls === 'a' ? battle.masterA : battle.masterB;
    }
    return ls === 'a' ? battle.teamA[monIdx] : battle.teamB[monIdx];
  };
  var meshOf = function(side, targetType, monIdx){
    var ls = localSide(side);
    var kind = (targetType === 'master' || monIdx === -1) ? 'master' : 'mon';
    return meshForUnit(ls, kind, monIdx);
  };

  var step = function(){
    if(!battle || battle.mp !== cur) return;
    if(cur.aborted){ cur.replaying = false; return mpFinish(cur, cur.aborted); }
    if(i >= evs.length){
      cur.replaying = false;
      battle.activeActor = null;
      updateTurnRing();
      refreshBattleUI(); renderTeam();
      if(overSide || isSideDefeated(battle.teamA, battle.masterA) || isSideDefeated(battle.teamB, battle.masterB)){
        var won = overSide ? (overSide === cur.side) : isSideDefeated(battle.teamB, battle.masterB);
        say(won ? 'You defeated ' + cur.oppName + '!' : 'You were defeated by ' + cur.oppName + '!', 1600, function(){
          mpFinish(cur, won ? 'Victory!' : 'Defeat...');
        });
        return;
      }
      battle.round++;
      mpStartPickingRound(cur, battle.round);
      return;
    }

    var e = evs[i++];
    if(e.k === 'say'){
      say(e.text, 850, step);
    } else if(e.k === 'move'){
      lastMove = e;
      var ls = localSide(e.from);
      battle.activeActor = { side:ls, kind:e.monIdx === -1 ? 'master' : 'mon', idx:e.monIdx };
      if(e.monIdx === -1){
        var actorMaster = ls === 'a' ? battle.masterA : battle.masterB;
        if(actorMaster) actorMaster.ward = false;
      }
      updateTurnRing();
      refreshBattleUI();
      if(e.monIdx === -1){
        masterCastAnim(meshOf(e.from, 'master', -1), step);
      } else {
        step();
      }
    } else if(e.k === 'damage'){
      var defUnit = unitOf(e.side, e.target, e.monIdx);
      var defMesh = meshOf(e.side, e.target, e.monIdx);
      var attMesh = lastMove ? meshOf(lastMove.from, lastMove.monIdx === -1 ? 'master' : 'mon', lastMove.monIdx) : null;
      var fx = (lastMove && lastMove.fx) || 'tackle';
      var applyDmg = function(){
        if(!battle || battle.mp !== cur) return;
        if(defUnit) defUnit.hp = Math.max(0, defUnit.hp - (e.amount || 0));
        refreshBattleUI(); renderTeam();
        var msgs = [];
        if(e.eff > 1) msgs.push("It's super effective!");
        else if(e.eff < 1) msgs.push("It's not very effective...");
        var runMsgs = function(k){
          if(k >= msgs.length) return step();
          say(msgs[k], 800, function(){ runMsgs(k+1); });
        };
        setTimeout(function(){ runMsgs(0); }, 180);
      };
      if(lastMove && lastMove.monIdx === -1 && attMesh && defMesh){
        playMoveFx(bScene, fx, attMesh, defMesh, function(){
          impactBurst(bScene, defMesh.position, 0x9fb4ff);
          hitEffect(defMesh);
          resetBattleCam();
          applyDmg();
        });
      } else if(attMesh && defMesh){
        attackAnim(attMesh, defMesh, fx, applyDmg);
      } else {
        applyDmg();
      }
    } else if(e.k === 'heal'){
      var hu = unitOf(e.side, e.target, e.monIdx);
      var hm = meshOf(e.side, e.target, e.monIdx);
      if(hu) hu.hp = Math.min(hu.maxHp, hu.hp + (e.amount || 0));
      if(hm){
        var at = hm.position.clone().add(new THREE.Vector3(0,1.2,0));
        sparkBurst(bScene, at, 0x8ce05a, 18, 2.2, .7);
        fxRing(bScene, hm.position, 0x8ce05a, 4.5, .7);
      }
      refreshBattleUI();
      step();
    } else if(e.k === 'ward'){
      var wm = isMine(e.side) ? battle.masterA : battle.masterB;
      if(wm) wm.ward = true;
      var wmesh = meshOf(e.side, 'master', -1);
      if(wmesh){
        var wat = wmesh.position.clone().add(new THREE.Vector3(0,1.2,0));
        sparkBurst(bScene, wat, 0x9fb4ff, 16, 2, .7);
        fxRing(bScene, wmesh.position, 0x9fb4ff, 4.5, .7);
      }
      refreshBattleUI();
      step();
    } else if(e.k === 'status'){
      var su = unitOf(e.side, 'mon', e.monIdx);
      if(su){
        if(e.amount) su.hp = Math.max(0, su.hp - e.amount);
        if(e.status) su.status = e.status;
      }
      refreshBattleUI(); renderTeam();
      step();
    } else if(e.k === 'faint'){
      var fm = meshOf(e.side, e.target, e.monIdx);
      var fu = unitOf(e.side, e.target, e.monIdx);
      if(fu) fu.hp = 0;
      refreshBattleUI(); renderTeam();
      faintAnim(fm, step);
    } else if(e.k === 'end' || e.t === 'end'){
      var wonEnd = (e.winner === cur.side);
      say(wonEnd ? 'You defeated ' + cur.oppName + '!' : 'You were defeated by ' + cur.oppName + '!', 1600, function(){
        cur.replaying = false;
        mpFinish(cur, wonEnd ? 'Victory!' : 'Defeat...');
      });
    } else {
      step();
    }
  };
  step();
}
