// ================= CONTROL MODE / TOUCH CONTROLS =================
let chosenControl = 'keyboard';
const touchMove = { x:0, z:0 };
const STICK_R = 46, STICK_DEAD = 10;
const TAP_MAX_MS = 260, TAP_MAX_DIST = 20, DOUBLE_TAP_MS = 360, DOUBLE_TAP_DIST = 48;
let stickPointer = null, stickCx = 0, stickCy = 0, touchUIShown = false;
let tapT = 0, tapX = 0, tapY = 0, dragMoved = false, lastTapT = 0, lastTapX = 0, lastTapY = 0;

function defaultControl(){
  try{
    const saved = localStorage.getItem('monsterlands-control');
    if(saved === 'touch' || saved === 'keyboard') return saved;
  }catch(e){}
  return (matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0) ? 'touch' : 'keyboard';
}
chosenControl = defaultControl();

function renderControls(){
  $('ctrlKeyboard').classList.toggle('sel', chosenControl === 'keyboard');
  $('ctrlTouch').classList.toggle('sel', chosenControl === 'touch');
}
function resetStick(){
  stickPointer = null;
  touchMove.x = 0; touchMove.z = 0;
  $('stickKnob').style.transform = 'translate(-50%,-50%)';
  $('touchStick').classList.remove('on');
}
function hideTouchUI(){
  resetStick();
  lastTapT = 0;
  touchUIShown = false;
  $('touchMenuBtn').classList.remove('on');
}
function applyControlMode(){
  document.body.classList.toggle('touch-mode', chosenControl === 'touch');
  if(chosenControl !== 'touch') hideTouchUI();
}
window.pickControl = function(mode){
  chosenControl = mode === 'touch' ? 'touch' : 'keyboard';
  try{ localStorage.setItem('monsterlands-control', chosenControl); }catch(e){}
  renderControls();
  applyControlMode();
};

// ---- floating joystick: drag anywhere on the world ----
function canTouchWorld(){
  return chosenControl === 'touch' && gameOn && !inBattle && !menuOpen &&
    !preBattleOpen && !transitioning && !introActive && !dialogOpen;
}
function isWorldTarget(e){
  return !(e.target.closest && e.target.closest('button, #dlg, #prompt, #title, #zone, #menuPanel, #preBattle'));
}
addEventListener('pointerdown', e => {
  if(chosenControl !== 'touch' || !e.isPrimary) return;
  if(e.pointerType === 'mouse' && e.button !== 0) return;
  if(stickPointer !== null || !canTouchWorld() || !isWorldTarget(e)) return;
  e.preventDefault();
  stickPointer = e.pointerId;
  stickCx = e.clientX; stickCy = e.clientY;
  tapT = performance.now(); tapX = e.clientX; tapY = e.clientY;
  dragMoved = false;
  const st = $('touchStick');
  st.style.left = stickCx + 'px';
  st.style.top = stickCy + 'px';
  st.classList.add('on');
  $('stickKnob').style.transform = 'translate(-50%,-50%)';
  touchMove.x = 0; touchMove.z = 0;
});
addEventListener('pointermove', e => {
  if(stickPointer !== e.pointerId) return;
  e.preventDefault();
  if(Math.hypot(e.clientX - tapX, e.clientY - tapY) > TAP_MAX_DIST){
    dragMoved = true;
    lastTapT = 0;
  }
  let dx = e.clientX - stickCx, dy = e.clientY - stickCy;
  const len = Math.hypot(dx, dy) || 1;
  if(len > STICK_R){ dx = dx/len*STICK_R; dy = dy/len*STICK_R; }
  $('stickKnob').style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  if(Math.hypot(dx, dy) < STICK_DEAD){ touchMove.x = 0; touchMove.z = 0; }
  else { touchMove.x = dx/STICK_R; touchMove.z = dy/STICK_R; }
});
function endStick(e){
  if(stickPointer !== e.pointerId) return;
  const wasTap = !dragMoved && performance.now() - tapT < TAP_MAX_MS;
  resetStick();
  if(!wasTap || !canTouchWorld()) return;
  const now = performance.now();
  if(now - lastTapT < DOUBLE_TAP_MS && Math.hypot(tapX - lastTapX, tapY - lastTapY) < DOUBLE_TAP_DIST){
    lastTapT = 0;
    onInteract();
  } else {
    lastTapT = now; lastTapX = tapX; lastTapY = tapY;
  }
}
for(const ev of ['pointerup','pointercancel']){
  addEventListener(ev, endStick);
}
addEventListener('blur', resetStick);
document.addEventListener('visibilitychange', ()=>{ if(document.hidden) resetStick(); });

// ---- bag button + tap shortcuts ----
window.toggleControlMode = function(){
  pickControl(chosenControl === 'touch' ? 'keyboard' : 'touch');
  renderMenu();
};
$('touchMenuBtn').addEventListener('click', e => {
  e.preventDefault();
  if(chosenControl !== 'touch') return;
  if(menuOpen) closeMenu(); else toggleMenu();
});
$('dlg').addEventListener('click', ()=>{ if(dialogOpen) advanceDialog(); });
$('prompt').addEventListener('click', ()=>{ if(!dialogOpen && !menuOpen) onInteract(); });

// ---- show/hide while playing ----
function touchUIActive(){
  return chosenControl === 'touch' && gameOn && !inBattle && !menuOpen &&
    !preBattleOpen && !transitioning && !introActive && !dialogOpen;
}
function syncTouchUI(){
  const on = touchUIActive();
  if(on === touchUIShown) return;
  touchUIShown = on;
  $('touchMenuBtn').classList.toggle('on', on);
  if(!on) resetStick();
}

renderControls();
applyControlMode();
