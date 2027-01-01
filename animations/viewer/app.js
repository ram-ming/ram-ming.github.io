import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const canvas = document.getElementById("view");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101218);
scene.fog = new THREE.Fog(0x101218, 6, 16);

const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 50);
camera.position.set(-2.15, 1.28, 2.35);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0.95, 0);
controls.enableDamping = true;

scene.add(new THREE.HemisphereLight(0xdde6ff, 0x2a241c, 1.1));
const key = new THREE.DirectionalLight(0xfff1d6, 1.6);
key.position.set(2.4, 4.2, 2.2);
scene.add(key);
const fill = new THREE.DirectionalLight(0x8fb4ff, 0.45);
fill.position.set(-2.5, 1.8, -1.4);
scene.add(fill);

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(4.5, 48),
  new THREE.MeshStandardMaterial({ color: 0x1a1f2a, roughness: 0.92 })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);
scene.add(new THREE.GridHelper(8, 16, 0x3a4356, 0x242b38));

const clock = new THREE.Clock();
const loader = new GLTFLoader();
const weapons = {};
let mixer = null;
let actions = {};
let current = null;
let catalog = [];
let root = null;
let bones = {};

function mat(color, metal = 0.1, rough = 0.45) {
  return new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough });
}

function makeSword(long = false) {
  const g = new THREE.Group();
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.042, long ? 1.15 : 0.78, 0.014), mat(0xc5c9d1, 0.85, 0.22));
  blade.position.y = long ? 0.62 : 0.44;
  const guard = new THREE.Mesh(new THREE.BoxGeometry(long ? 0.24 : 0.2, 0.028, 0.034), mat(0xc6a15a, 0.8, 0.3));
  // The two-handed grip has room for both fists.
  const gripLength = long ? 0.3 : 0.16;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, gripLength, 10), mat(0x4a2e1c, 0.05, 0.7));
  grip.position.y = -gripLength / 2;
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), mat(0xc6a15a, 0.8, 0.3));
  pommel.position.y = long ? -0.32 : -0.17;
  g.add(blade, guard, grip, pommel);
  return g;
}

function makeSpear() {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.7, 10), mat(0x6a4426, 0.05, 0.7));
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.18, 10), mat(0xc5c9d1, 0.85, 0.22));
  tip.position.y = 0.94;
  g.add(shaft, tip);
  return g;
}

function makeBow() {
  const g = new THREE.Group();
  const wood = mat(0x8a542c, 0.08, 0.52);
  const dark = mat(0x3a2416, 0.04, 0.72);
  const limb = (sign) => {
    const pts = [
      new THREE.Vector3(0.01, 0.08 * sign, 0),
      new THREE.Vector3(0.10, 0.22 * sign, 0),
      new THREE.Vector3(0.16, 0.38 * sign, 0),
      new THREE.Vector3(0.09, 0.52 * sign, 0),
      new THREE.Vector3(0.0, 0.62 * sign, 0),
    ];
    return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.018, 8, false), wood);
  };
  const riser = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.22, 0.028), dark);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.16, 12), mat(0x4a2e1c, 0.04, 0.7));
  const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 12), mat(0x8d6434, 0.04, 0.62));
  const rest = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.012, 0.018), mat(0xc6a15a, 0.55, 0.35));
  rest.position.set(0.02, 0.03, 0.02);
  const stringMat = new THREE.MeshStandardMaterial({ color: 0xfff4d2, metalness: 0.02, roughness: 0.28, emissive: 0x3a3420, emissiveIntensity: 0.18 });
  const stringTop = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 6), stringMat);
  const stringBot = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 6), stringMat);
  const nockTop = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), wood);
  const nockBot = nockTop.clone();
  nockTop.position.y = 0.62;
  nockBot.position.y = -0.62;
  const arrow = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.74, 8), mat(0xc4a574, 0.05, 0.6));
  shaft.rotation.z = Math.PI / 2;
  shaft.position.x = 0.30;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.07, 8), mat(0xc5c9d1, 0.8, 0.25));
  tip.rotation.z = -Math.PI / 2;
  tip.position.x = 0.70;
  const fletch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.028, 0.004), mat(0xd8d2c4, 0.05, 0.55));
  fletch.position.x = 0.04;
  arrow.add(shaft, tip, fletch);
  arrow.visible = false;
  g.add(limb(1), limb(-1), riser, grip, wrap, rest, stringTop, stringBot, nockTop, nockBot, arrow);
  g.userData.stringTop = stringTop;
  g.userData.stringBot = stringBot;
  g.userData.arrow = arrow;
  g.userData.nock = new THREE.Vector3();
  g.userData.tipTop = new THREE.Vector3(0, 0.62, 0);
  g.userData.tipBot = new THREE.Vector3(0, -0.62, 0);
  g.userData.restNock = new THREE.Vector3(-0.15, 0, 0);
  g.userData.arrowRest = new THREE.Vector3(0.02, 0.03, 0.02);
  return g;
}

function placeString(mesh, from, to) {
  const dir = to.clone().sub(from);
  const len = Math.max(dir.length(), 0.001);
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  mesh.scale.set(1, len, 1);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
}

const arrowAxis = new THREE.Vector3(1, 0, 0);
const arrowDir = new THREE.Vector3();

function updateBowString() {
  const bow = weapons.bow;
  if (!bow?.visible) return;
  const clip = document.getElementById("clipName").textContent;
  const nock = bow.userData.nock;
  nock.copy(bow.userData.restNock);
  let showArrow = clip === "BW_Idle" || clip === "BW_Walk_F" || clip === "BW_Run_F";
  if ((clip === "BW_Shoot" || clip === "BW_Reload") && current && bones.hand_r) {
    const duration = Math.max(current.getClip().duration, 0.001);
    const t = current.time / duration;
    // The string sits in the fingers, not at the wrist.
    const hand = palmCenter("r");
    const local = bow.worldToLocal(hand.clone());
    if (clip === "BW_Shoot") {
      // Raise/nock, draw to the cheek, hold, release.
      const draw = t < 0.30 ? 0 : t < 0.62 ? (t - 0.30) / 0.32 : t < 0.72 ? 1 : 0;
      if (t >= 0.28 && t < 0.74) showArrow = true;
      if (draw > 0.02) nock.lerp(local, draw);
    } else if (t > 0.52 && t < 0.90) {
      nock.lerp(local, Math.min(1, (t - 0.52) / 0.22) * 0.2);
      showArrow = true;
    }
  }
  placeString(bow.userData.stringTop, bow.userData.tipTop, nock);
  placeString(bow.userData.stringBot, bow.userData.tipBot, nock);
  bow.userData.arrow.visible = showArrow;
  bow.userData.arrow.position.copy(nock);
  // The arrow lies on the rest, pointing away from the nock.
  arrowDir.copy(bow.userData.arrowRest).sub(nock).normalize();
  bow.userData.arrow.quaternion.setFromUnitVectors(arrowAxis, arrowDir);
}

function makeShield() {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 24), mat(0x8b939e, 0.45, 0.42));
  disc.rotation.x = Math.PI / 2;
  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), mat(0xc6a15a, 0.8, 0.3));
  boss.position.z = 0.03;
  g.add(disc, boss);
  return g;
}

function makeStaff() {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.35, 10), mat(0x6a4426, 0.05, 0.7));
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), mat(0xd7b36a, 0.4, 0.25));
  orb.position.y = 0.74;
  g.add(shaft, orb);
  return g;
}

function makeTorch() {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.42, 10), mat(0x6a4426, 0.05, 0.7));
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), new THREE.MeshStandardMaterial({ color: 0xff8a2a, emissive: 0xff6a12, emissiveIntensity: 1.4 }));
  flame.position.y = 0.26;
  flame.scale.set(0.8, 1.3, 0.8);
  g.add(shaft, flame);
  return g;
}

function attach(boneName, object, pos, rot) {
  const bone = bones[boneName];
  if (!bone) return;
  if (pos && rot) {
    object.position.set(...pos);
    object.rotation.set(...rot);
    bone.add(object);
    return;
  }
  object.userData.boneName = boneName;
  scene.add(object);
}

const gripPoint = new THREE.Vector3();
const gripAxis = new THREE.Vector3();
const palmDir = new THREE.Vector3();
const sideDir = new THREE.Vector3();
const basis = new THREE.Matrix4();
const handQuat = new THREE.Quaternion();
const worldQuat = new THREE.Quaternion();
const worldPos = new THREE.Vector3();
const fingerCurl = {
  index_01_l: [0.445, 0.549, -0.445, 0.549],
  index_02_l: [0.623, 0, 0, 0.782],
  index_03_l: [0.623, 0, 0, 0.782],
  middle_01_l: [0.432, 0.539, -0.458, 0.56],
  middle_02_l: [0.623, 0.001, 0.001, 0.782],
  middle_03_l: [0.623, -0.001, -0.001, 0.782],
  ring_01_l: [0.435, 0.541, -0.455, 0.557],
  ring_02_l: [0.623, 0, 0, 0.782],
  ring_03_l: [0.623, -0.001, -0.001, 0.782],
  pinky_01_l: [0.504, 0.512, -0.435, 0.543],
  pinky_02_l: [0.623, -0.02, 0.015, 0.782],
  pinky_03_l: [0.623, 0, 0, 0.782],
  thumb_01_l: [0.291, 0.95, 0.115, 0.021],
  thumb_02_l: [0.219, 0.024, -0.005, 0.975],
  thumb_03_l: [0.687, 0, 0, 0.726],
};

function bonePos(name) {
  return bones[name].getWorldPosition(new THREE.Vector3());
}

function closeLeftFist() {
  Object.entries(fingerCurl).forEach(([name, quat]) => {
    const bone = bones[name];
    if (bone) bone.quaternion.set(...quat);
  });
}

function fitGrip(object, side, gripLocalY) {
  const suffix = side === "l" ? "_l" : "_r";
  const hand = bones[`hand${suffix}`];
  const index = bones[`index_01${suffix}`];
  const pinky = bones[`pinky_01${suffix}`];
  const middle = bones[`middle_01${suffix}`];
  const tip = bones[`middle_03${suffix}`];
  if (!hand || !index || !pinky || !middle || !tip) return;

  const indexPos = bonePos(`index_01${suffix}`);
  const pinkyPos = bonePos(`pinky_01${suffix}`);
  const middlePos = bonePos(`middle_01${suffix}`);
  const tipPos = bonePos(`middle_03${suffix}`);
  const indexTip = bonePos(`index_03${suffix}`);
  const pinkyTip = bonePos(`pinky_03${suffix}`);
  const handPos = bonePos(`hand${suffix}`);

  gripAxis.copy(indexPos).sub(pinkyPos).normalize();
  gripPoint
    .copy(indexPos)
    .add(pinkyPos)
    .add(middlePos)
    .add(tipPos)
    .add(indexTip)
    .add(pinkyTip)
    .multiplyScalar(1 / 6);
  palmDir.copy(middlePos).sub(handPos);
  sideDir.crossVectors(gripAxis, palmDir);
  if (sideDir.lengthSq() < 1e-6) sideDir.set(0, 1, 0);
  sideDir.normalize();
  if (sideDir.dot(tipPos.clone().sub(middlePos)) < 0) sideDir.negate();
  gripPoint.addScaledVector(sideDir, 0.008);

  palmDir.crossVectors(gripAxis, sideDir).normalize();
  sideDir.crossVectors(palmDir, gripAxis).normalize();
  basis.makeBasis(palmDir, gripAxis, sideDir);
  worldQuat.setFromRotationMatrix(basis);
  worldPos.copy(gripPoint).addScaledVector(gripAxis, -gripLocalY);
  object.position.copy(worldPos);
  object.quaternion.copy(worldQuat).normalize();
  object.updateWorldMatrix(true, false);
}

function palmCenter(side) {
  const suffix = side === "l" ? "_l" : "_r";
  const points = ["index_01", "pinky_01", "middle_01", "middle_03", "index_03", "pinky_03"].map((name) => bonePos(`${name}${suffix}`));
  const center = new THREE.Vector3();
  points.forEach((point) => center.add(point));
  return center.multiplyScalar(1 / points.length);
}

function alignLeftFistToBow() {
  closeLeftFist();
  const hand = bones.hand_l;
  if (!hand) return;
  hand.updateWorldMatrix(true, true);
  const axis = bonePos("index_01_l").sub(bonePos("pinky_01_l")).normalize();
  const up = new THREE.Vector3(0, 1, 0);
  if (axis.dot(up) < 0) axis.negate();
  const turn = new THREE.Quaternion().setFromUnitVectors(axis, up);
  const world = hand.getWorldQuaternion(new THREE.Quaternion());
  const parent = hand.parent.getWorldQuaternion(new THREE.Quaternion());
  hand.quaternion.copy(parent.invert().multiply(turn.multiply(world)));
  hand.updateWorldMatrix(true, true);
  closeLeftFist();
}

function fitBow() {
  const bow = weapons.bow;
  if (!bow) return;
  alignLeftFistToBow();
  const knuckles = bonePos("index_01_l").add(bonePos("middle_01_l")).add(bonePos("pinky_01_l")).multiplyScalar(1 / 3);
  const mids = bonePos("index_02_l").add(bonePos("middle_02_l")).add(bonePos("pinky_02_l")).multiplyScalar(1 / 3);
  const center = knuckles.clone().lerp(mids, 0.42);
  const hand = bones.hand_l;
  const intoPalm = bonePos("hand_l").sub(center);
  if (intoPalm.lengthSq() > 1e-6) center.addScaledVector(intoPalm.normalize(), 0.01);
  const outward = bonePos("hand_l").sub(bonePos("spine_02"));
  outward.y = 0;
  if (outward.lengthSq() < 1e-6) outward.set(1, 0, 0);
  outward.normalize();
  const up = new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3().crossVectors(up, outward).normalize();
  const forward = new THREE.Vector3().crossVectors(side, up).normalize();
  basis.makeBasis(forward, up, side);
  center.addScaledVector(outward, 0.028);
  bow.position.copy(center);
  bow.quaternion.setFromRotationMatrix(basis).normalize();
  bow.updateWorldMatrix(true, false);
  hand.updateWorldMatrix(true, false);
  updateBowString();
}

function fitSpear() {
  const spear = weapons.spear;
  if (!spear) return;
  fitGrip(spear, "r", 0);
  const right = palmCenter("r");
  const left = palmCenter("l");
  const along = left.clone().sub(right);
  if (along.length() < 0.18 || along.length() > 0.85) return;
  along.normalize();
  const current = new THREE.Vector3(0, 1, 0).applyQuaternion(spear.quaternion).normalize();
  const turn = new THREE.Quaternion().setFromUnitVectors(current, along);
  spear.quaternion.premultiply(turn).normalize();
  spear.position.copy(right);
  spear.updateWorldMatrix(true, false);
}

function fitVisibleWeapons() {
  if (weapons.sword?.visible) fitGrip(weapons.sword, "r", -0.08);
  if (weapons.greatsword?.visible) fitGrip(weapons.greatsword, "r", -0.06);
  if (weapons.bladeR?.visible) fitGrip(weapons.bladeR, "r", -0.08);
  if (weapons.bladeL?.visible) fitGrip(weapons.bladeL, "l", -0.08);
  if (weapons.spear?.visible) fitSpear();
  if (weapons.staff?.visible) fitGrip(weapons.staff, "r", 0.08);
  if (weapons.bow?.visible) fitBow();
  if (weapons.torch?.visible) fitGrip(weapons.torch, "l", -0.06);
  if (weapons.lantern?.visible) fitGrip(weapons.lantern, "r", -0.06);
}

function buildWeapons() {
  weapons.sword = makeSword(false);
  weapons.greatsword = makeSword(true);
  weapons.spear = makeSpear();
  weapons.bow = makeBow();
  weapons.bladeL = makeSword(false);
  weapons.bladeR = makeSword(false);
  weapons.shield = makeShield();
  weapons.staff = makeStaff();
  weapons.torch = makeTorch();
  // Hand bone +Y runs toward the fingers. Blade leaves the fist forward/down, grip stays in the palm.
  attach("hand_r", weapons.sword);
  attach("hand_r", weapons.greatsword);
  attach("hand_r", weapons.spear);
  attach("hand_l", weapons.bow);
  attach("hand_l", weapons.bladeL);
  attach("hand_r", weapons.bladeR);
  // Strapped to the back of the hand and forearm (hand local -X), so the fist stays behind the disc.
  attach("hand_l", weapons.shield, [-0.085, 0.03, 0.0], [Math.PI / 2, -Math.PI / 2, 0]);
  attach("hand_r", weapons.staff);
  attach("hand_l", weapons.torch);
  weapons.lantern = makeTorch();
  attach("hand_r", weapons.lantern);
  setWeapon("none");
}

function setWeapon(mode) {
  const clip = catalog.find((c) => c.name === document.getElementById("clipName").textContent);
  let kind = mode;
  if (mode === "auto") {
    kind = { "1h": "sword", "1h_up": "sword", "2h": "greatsword", great: "greatsword", bow: "bow", spear: "spear", dual: "dual", magic: "staff", torch: "torch", lantern: "lantern", shield: "shield" }[clip?.weapon] || "none";
  }
  Object.values(weapons).forEach((w) => { w.visible = false; });
  if (kind === "sword") weapons.sword.visible = true;
  if (kind === "greatsword") weapons.greatsword.visible = true;
  if (kind === "bow") weapons.bow.visible = true;
  if (kind === "spear") weapons.spear.visible = true;
  if (kind === "dual") { weapons.bladeL.visible = true; weapons.bladeR.visible = true; }
  if (kind === "shield") { weapons.sword.visible = true; weapons.shield.visible = true; }
  if (kind === "staff") weapons.staff.visible = true;
  if (kind === "torch") weapons.torch.visible = true;
  if (kind === "lantern") weapons.lantern.visible = true;
}

function playClip(name) {
  const next = actions[name];
  if (!next) return;
  if (current && current !== next) current.fadeOut(0.12);
  next.reset().fadeIn(0.12).play();
  const meta = catalog.find((c) => c.name === name);
  next.setLoop(document.getElementById("loop").checked || meta?.loop ? THREE.LoopRepeat : THREE.LoopOnce);
  next.clampWhenFinished = !(document.getElementById("loop").checked || meta?.loop);
  current = next;
  document.getElementById("clipName").textContent = name;
  document.getElementById("clipMeta").textContent = meta ? `${meta.category} · ${meta.frames} frames` : "";
  document.querySelectorAll(".clip").forEach((b) => b.classList.toggle("active", b.dataset.name === name));
  setWeapon(document.getElementById("weapon").value);
}

function renderCatalog(filter = "") {
  const cats = {};
  catalog.forEach((clip) => {
    if (filter && !clip.name.toLowerCase().includes(filter) && !clip.category.toLowerCase().includes(filter)) return;
    (cats[clip.category] ||= []).push(clip);
  });
  const rootEl = document.getElementById("cats");
  rootEl.innerHTML = "";
  Object.entries(cats).forEach(([cat, clips]) => {
    const wrap = document.createElement("section");
    wrap.className = "cat";
    wrap.innerHTML = `<h2>${cat}</h2>`;
    clips.forEach((clip) => {
      const btn = document.createElement("button");
      btn.className = "clip";
      btn.dataset.name = clip.name;
      btn.textContent = clip.name;
      btn.onclick = () => playClip(clip.name);
      wrap.appendChild(btn);
    });
    rootEl.appendChild(wrap);
  });
}

function resize() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / Math.max(h, 1);
  camera.updateProjectionMatrix();
}

async function boot() {
  catalog = await fetch("../export/catalog.json?v=1").then((r) => r.json());
  const gltf = await loader.loadAsync("../export/DarkHorizon.glb?v=1");
  root = gltf.scene;
  scene.add(root);
  root.traverse((obj) => {
    if (obj.isBone) bones[obj.name] = obj;
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.frustumCulled = false;
    }
  });
  mixer = new THREE.AnimationMixer(root);
  gltf.animations.forEach((clip) => {
    actions[clip.name] = mixer.clipAction(clip);
  });
  buildWeapons();
  const meta = document.getElementById("packMeta");
  if (meta) meta.textContent = `${catalog.length} clips · 30 fps · humanoid rig`;
  renderCatalog();
  const params = new URLSearchParams(location.search);
  const startClip = params.get("clip");
  playClip(startClip && actions[startClip] ? startClip : "Idle");
  const startT = params.get("t");
  if (startT != null && current) {
    // Seek the authored pose directly. A fade left at partial weight drops
    // pelvis translation, so a climb reads as if the body never rose.
    current.stop();
    current.reset();
    current.play();
    current.paused = true;
    current.time = Number(startT);
    mixer.update(0);
    fitVisibleWeapons();
    document.getElementById("play").textContent = "Play";
  }
}

document.getElementById("search").addEventListener("input", (e) => renderCatalog(e.target.value.trim().toLowerCase()));
document.getElementById("play").addEventListener("click", () => {
  if (!current) return;
  current.paused = !current.paused;
  document.getElementById("play").textContent = current.paused ? "Play" : "Pause";
});
document.getElementById("speed").addEventListener("input", (e) => {
  if (mixer) mixer.timeScale = Number(e.target.value);
});
document.getElementById("loop").addEventListener("change", () => {
  if (current) playClip(document.getElementById("clipName").textContent);
});
document.getElementById("weapon").addEventListener("change", (e) => setWeapon(e.target.value));

window.addEventListener("resize", resize);
resize();
boot().catch((err) => {
  document.getElementById("clipMeta").textContent = String(err);
});

function followClipHeight() {
  if (!bones.pelvis) return;
  const pelvisY = bonePos("pelvis").y;
  const targetY = Math.max(0.28, pelvisY);
  const snap = new URLSearchParams(location.search).has("t");
  const blend = snap ? 1 : 0.22;
  controls.target.y += (targetY - controls.target.y) * blend;
  const cameraY = Math.max(0.72, pelvisY + 0.42);
  camera.position.y += (cameraY - camera.position.y) * blend;
}

function tick() {
  const dt = clock.getDelta();
  mixer?.update(dt);
  fitVisibleWeapons();
  followClipHeight();
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
tick();
