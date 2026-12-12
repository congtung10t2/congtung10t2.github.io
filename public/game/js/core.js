// ================= RENDERER / SHARED =================
const renderer = new THREE.WebGLRenderer({ antialias:true });
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.body.appendChild(renderer.domElement);
const camera = new THREE.PerspectiveCamera(60, innerWidth/innerHeight, .1, 500);
const clock = new THREE.Clock();
const keys = {};
const $ = id => document.getElementById(id);

const _mats = {};
// dark-monster palette: shade every world color toward a murky violet
function darkTint(c){
  const r=(c>>16)&255, g=(c>>8)&255, b=c&255, k=.5;
  const R=Math.min(255,Math.round(r*k+26)), G=Math.min(255,Math.round(g*k*.9+14)), B=Math.min(255,Math.round(b*k+40));
  return (R<<16)|(G<<8)|B;
}
function lam(c){ c = darkTint(c); return _mats[c] || (_mats[c] = new THREE.MeshLambertMaterial({ color:c })); }
const GEO = {
  trunk: new THREE.CylinderGeometry(.35,.5,2.2,7),
  cone: [2.2,1.65,1.1].map(r => new THREE.ConeGeometry(r,1.8,8)),
  tuft: new THREE.ConeGeometry(.16,.55,4),
  rock: new THREE.DodecahedronGeometry(.7,0),
  mtn: new THREE.ConeGeometry(18,38,7),
};
function bx(w,h,d,c,x,y,z,parent){
  const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), lam(c));
  m.position.set(x,y,z); m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}
