// ================= QUEST =================
const beaten = new Set();
function refreshQuest(){
  const o = currentObjective();
  $('quest').innerHTML = '<b>STORY</b><br>' +
    STORY.map(([id,n]) => (beaten.has(id) ? '✔ ' : '○ ') + n).join('<br>') +
    '<br>Progress ' + beaten.size + '/' + STORY.length +
    (o ? '<br>Goal: ' + o : '<br>Story complete!') +
    '<br>Bag: Potion x' + bag.potion + ' | Super x' + bag.superPotion + ' | Ball x' + bag.ball;
  if(typeof scheduleSave==='function') scheduleSave(800);
}
function startTrainerBattle(key){
  const T = TRAINERS[key];
  const trainer = {
    id:key, name:T.name,
    team: T.team.map(([id,lv]) => mkMon(speciesById(id), lv)),
    onBeat(){
      beaten.add(key);
      bag.superPotion++; bag.ball += 2;     // trainer rewards
      ALL_NPCS.forEach(n => { if(n.trainer === key && n.marker) n.marker.visible = false; });
      refreshQuest();
    }
  };
  startBattle(trainer.team[0], trainer);
}
