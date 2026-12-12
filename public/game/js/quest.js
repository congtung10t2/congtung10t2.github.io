// ================= QUEST / PROGRESSION =================
const beaten = new Set();

const SIDE_QUESTS = [
  { id:'catch3', name:'Field Study', desc:'Catch 3 monster species.', check:()=>Object.keys(GS.dexCaught||{}).length>=3, reward:()=>{ addMoney(200); bag.ball+=3; } },
  { id:'herbs', name:'Herb Delivery', desc:'Find the hidden Super Potion in the forest (pickup).', check:()=>!!GS.flags.herbFound, reward:()=>{ addMoney(150); bag.superPotion+=1; } },
  { id:'cave', name:'Cave Explorer', desc:'Reach Dark Cave and beat Warden Rex.', check:()=>beaten.has('guardian'), reward:()=>{ addMoney(400); bag.superPotion+=2; } },
];
function ensureSideQuests(){
  GS.sideQuests = GS.sideQuests || {};
  SIDE_QUESTS.forEach(q=>{ if(!GS.sideQuests[q.id]) GS.sideQuests[q.id] = { accepted:true, done:false, claimed:false }; });
}
function updateSideQuests(){
  ensureSideQuests();
  SIDE_QUESTS.forEach(q=>{
    const s = GS.sideQuests[q.id];
    if(!s.done && q.check()){ s.done = true; }
  });
}
function claimSideQuest(id){
  ensureSideQuests();
  const q = SIDE_QUESTS.find(x=>x.id===id); const s = GS.sideQuests[id];
  if(!q||!s||!s.done||s.claimed) return false;
  s.claimed = true; q.reward(); unlockAch('side_'+id,'Quest Complete', q.name); refreshQuest(); scheduleSave(200); return true;
}
window.claimSideQuest = claimSideQuest;

function refreshQuest(){
  updateSideQuests();
  const o = currentObjective();
  const dex = (typeof dexCount==='function')?dexCount():{seen:0,caught:0,total:0};
  const qLines = SIDE_QUESTS.map(q=>{
    const s = (GS.sideQuests||{})[q.id] || {};
    const mark = s.claimed ? '✔' : (s.done ? '!' : '○');
    return `${mark} ${q.name}`;
  }).join('<br>');
  $('questBody').innerHTML = '<b>STORY</b><br>' +
    STORY.map(([id,n]) => (beaten.has(id) ? '✔ ' : '○ ') + n).join('<br>') +
    '<br>Progress ' + beaten.size + '/' + STORY.length +
    (o ? '<br>Goal: ' + o : '<br>Story complete!') +
    '<br><br><b>QUESTS</b><br>' + qLines +
    `<br><br><b>TRAINER</b><br>$${GS.money||0} | Dex ${dex.caught}/${dex.total}` +
    `<br>${(GS.dayNight? (isNight()?'Night':'Day') : 'Day')} ${gameClockStr?gameClockStr():''} | ${GS.difficulty||'normal'}` +
    '<br>Bag: P x' + bag.potion + ' | SP x' + bag.superPotion + ' | Gem x' + bag.ball;
  if(typeof scheduleSave==='function') scheduleSave(800);
}
function trainerReward(id){
  const money = 120 + beaten.size*60;
  addMoney(money);
  bag.superPotion++; bag.ball += 2;
  GS.badges[id] = true;
  unlockAch('beat_'+id, 'Victory!', `Beat ${id}.`);
  if(beaten.size >= STORY.length) unlockAch('champ','Champion','Finish the story.');
}
function startTrainerBattle(key){
  const T = TRAINERS[key];
  const trainer = {
    id:key, name:T.name,
    team: T.team.map(([id,lv]) => mkMon(speciesById(id), lv)),
    onBeat(){
      beaten.add(key);
      trainerReward(key);
      ALL_NPCS.forEach(n => { if(n.trainer === key && n.marker) n.marker.visible = false; });
      refreshQuest();
    }
  };
  startBattle(trainer.team[0], trainer);
}
(function(){
  const KEY = 'monsterlands-quest-collapsed';
  const panel = $('quest'), btn = $('questToggle');
  if(!panel || !btn) return;
  function apply(collapsed){
    panel.classList.toggle('collapsed', collapsed);
    btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    btn.setAttribute('aria-label', collapsed ? 'Expand story panel' : 'Collapse story panel');
    try{ localStorage.setItem(KEY, collapsed ? '1' : '0'); }catch(e){}
  }
  let saved = null;
  try{ saved = localStorage.getItem(KEY); }catch(e){}
  apply(saved === '1');
  btn.addEventListener('click', () => apply(!panel.classList.contains('collapsed')));
})();
