// ================= DIALOG =================
let dialogOpen = false, dlgLines = [], dlgOnEnd = null, typing = false, dlgTimer = null, dlgFull = '';
function openDialog(lines, onEnd){
  dlgLines = lines.slice(); dlgOnEnd = onEnd || null; dialogOpen = true;
  $('dlg').style.display = 'block'; $('prompt').style.display = 'none';
  nextLine();
}
function nextLine(){ if(dlgLines.length) startTyping(dlgLines.shift()); else closeDialog(); }
function advanceDialog(){ if(typing) finishTyping(); else nextLine(); }
function finishTyping(){ clearInterval(dlgTimer); typing = false; $('dlgText').textContent = dlgFull; }
function startTyping(line){
  clearInterval(dlgTimer); typing = true; dlgFull = line;
  let i = 0; $('dlgText').textContent = '';
  dlgTimer = setInterval(()=>{
    i++;
    $('dlgText').textContent = line.slice(0,i);
    if(i%2===0) blip();
    if(i >= line.length) finishTyping();
  }, 18);
}
function closeDialog(){
  dialogOpen = false;
  $('dlg').style.display = 'none';
  const cb = dlgOnEnd; dlgOnEnd = null;
  if(cb) cb();
}
function nearestNPC(){
  let best = null, bd = 1e9;
  for(const n of W.npcs){
    const d = Math.hypot(n.x-player.pos.x, n.z-player.pos.z);
    if(d < n.talkR && d < bd){ bd = d; best = n; }
  }
  return best || (typeof mpNearestRemote === 'function' ? mpNearestRemote() : null);
}
function talkTo(n){
  if(n.shop){
    return openDialog(n.lines, ()=> { if(typeof openShopMenu==='function') openShopMenu(); });
  }
  if(n.heal){
    if(n.cooldown){
      const left = n.lastHeal ? n.cooldown - (performance.now() - n.lastHeal) : 0;
      if(left > 0){
        return openDialog([`Your monsters are still resting. Come back in ${Math.ceil(left/1000)} seconds!`]);
      }
      n.lastHeal = performance.now();
    }
    openDialog(n.lines, ()=>{
      team.forEach(m => { m.hp = m.maxHp; m.status=null; m.sleepTurns=0; });
      renderTeam();
      if(typeof scheduleSave==='function') scheduleSave(0);
      openDialog(['Your monsters are fully healed!','We hope to see you again!']);
    });
    return;
  }
  if(n.trainer){
    const T = TRAINERS[n.trainer];
    if(beaten.has(n.trainer)) openDialog(T.after);
    else openDialog(T.before, ()=> startTrainerBattle(n.trainer));
    return;
  }
  openDialog(typeof n.lines === 'function' ? n.lines() : n.lines);
}
function onInteract(){
  if(dialogOpen){ advanceDialog(); return; }
  if(!gameOn || inBattle || preBattleOpen || transitioning) return;
  const n = nearestNPC();
  if(n && n.mpRemote){ if(typeof mpChallenge === 'function') mpChallenge(n); return; }
  if(n) talkTo(n);
}
