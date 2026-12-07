// ================= CONTROL MODE / TOUCH CONTROLS =================
let chosenControl = 'keyboard';
const touchMove = { x:0, z:0 };
const STICK_R = 46, STICK_DEAD = 10;
let stickPointer = null, stickCx = 0, stickCy = 0, touchUIShown = false;

function defaultControl(){
  try{
    const saved = localStorage.getItem('pokelands-control');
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
}
function hideTouchUI(){
  resetStick();
  touchUIShown = false;
  $('touchStick').classList.remove('on');
  $('touchBtns').classList.remove('on');
}
function applyControlMode(){
  document.body.classList.toggle('touch-mode', chosenControl === 'touch');
  if(chosenControl !== 'touch') hideTouchUI();
}
window.pickControl = function(mode){
  chosenControl = mode === 'touch' ? 'touch' : 'keyboard';
  try{ localStorage.setItem('pokelands-control', chosenControl); }catch(e){}
  renderControls();
  applyControlMode();
};

// ---- virtual joystick ----
function stickActive(){
  return chosenControl === 'touch' && $('touchStick').classList.contains('on');
}
function moveKnob(e){
  let dx = e.clientX - stickCx, dy = e.clientY - stickCy;
  const len = Math.hypot(dx, dy) || 1;
  if(len > STICK_R){ dx = dx/len*STICK_R; dy = dy/len*STICK_R; }
  $('stickKnob').style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  if(Math.hypot(dx, dy) < STICK_DEAD){ touchMove.x = 0; touchMove.z = 0; }
  else { touchMove.x = dx/STICK_R; touchMove.z = dy/STICK_R; }
}
$('touchStick').addEventListener('pointerdown', e => {
  if(!stickActive()) return;
  e.preventDefault();
  stickPointer = e.pointerId;
  const r = $('touchStick').getBoundingClientRect();
  stickCx = r.left + r.width/2;
  stickCy = r.top + r.height/2;
  try{ $('touchStick').setPointerCapture(e.pointerId); }catch(err){}
  moveKnob(e);
});
$('touchStick').addEventListener('pointermove', e => {
  if(stickPointer !== e.pointerId) return;
  e.preventDefault();
  moveKnob(e);
});
for(const ev of ['pointerup','pointercancel','lostpointercapture']){
  $('touchStick').addEventListener(ev, e => {
    if(stickPointer === null || e.pointerId !== stickPointer) return;
    resetStick();
  });
}
addEventListener('blur', resetStick);
document.addEventListener('visibilitychange', ()=>{ if(document.hidden) resetStick(); });

// ---- action / menu buttons + tap shortcuts ----
$('touchActionBtn').addEventListener('click', e => {
  e.preventDefault();
  if(chosenControl === 'touch') onInteract();
});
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
  $('touchStick').classList.toggle('on', on);
  $('touchBtns').classList.toggle('on', on);
  if(!on) resetStick();
}

renderControls();
applyControlMode();
