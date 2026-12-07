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
function lam(c){ return _mats[c] || (_mats[c] = new THREE.MeshLambertMaterial({ color:c })); }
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
