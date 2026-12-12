var MP_URL = 'ws://localhost:8787';
var MP_POS_HZ = 15;
var MP_NAME_KEY = 'monsterlands-mp-name';
var MP = { ws:null, ready:false, want:false, tried:false, id:null, name:'Trainer', handlers:{}, remotes:{}, acc:0, since:0, last:null };

function mpWorldId(){
  return W.outdoor ? 'outdoor' : (curBuilding ? curBuilding.id : 'outdoor');
}
function mpSendTeam(){
  if(!MP.online() || !team.length) return;
  MP.send({ t:'team', team: team.map(serializeMon) });
}
MP.on = function(type, cb){
  (MP.handlers[type] = MP.handlers[type] || []).push(cb);
};
MP.send = function(obj){
  if(MP.ws && MP.ws.readyState === 1) MP.ws.send(JSON.stringify(obj));
};
MP.online = function(){
  return !!(MP.ws && MP.ws.readyState === 1 && MP.ready);
};
function mpEmit(type, msg){
  (MP.handlers[type] || []).forEach(function(cb){ cb(msg); });
}

function mpMakeTag(name){
  var c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  var g = c.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,.55)';
  g.fillRect(0, 8, 256, 48);
  g.fillStyle = '#fff';
  g.font = 'bold 28px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(name, 128, 33);
  var tex = new THREE.CanvasTexture(c);
  var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map:tex, transparent:true, depthTest:false }));
  sp.scale.set(3.2, .8, 1);
  sp.position.y = 3.1;
  sp.renderOrder = 10;
  return sp;
}
function mpAddRemote(p){
  if(MP.remotes[p.id] || p.id === MP.id) return;
  var mesh = makePlayer();
  var hue = ((p.id * 67) % 360) / 360;
  mesh.children[0].material.color.setHSL(hue, .65, .5);
  mesh.children[2].material.color.setHSL(hue, .65, .35);
  var tag = mpMakeTag(p.name || 'Player');
  mesh.add(tag);
  MP.remotes[p.id] = { id:p.id, name:p.name || 'Player', wid:p.worldId, tx:p.x || 0, tz:p.z || 0, mesh:mesh, tag:tag, snap:true };
}
function mpDisposeRemote(r){
  if(r.mesh.parent) r.mesh.parent.remove(r.mesh);
  r.mesh.traverse(function(o){
    if(o.geometry) o.geometry.dispose();
    if(o.material){
      if(o.material.map) o.material.map.dispose();
      o.material.dispose();
    }
  });
}
function mpRemoveRemote(id){
  var r = MP.remotes[id];
  if(!r) return;
  mpDisposeRemote(r);
  delete MP.remotes[id];
}
function mpClearRemotes(){
  for(var id in MP.remotes) mpDisposeRemote(MP.remotes[id]);
  MP.remotes = {};
}

function mpDispatch(m){
  if(m.t === 'roster'){
    MP.id = m.you;
    MP.ready = true;
    m.players.forEach(mpAddRemote);
  } else if(m.t === 'join'){
    mpAddRemote(m.player);
  } else if(m.t === 'leave'){
    mpRemoveRemote(m.id);
  } else if(m.t === 'pos'){
    var r = MP.remotes[m.id];
    if(r){
      if(r.wid !== m.worldId) r.snap = true;
      r.wid = m.worldId; r.tx = m.x; r.tz = m.z;
    }
  }
  mpEmit(m.t, m);
}

MP.connect = function(){
  if(MP.ws) return;
  var ws;
  try{ ws = new WebSocket(MP_URL); }catch(e){ MP.tried = true; return; }
  MP.ws = ws;
  var opened = false;
  ws.onopen = function(){
    opened = true;
    MP.send({ t:'hello', name:MP.name, worldId:mpWorldId() });
    mpSendTeam();
    MP.last = null;
  };
  ws.onmessage = function(ev){
    var m;
    try{ m = JSON.parse(ev.data); }catch(e){ return; }
    mpDispatch(m);
    if(m.t === 'roster'){ mpSendTeam(); showZone('Multiplayer: online'); }
  };
  var drop = function(){
    if(MP.ws !== ws) return;
    MP.ws = null; MP.ready = false; MP.tried = true; MP.id = null;
    mpClearRemotes();
    mpEmit('close', {});
    if(MP.want) showZone(opened ? 'Multiplayer: disconnected' : 'Multiplayer: server offline');
  };
  ws.onclose = drop;
  ws.onerror = drop;
};
MP.disconnect = function(){
  var ws = MP.ws;
  if(!ws) return;
  MP.ws = null; MP.ready = false; MP.id = null;
  mpClearRemotes();
  mpEmit('close', {});
  try{ ws.close(); }catch(e){}
};

function mpNearestRemote(){
  if(!MP.ready) return null;
  var wid = mpWorldId(), best = null, bd = 1e9;
  for(var id in MP.remotes){
    var r = MP.remotes[id];
    if(r.wid !== wid || !r.mesh.parent) continue;
    var d = Math.hypot(r.mesh.position.x - player.pos.x, r.mesh.position.z - player.pos.z);
    if(d < 3.5 && d < bd){ bd = d; best = r; }
  }
  if(!best) return null;
  return { mpRemote:true, id:best.id, rname:best.name, name:best.name + ' (PvP)', x:best.mesh.position.x, z:best.mesh.position.z, talkR:3.5 };
}

function mpTick(dt){
  if(MP.want && !MP.ws && !MP.tried && gameOn) MP.connect();
  if(!MP.ws || !MP.ready) return;
  var wid = mpWorldId();
  MP.acc += dt; MP.since += dt;
  var canSend = gameOn && !dialogOpen && !menuOpen && !transitioning && !introActive && !preBattleOpen && !inBattle;
  if(canSend && MP.acc >= 1/MP_POS_HZ){
    MP.acc = 0;
    var x = player.pos.x, z = player.pos.z, l = MP.last;
    if(!l || l.x !== x || l.z !== z || l.w !== wid || MP.since > 2){
      MP.send({ t:'pos', worldId:wid, x:x, z:z });
      MP.last = { x:x, z:z, w:wid };
      MP.since = 0;
    }
  }
  var k = 1 - Math.exp(-10*dt);
  for(var id in MP.remotes){
    var r = MP.remotes[id], m = r.mesh;
    if(r.wid !== wid){
      if(m.parent) m.parent.remove(m);
      continue;
    }
    if(m.parent !== W.scene){ W.scene.add(m); r.snap = true; }
    if(r.snap){ m.position.x = r.tx; m.position.z = r.tz; r.snap = false; }
    var dx = r.tx - m.position.x, dz = r.tz - m.position.z;
    m.position.x += dx*k; m.position.z += dz*k;
    var dist = Math.hypot(dx, dz);
    var bob = dist > .05 ? Math.abs(Math.sin(performance.now()/90))*.15 : 0;
    m.position.y = W.heightAt(m.position.x, m.position.z) + bob;
    if(dist > .05){
      var d = -Math.atan2(dx, dz) - m.rotation.y;
      while(d > Math.PI) d -= Math.PI*2;
      while(d < -Math.PI) d += Math.PI*2;
      m.rotation.y += d*.2;
    }
  }
}

(function(){
  var input = $('mpName'), btn = $('mpToggle');
  if(!input || !btn) return;
  try{ input.value = localStorage.getItem(MP_NAME_KEY) || ''; }catch(e){}
  var paint = function(){
    btn.textContent = MP.want ? 'MULTIPLAYER: ON' : 'MULTIPLAYER: OFF';
    btn.className = MP.want ? 'titleBtn' : 'titleBtn ghost';
  };
  btn.onclick = function(){
    MP.want = !MP.want;
    if(MP.want){
      MP.tried = false;
      MP.name = (input.value || '').trim().slice(0, 12) || 'Trainer';
      try{ localStorage.setItem(MP_NAME_KEY, MP.name); }catch(e){}
    } else {
      MP.disconnect();
    }
    paint();
  };
  paint();
})();
