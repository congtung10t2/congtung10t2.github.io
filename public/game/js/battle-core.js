var CHART = { fire:{grass:2,water:.5,shadow:2}, water:{fire:2,grass:.5,ground:2}, grass:{water:2,fire:.5,ground:2},
  electric:{water:2,grass:.5,shadow:2}, ground:{electric:2,fire:2,grass:.5},
  shadow:{normal:2,water:2,fire:.5,electric:.5} };
var DMG_SCALE = .45;
var MASTER_MAX_HP = 120;
var DEFAULT_MASTER_SKILLS = [
  { id:'bolt', name:'Arcane Bolt', kind:'damage', power:50, pp:4, fx:'arcane', desc:'50 power arcane strike' },
  { id:'mend', name:'Mend',        kind:'heal',   heal:60, pp:3, fx:'mend',   desc:'Heal Master 60 HP' },
  { id:'ward', name:'Ward',        kind:'ward',   pp:3,     fx:'ward',   desc:'Halve incoming damage for 1 turn' }
];
function eff(a,d){ return (CHART[a] && CHART[a][d]) || 1; }
function statusName(s){ return s==='poison'?'poisoned':s==='burn'?'burned':s==='paralyze'?'paralyzed':s==='sleep'?'asleep':''; }
function createMasterState(name, skillDefs){
  var defs = skillDefs || DEFAULT_MASTER_SKILLS;
  return {
    name: name || 'Master',
    type: 'typeless',
    level: 10,
    maxHp: MASTER_MAX_HP,
    hp: MASTER_MAX_HP,
    ward: false,
    status: null,
    skills: defs.map(function(s){
      return {
        id: s.id,
        name: s.name,
        kind: s.kind,
        power: s.power || 0,
        heal: s.heal || 0,
        pp: s.pp,
        ppMax: s.pp,
        fx: s.fx || s.id,
        desc: s.desc || ''
      };
    })
  };
}
function buildTurnOrder(teamA, masterA, teamB, masterB){
  var order = [];
  var i;
  if(teamA){
    for(i=0; i<teamA.length; i++){
      if(teamA[i] && teamA[i].hp > 0) order.push({ side:'a', kind:'mon', idx:i });
    }
  }
  if(masterA && masterA.hp > 0){
    order.push({ side:'a', kind:'master' });
  }
  if(teamB){
    for(i=0; i<teamB.length; i++){
      if(teamB[i] && teamB[i].hp > 0) order.push({ side:'b', kind:'mon', idx:i });
    }
  }
  if(masterB && masterB.hp > 0){
    order.push({ side:'b', kind:'master' });
  }
  return order;
}
function isSideDefeated(team, master){
  if(master && master.hp <= 0) return true;
  if(!team || !team.length) return true;
  for(var i=0; i<team.length; i++){
    if(team[i] && team[i].hp > 0) return false;
  }
  return true;
}
function canAct(mon, opts){
  var rng = (opts && opts.rng) || Math.random;
  if(mon.status==='sleep'){
    mon.sleepTurns = (mon.sleepTurns||1) - 1;
    if(mon.sleepTurns > 0){ return {ok:false, msg:`${mon.name} is fast asleep!`}; }
    mon.status=null; return {ok:true, wake:`${mon.name} woke up!`};
  }
  if(mon.status==='paralyze' && rng()<.25){ return {ok:false, msg:`${mon.name} is paralyzed! It can't move!`}; }
  return {ok:true};
}
function applyStatus(target, mv, who, opts){
  var rng = (opts && opts.rng) || Math.random;
  const st = mv && mv.status;
  if(!st || !target || target.hp<=0) return null;
  if(target.status) return null;
  if(rng() > (st.chance==null?1:st.chance)) return null;
  target.status = st.kind;
  if(st.kind==='sleep') target.sleepTurns = 2 + Math.floor(rng()*2);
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
function collectStatusTicks(teamA, teamB, labelFn){
  var out = [];
  function run(list, side){
    if(!list) return;
    for(var i=0; i<list.length; i++){
      var m = list[i];
      if(!m || m.hp <= 0) continue;
      var label = labelFn ? labelFn(m, side, i) : m.name;
      var msg = endTurnStatus(m, label);
      if(msg){
        if(m.hp < 0) m.hp = 0;
        out.push({ side:side, idx:i, mon:m, msg:msg, fainted:m.hp <= 0 });
      }
    }
  }
  run(teamA, 'a');
  run(teamB, 'b');
  return out;
}
function calcDamage(att, def, mv, opts){
  opts = opts || {};
  var dmgDealt = opts.dmgDealt == null ? 1 : opts.dmgDealt;
  var dmgTaken = opts.dmgTaken == null ? 1 : opts.dmgTaken;
  var playerAttacking = opts.playerAttacking || false;
  var rng = opts.rng || Math.random;
  var power = mv.p || 0;
  if(power <= 0) return { dmg:0, m:1, crit:false, miss:false };
  var acc = mv.acc == null ? 100 : mv.acc;
  if(rng()*100 > acc) return { dmg:0, m:1, crit:false, miss:true };
  var m = eff(mv.fx === 'tackle' ? 'normal' : att.type, def.type);
  var crit = rng() < 0.08;
  var dmg = Math.floor(power * (1+.08*att.level) * m * DMG_SCALE * (.85+rng()*.3));
  if(crit) dmg = Math.floor(dmg*1.5);
  if(playerAttacking) dmg = Math.floor(dmg * dmgDealt); else dmg = Math.floor(dmg * dmgTaken);
  return { dmg:Math.max(1,dmg), m:m, crit:crit, miss:false };
}