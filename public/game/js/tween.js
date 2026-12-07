// ================= TWEEN SYSTEM =================
let anims = [];
function tween(dur, onUpdate, onDone){ anims.push({ t:0, dur, onUpdate, onDone }); }
function updateAnims(dt){
  for(let i=anims.length-1; i>=0; i--){
    const a = anims[i]; a.t += dt;
    const k = Math.min(a.t/a.dur, 1);
    a.onUpdate(k);
    if(k >= 1){ anims.splice(i,1); if(a.onDone) a.onDone(); }
  }
}
