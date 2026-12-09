// ================= INPUT =================
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if(k === 'escape' && menuOpen){ closeMenu(); return; }
  if(k === 'v' && !e.repeat){ toggleMenu(); return; }
  if(k === 'c' && !e.repeat && gameOn && !dialogOpen && !menuOpen && !preBattleOpen && !transitioning){
    pickControl(chosenControl === 'touch' ? 'keyboard' : 'touch');
    return;
  }
  keys[k] = true;
  if(k === 'e' && !e.repeat && !menuOpen) onInteract();
});
addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
addEventListener('resize', ()=>{
  camera.aspect = innerWidth/innerHeight; camera.updateProjectionMatrix();
  if(bCam){ bCam.aspect = innerWidth/innerHeight; bCam.updateProjectionMatrix(); }
  renderer.setSize(innerWidth, innerHeight);
});

// ================= MAIN LOOP =================
let gameOn = false, frameN = 0;
function loop(){
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), .05);
  updateAnims(dt);
  syncTouchUI();
  const tSec = performance.now()/1000;

  if(bScene && bCam){
    const t = performance.now()/350;
    if(bMon){
      bMon.p.position.y = POS_P.y + Math.sin(t)*.07;
      bMon.e.position.y = POS_E.y + Math.sin(t+2)*.07;
      animFlame(bMon.p, tSec);
      animFlame(bMon.e, tSec);
    }
    bCam.position.lerp(camGoal, .08);
    if(shakeAmt > .002){
      bCam.position.x += (Math.random()-.5)*shakeAmt; bCam.position.y += (Math.random()-.5)*shakeAmt;
      shakeAmt *= .86;
    } else shakeAmt = 0;
    lookCur.lerp(lookGoal, .1);
    bCam.lookAt(lookCur);
    renderer.render(bScene, bCam);
    return;
  }

  // ---------- OVERWORLD ----------
  let mx=0, mz=0;
  if(gameOn && !dialogOpen && !menuOpen && !transitioning && !introActive && !preBattleOpen){
    if(keys['w']||keys['arrowup']) mz-=1;
    if(keys['s']||keys['arrowdown']) mz+=1;
    if(keys['a']||keys['arrowleft']) mx-=1;
    if(keys['d']||keys['arrowright']) mx+=1;
    mx += touchMove.x; mz += touchMove.z;
  }
  let moved = 0;
  if(mx||mz){
    const len = Math.hypot(mx,mz), step = player.speed*dt*Math.min(len,1);
    const ux = mx/len*step, uz = mz/len*step;
    const nx = player.pos.x + ux;
    if(free(nx, player.pos.z)){ player.pos.x = nx; moved += Math.abs(ux); }
    const nz = player.pos.z + uz;
    if(free(player.pos.x, nz)){ player.pos.z = nz; moved += Math.abs(uz); }
    player.face.set(mx/len, 0, mz/len);
    player.dir = Math.atan2(mx, mz);
  }
  const px = player.pos.x, pz = player.pos.z;
  const gy = W.heightAt(px, pz);
  const bob = moved > 0 ? Math.abs(Math.sin(performance.now()/90))*.15 : 0;
  player.mesh.position.set(px, gy + bob, pz);
  let d = -player.dir - player.mesh.rotation.y;
  while(d > Math.PI) d -= Math.PI*2;
  while(d < -Math.PI) d += Math.PI*2;
  player.mesh.rotation.y += d*.2;

  if(follower){
    const target = new THREE.Vector3(px, 0, pz).sub(player.face.clone().multiplyScalar(2));
    follower.position.lerp(target, .06);
    follower.position.y = W.heightAt(follower.position.x, follower.position.z) + (moved>0 ? Math.abs(Math.sin(performance.now()/110))*.3 : .08);
    follower.rotation.y = player.mesh.rotation.y;
    animFlame(follower, tSec);
  }

  if(introActive){
    introT += dt;
    const k = Math.min(introT/INTRO_DUR, 1), e = 1 - Math.pow(1-k, 3);   // ease-out cubic
    camera.position.lerpVectors(new THREE.Vector3(px-25, 85, pz+75), new THREE.Vector3(px, gy+13, pz+15), e);
    camera.lookAt(px, gy + 1 + (1-e)*6, pz);
  } else {
    camera.position.lerp(new THREE.Vector3(px, gy+13, pz+15), .08);
    camera.lookAt(px, gy+1, pz);
  }
  if(W.sun){
    W.sun.position.set(px+40, 60, pz+30);
    W.sun.target.position.set(px, 0, pz);
  }
  if(typeof tickClock==='function') tickClock(dt);
  if(typeof GS!=='undefined' && GS.dayNight && W.scene && W.scene.fog){
    const night = (typeof isNight==='function') && isNight();
    const fogCol = night ? 0x0f1a33 : 0x87ceeb;
    W.scene.background.setHex(fogCol);
    W.scene.fog.color.setHex(fogCol);
    if(renderer) renderer.toneMappingExposure = night ? 0.75 : 1.15;
  }

  if(gameOn && !dialogOpen && !menuOpen && !transitioning && !preBattleOpen){
    for(const door of W.doors){
      if(Math.hypot(px-door.x, pz-door.z) < door.r){ door.action(); break; }
    }
  }

  if((W.outdoor || W.encounterPool) && gameOn){
    const zn = W.outdoor ? zoneName(px, pz) : W.name;
    if(zn !== lastZone){ lastZone = zn; showZone(zn); }
    const g = W.outdoor ? grassAt(px, pz) : null;
    const town = TOWNS_NAMES.includes(zn);
    if(moved > 0 && !town && !dialogOpen && !menuOpen && !transitioning && !inBattle && !preBattleOpen){
      encMeter -= moved;
      if(encMeter <= 0){
        const cave = W.encounterPool;
        encMeter = (g || cave) ? 22 + Math.random()*30 : 45 + Math.random()*45;
        wildEncounter(cave || g || routeEncounter(zn));
      }
    }
  }

  for(const pk of (W.pickups || [])){
    if(pk.taken) continue;
    pk.mesh.rotation.y += dt*2.5;
    if(gameOn && !dialogOpen && !menuOpen && !transitioning && !preBattleOpen && Math.hypot(px-pk.x, pz-pk.z) < 1.2){
      pk.taken = true;
      W.scene.remove(pk.mesh);
      bag[pk.it]++;
      refreshQuest();
      saveGame();
      if(pk.it==='superPotion' && typeof GS!=='undefined') GS.flags.herbFound = true;
      openDialog([`You found a ${ITEMS[pk.it].name}!`]);
    }
  }

  const near = (gameOn && !dialogOpen && !menuOpen && !inBattle && !transitioning && !preBattleOpen) ? nearestNPC() : null;
  if(near){ $('prompt').innerHTML = chosenControl === 'touch'
    ? `Double-tap to talk to ${near.name}`
    : `Press <b>E</b> to talk to ${near.name}`; $('prompt').style.display = 'block'; }
  else if(!dialogOpen && !menuOpen) $('prompt').style.display = 'none';

  renderer.render(W.scene, camera);
  frameN++;
  if(W.outdoor && chosenControl !== 'touch' && frameN % 4 === 0) drawMini();
}

// ================= START =================
// ---- intro: letterbox, flash, title card, camera swoop down onto the player ----
const INTRO_DUR = 5.5;
let introActive = false, introT = 0;
function makeSparkles(parent, n){
  for(let i=0;i<n;i++){
    const sp = document.createElement('i');
    sp.className = 'spark';
    sp.style.left = (Math.random()*100) + '%';
    sp.style.top = (Math.random()*100) + '%';
    sp.style.animationDelay = (Math.random()*2.5) + 's';
    sp.style.animationDuration = (1.6 + Math.random()*1.8) + 's';
    parent.appendChild(sp);
  }
}
function showIntroCard(){
  const c = $('introCard');
  c.innerHTML = '<div class="ic"><div class="ic-title"></div><div class="ic-sub">A journey begins...</div></div>';
  const t = c.querySelector('.ic-title');
  'POKÉLANDS'.split('').forEach((ch,i)=>{
    const s = document.createElement('span');
    s.textContent = ch;
    s.style.animationDelay = (0.15 + i*0.09) + 's';
    t.appendChild(s);
  });
  makeSparkles(c, 45);
  c.classList.add('show');
  setTimeout(()=> c.classList.remove('show'), INTRO_DUR*1000 - 900);
}
function playIntro(){
  introActive = true; introT = 0;
  $('flash').classList.remove('go'); void $('flash').offsetWidth; $('flash').classList.add('go');
  $('lbTop').classList.add('on'); $('lbBot').classList.add('on');
  $('title').classList.add('out');
  setTimeout(()=> { $('title').style.display = 'none'; }, 1000);
  showIntroCard();
  setTimeout(()=>{
    introActive = false;
    $('lbTop').classList.remove('on'); $('lbBot').classList.remove('on');
    openDialog(['Welcome to PokéLands!',
                'Professor Oak needs your help. Explore the land, talk to people with the ! mark, and walk into doors to enter buildings.',
                'Wild Pokémon hide in tall grass. Watch out when you walk through it! Nurse Mai outside the Poké Center heals for free.']);
  }, INTRO_DUR*1000 + 300);
}
function showTitleMain(){
  const has = hasSave();
  $('titleMain').style.display = 'block';
  $('newGamePane').style.display = 'none';
  $('continueBtn').style.display = has ? 'inline-block' : 'none';
  $('newGameBtn').className = has ? 'titleBtn secondary' : 'titleBtn';
}
function showNewGamePane(){
  $('titleMain').style.display = 'none';
  $('newGamePane').style.display = 'block';
}
$('newGameBtn').onclick = () => {
  if(hasSave() && !confirm('Start a new game? This will overwrite your saved progress.')) return;
  showNewGamePane();
};
$('backTitleBtn').onclick = () => { showTitleMain(); };
$('startBtn').onclick = () => {
  if(!chosenStarter) return;
  startNewGame();
};
window.startNewGame = startNewGame;
$('continueBtn').onclick = () => {
  continueGame();
};
showTitleMain();
renderStarters();
renderTeam();
refreshQuest();
makeSparkles($('title'), 40);
OUT.scene.add(player.mesh);
// periodic autosave (position/progress) while playing
setInterval(()=>{ if(gameOn && !inBattle && !preBattleOpen && !transitioning) saveGame(); }, 15000);
loop();
