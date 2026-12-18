/* ===========================================================
   coach3d.js — le coach 3D de MindSet Coaching
   Un mannequin blanc dans un studio bleu qui fait l'exercice
   en boucle, avec les muscles travaillés surlignés en rouge.
   Construit avec Three.js (licence MIT, js/vendor/).
   =========================================================== */
import * as THREE from "./vendor/three.module.min.js";

const DEG = Math.PI / 180;

/* ---------- Matières ---------- */
function matiereCorps() {
  return new THREE.MeshPhysicalMaterial({
    color: 0xe8edf4, roughness: 0.32, metalness: 0.0, clearcoat: 0.7, clearcoatRoughness: 0.25
  });
}
const MAT_METAL = new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.45, metalness: 0.7 });
const MAT_METAL_CLAIR = new THREE.MeshStandardMaterial({ color: 0x9aa3b2, roughness: 0.3, metalness: 0.9 });
const MAT_SIEGE = new THREE.MeshStandardMaterial({ color: 0x15181e, roughness: 0.7 });
const MAT_DISQUE = new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.5, metalness: 0.3 });

/* ===========================================================
   1. LE MANNEQUIN : un squelette d'articulations
   Chaque articulation est un "groupe" qu'on peut tourner.
   G = gauche (côté +X), D = droite (côté −X). Il regarde vers +Z.
   =========================================================== */
function creerMannequin() {
  const j = {};          // articulations
  const muscles = {};    // morceaux qui peuvent s'allumer
  const corps = matiereCorps();

  const ovale = (parent, rx, ry, rz, x = 0, y = 0, z = 0, muscle = null, rot = null) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), muscle ? matiereCorps() : corps);
    m.scale.set(rx, ry, rz);
    m.position.set(x, y, z);
    if (rot) m.rotation.set(rot[0] * DEG, rot[1] * DEG, rot[2] * DEG);
    m.castShadow = true;
    parent.add(m);
    if (muscle) (muscles[muscle] = muscles[muscle] || []).push(m);
    return m;
  };
  // Membre effilé : plus large en haut (r1) qu'en bas (r2)
  const membre = (parent, r1, r2, long) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, long, 24), corps);
    c.position.y = -long / 2; c.castShadow = true; parent.add(c);
    const h = new THREE.Mesh(new THREE.SphereGeometry(r1, 20, 14), corps); h.castShadow = true; parent.add(h);
    const b = new THREE.Mesh(new THREE.SphereGeometry(r2, 20, 14), corps); b.position.y = -long; b.castShadow = true; parent.add(b);
  };
  const groupe = (parent, nom, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    j[nom] = g;
    return g;
  };

  const racine = new THREE.Group();
  const bassin = groupe(racine, "bassin", 0, 0, 0);
  ovale(bassin, 0.15, 0.1, 0.105, 0, 0, 0);
  ovale(bassin, 0.075, 0.085, 0.065, 0.068, -0.03, -0.06, "fessiers");
  ovale(bassin, 0.075, 0.085, 0.065, -0.068, -0.03, -0.06, "fessiers");

  // Colonne et ventre
  const colonne = groupe(bassin, "colonne", 0, 0.08, 0);
  ovale(colonne, 0.13, 0.13, 0.092, 0, 0.07, 0);
  for (let r = 0; r < 3; r++) for (const s of [-1, 1])
    ovale(colonne, 0.03, 0.027, 0.014, s * 0.034, 0.03 + r * 0.055, 0.084, "abdos");
  ovale(colonne, 0.035, 0.09, 0.04, 0.11, 0.07, 0.035, "obliques", [0, 0, 6]);
  ovale(colonne, 0.035, 0.09, 0.04, -0.11, 0.07, 0.035, "obliques", [0, 0, -6]);
  ovale(colonne, 0.05, 0.1, 0.03, 0.045, 0.08, -0.075, "lombaires");
  ovale(colonne, 0.05, 0.1, 0.03, -0.045, 0.08, -0.075, "lombaires");

  // Thorax (en V : plus large en haut)
  const thorax = groupe(colonne, "thorax", 0, 0.19, 0);
  ovale(thorax, 0.165, 0.16, 0.11, 0, 0.1, 0);
  ovale(thorax, 0.2, 0.075, 0.1, 0, 0.2, -0.005);
  ovale(thorax, 0.085, 0.058, 0.028, 0.07, 0.15, 0.093, "pectoraux", [0, 14, -6]);
  ovale(thorax, 0.085, 0.058, 0.028, -0.07, 0.15, 0.093, "pectoraux", [0, -14, 6]);
  ovale(thorax, 0.055, 0.14, 0.06, 0.13, 0.08, -0.045, "dorsaux", [0, 0, -12]);
  ovale(thorax, 0.055, 0.14, 0.06, -0.13, 0.08, -0.045, "dorsaux", [0, 0, 12]);
  ovale(thorax, 0.11, 0.07, 0.04, 0, 0.23, -0.06, "trapezes");
  ovale(thorax, 0.09, 0.1, 0.035, 0, 0.11, -0.095, "dorsaux");

  // Cou et tête
  const cou = groupe(thorax, "cou", 0, 0.26, 0);
  membre(cou, 0.05, 0.045, 0.08);
  const tete = groupe(cou, "tete", 0, 0.07, 0);
  ovale(tete, 0.083, 0.108, 0.095, 0, 0.08, 0.01);

  // Bras (s = +1 gauche, −1 droite) — os de 0,30 m et 0,26 m
  for (const [c, s] of [["G", 1], ["D", -1]]) {
    const ep = groupe(thorax, "epaule" + c, s * 0.2, 0.2, 0);
    ovale(ep, 0.062, 0.072, 0.064, s * 0.008, -0.01, 0, "epaules");
    membre(ep, 0.048, 0.038, 0.3);
    ovale(ep, 0.034, 0.08, 0.03, 0, -0.15, 0.024, "biceps");
    ovale(ep, 0.036, 0.085, 0.03, 0, -0.13, -0.024, "triceps");
    const co = groupe(ep, "coude" + c, 0, -0.3, 0);
    membre(co, 0.04, 0.028, 0.26);
    ovale(co, 0.034, 0.07, 0.03, 0, -0.07, 0.004, "avantbras");
    const ma = groupe(co, "main" + c, 0, -0.26, 0);
    ovale(ma, 0.024, 0.05, 0.04, 0, -0.04, 0);
  }

  // Jambes — os de 0,43 m et 0,40 m
  for (const [c, s] of [["G", 1], ["D", -1]]) {
    const ha = groupe(bassin, "hanche" + c, s * 0.088, -0.06, 0);
    membre(ha, 0.082, 0.052, 0.43);
    ovale(ha, 0.056, 0.15, 0.04, 0, -0.19, 0.036, "quadriceps");
    ovale(ha, 0.05, 0.14, 0.04, 0, -0.2, -0.036, "ischios");
    const ge = groupe(ha, "genou" + c, 0, -0.43, 0);
    membre(ge, 0.054, 0.034, 0.4);
    ovale(ge, 0.044, 0.09, 0.04, 0, -0.11, -0.03, "mollets");
    const ch = groupe(ge, "cheville" + c, 0, -0.4, 0);
    ovale(ch, 0.04, 0.03, 0.1, 0, -0.04, 0.05);
  }

  racine.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
  return { racine, j, muscles };
}

/* ===========================================================
   1 bis. CINÉMATIQUE INVERSE
   On donne la position de la main (ou du pied) et la direction
   vers laquelle pointe le coude (ou le genou) ; le calcul trouve
   les angles de l'épaule et du coude tout seul.
   =========================================================== */
const _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
function orienterOs(os, direction, devant) {
  // os : groupe dont l'axe local −Y doit pointer vers "direction" (monde)
  const y = direction.clone().normalize().negate();
  const z = devant.clone().sub(y.clone().multiplyScalar(devant.dot(y))).normalize();
  const x = new THREE.Vector3().crossVectors(y, z).normalize();
  _m.makeBasis(x, y, z);
  const qMonde = new THREE.Quaternion().setFromRotationMatrix(_m);
  os.parent.getWorldQuaternion(_q);
  os.quaternion.copy(_q.invert().multiply(qMonde));
  os.updateMatrixWorld(true);
}
function ik(j1, j2, cible, l1, l2, pole, devantInverse) {
  const s = new THREE.Vector3(); j1.getWorldPosition(s);
  const vers = cible.clone().sub(s);
  const d = Math.min(vers.length(), (l1 + l2) * 0.999);
  const dir = vers.normalize();
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const p = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
  const coude = s.clone().add(dir.clone().multiplyScalar(a)).add(p.clone().multiplyScalar(h));
  const bout = s.clone().add(dir.clone().multiplyScalar(d));
  const devant = devantInverse ? p.clone().negate() : p.clone();
  orienterOs(j1, coude.clone().sub(s), devant);
  orienterOs(j2, bout.clone().sub(coude), devant);
}

/* ===========================================================
   2. LES POSES
   Une pose dit : où est le bassin (pos) et comment il est tourné (rot),
   où sont les mains et les pieds (côté gauche ; le droit est le miroir),
   et vers où pointent les coudes et les genoux.
   =========================================================== */
const PIEDS_DEBOUT = [0.1, 0.09, 0.03];

/* ===========================================================
   3. LE MATÉRIEL (bancs, barres, poulies…)
   =========================================================== */
function boite(l, h, p, mat, x, y, z, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}
function cylindre(r, h, mat, parent) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), mat);
  m.castShadow = true;
  parent.add(m);
  return m;
}
function barre(scene, longueur = 1.6) {
  const g = new THREE.Group();
  const b = cylindre(0.014, longueur, MAT_METAL_CLAIR, g); b.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    const d = cylindre(0.2, 0.04, MAT_DISQUE, g); d.rotation.z = Math.PI / 2; d.position.x = s * (longueur / 2 - 0.15);
    const d2 = cylindre(0.16, 0.03, MAT_DISQUE, g); d2.rotation.z = Math.PI / 2; d2.position.x = s * (longueur / 2 - 0.2);
  }
  scene.add(g);
  return g;
}
function haltere(parent) {
  const g = new THREE.Group();
  const p = cylindre(0.016, 0.14, MAT_METAL_CLAIR, g); p.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) { const t = cylindre(0.05, 0.05, MAT_DISQUE, g); t.rotation.z = Math.PI / 2; t.position.x = s * 0.09; }
  g.position.y = -0.04;
  parent.add(g);
  return g;
}
function cable(scene) {
  const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const l = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x9ccfff }));
  scene.add(l);
  return l;
}
function poulieTour(scene, x, z, h = 2.3) {
  boite(0.12, h, 0.12, MAT_METAL, x, h / 2, z, scene);
  boite(0.3, 0.06, 0.3, MAT_METAL, x, 0.03, z, scene);
  const p = cylindre(0.05, 0.04, MAT_METAL_CLAIR, scene);
  p.rotation.x = Math.PI / 2;
  return p;
}

/* ===========================================================
   4. LES EXERCICES
   principaux (rouge) / secondaires (rose) : muscles travaillés
   a / b : les 2 positions entre lesquelles il bouge
   vue : d'où regarde la caméra
   decor(scene, man) : crée le matériel, renvoie une fonction maj()
   =========================================================== */
const ANIMATIONS = {
  "Développé couché barre": {
    principaux: ["pectoraux"], secondaires: ["triceps", "epaules"], vue: [1, 0.55, 0.75],
    a: { pos: [0, 0.6, 0.15], rot: [-90, 0, 0], mains: [0.3, 0.75, -0.24], coudes: [1, -0.8, 0], pieds: [0.26, 0.09, 0.58], genoux: [0.2, 1, 0.3] },
    b: { pos: [0, 0.6, 0.15], rot: [-90, 0, 0], mains: [0.3, 1.1, -0.3], coudes: [1, -0.3, 0], pieds: [0.26, 0.09, 0.58], genoux: [0.2, 1, 0.3] },
    decor(scene, man) {
      boite(0.3, 0.06, 1.25, MAT_SIEGE, 0, 0.47, -0.28, scene);
      boite(0.06, 0.44, 0.06, MAT_METAL, 0, 0.22, 0.2, scene);
      boite(0.06, 0.44, 0.06, MAT_METAL, 0, 0.22, -0.75, scene);
      for (const s of [-1, 1]) boite(0.05, 1.15, 0.05, MAT_METAL, s * 0.55, 0.575, -0.62, scene);
      const b = barre(scene);
      return () => placerEntreMains(b, man);
    }
  },
  "Presse à cuisses": {
    principaux: ["quadriceps", "fessiers"], secondaires: ["ischios", "mollets"], vue: [1, 0.35, 0.25],
    a: { pos: [0, 0.55, 0], rot: [-50, 0, 0], pieds: [0.15, 0.92, 0.42], genoux: [0.3, 1, 0], mains: [0.27, 0.5, 0.05], coudes: [1, 0, -1] },
    b: { pos: [0, 0.55, 0], rot: [-50, 0, 0], pieds: [0.15, 1.06, 0.58], genoux: [0.3, 1, 0], mains: [0.27, 0.5, 0.05], coudes: [1, 0, -1] },
    decor(scene, man) {
      const u = new THREE.Vector3(0, Math.SQRT1_2, Math.SQRT1_2);
      const dossier = boite(0.5, 0.8, 0.06, MAT_SIEGE, 0, 0.55 + 0.64 * 0.35 - 0.77 * 0.13, -0.77 * 0.35 - 0.64 * 0.13, scene);
      dossier.rotation.x = -50 * DEG;
      boite(0.5, 0.07, 0.36, MAT_SIEGE, 0, 0.42, 0.02, scene);
      boite(0.1, 0.4, 0.1, MAT_METAL, 0, 0.2, -0.1, scene);
      for (const s of [-1, 1]) {
        const r = boite(0.05, 0.05, 1.0, MAT_METAL, s * 0.36, 0.98, 0.62, scene); r.rotation.x = -45 * DEG;
        boite(0.05, 0.62, 0.05, MAT_METAL, s * 0.36, 0.31, 0.27, scene);
        boite(0.05, 1.3, 0.05, MAT_METAL, s * 0.36, 0.65, 0.97, scene);
      }
      const plateau = boite(0.62, 0.5, 0.04, MAT_METAL, 0, 0, 0, scene);
      plateau.rotation.x = -45 * DEG;
      return () => plateau.position.copy(milieu(man, "chevilleG", "chevilleD").add(u.clone().multiplyScalar(0.07)));
    }
  },
  "Tirage vertical poulie haute": {
    principaux: ["dorsaux"], secondaires: ["biceps", "trapezes"], vue: [-0.8, 0.35, 1],
    a: { pos: [0, 0.6, 0], rot: [-10, 0, 0], mains: [0.38, 1.56, 0.0], coudes: [1, 0, -0.2], pieds: [0.15, 0.09, 0.45], genoux: [0, 1, 0.3] },
    b: { pos: [0, 0.6, 0], rot: [-16, 0, 0], mains: [0.33, 1.15, 0.1], coudes: [0.6, -1, -0.3], pieds: [0.15, 0.09, 0.45], genoux: [0, 1, 0.3] },
    decor(scene, man) {
      boite(0.42, 0.07, 0.42, MAT_SIEGE, 0, 0.47, -0.02, scene);
      boite(0.1, 0.45, 0.1, MAT_METAL, 0, 0.22, -0.02, scene);
      boite(0.42, 0.09, 0.1, MAT_SIEGE, 0, 0.74, 0.3, scene);
      boite(0.12, 2.6, 0.12, MAT_METAL, 0, 1.3, -0.5, scene);
      boite(0.12, 0.12, 0.6, MAT_METAL, 0, 2.55, -0.25, scene);
      const b = barre(scene, 1.1); b.children.slice(1).forEach(c => (c.visible = false));
      const c = cable(scene);
      return () => { placerEntreMains(b, man); majCable(c, new THREE.Vector3(0, 2.5, 0.03), b.position); };
    }
  },
  "Soulevé de terre roumain": {
    principaux: ["ischios", "fessiers"], secondaires: ["lombaires", "dorsaux"], vue: [1, 0.3, 0.45],
    a: { pos: [0, 0.97, 0], rot: [0, 0, 0], mains: [0.21, 0.72, 0.1], coudes: [0, 0, -1], pieds: PIEDS_DEBOUT, genoux: [0, 0, 1] },
    b: { pos: [0, 0.9, -0.16], rot: [72, 0, 0], tete: [-25, 0, 0], mains: [0.21, 0.42, 0.28], coudes: [0, 0.4, -1], pieds: PIEDS_DEBOUT, genoux: [0, 0, 1] },
    decor(scene, man) {
      const b = barre(scene);
      return () => placerEntreMains(b, man);
    }
  },
  "Élévations latérales haltères": {
    principaux: ["epaules"], secondaires: ["trapezes"], vue: [0.35, 0.25, 1],
    a: { pos: [0, 0.97, 0], mains: [0.27, 0.92, 0.07], coudes: [0.3, 0, -1], pieds: PIEDS_DEBOUT, genoux: [0, 0, 1], rotMain: [0, 90, 0] },
    b: { pos: [0, 0.97, 0], mains: [0.72, 1.4, 0.1], coudes: [0, 1, -0.6], pieds: PIEDS_DEBOUT, genoux: [0, 0, 1], rotMain: [0, 90, 0] },
    decor(scene, man) {
      haltere(man.j.mainG); haltere(man.j.mainD);
      return () => {};
    }
  },
  "Extension triceps poulie haute": {
    principaux: ["triceps"], secondaires: ["avantbras"], vue: [1, 0.25, -0.15],
    a: { pos: [0, 0.96, 0], rot: [12, 0, 0], mains: [0.12, 1.22, 0.38], coudes: [0.2, -0.3, -1], pieds: PIEDS_DEBOUT, genoux: [0, 0, 1] },
    b: { pos: [0, 0.96, 0], rot: [12, 0, 0], mains: [0.12, 0.86, 0.26], coudes: [0.2, 0, -1], pieds: PIEDS_DEBOUT, genoux: [0, 0, 1] },
    decor(scene, man) {
      boite(0.14, 2.4, 0.14, MAT_METAL, 0, 1.2, 0.75, scene);
      const b = barre(scene, 0.4); b.children.slice(1).forEach(c => (c.visible = false));
      const c = cable(scene);
      return () => { placerEntreMains(b, man); majCable(c, new THREE.Vector3(0, 2.25, 0.66), b.position); };
    }
  },
  "Planche": {
    principaux: ["abdos"], secondaires: ["obliques", "epaules", "fessiers"], vue: [1, 0.18, 0.3],
    a: { pos: [0, 0.37, -0.05], rot: [90, 0, 0], tete: [-30, 0, 0], mains: [0.11, 0.05, 0.7], coudes: [0, -1, 0], pieds: [0.1, 0.1, -0.86], genoux: [0, -1, 0] },
    b: { pos: [0, 0.385, -0.05], rot: [88, 0, 0], tete: [-30, 0, 0], mains: [0.11, 0.05, 0.7], coudes: [0, -1, 0], pieds: [0.1, 0.1, -0.86], genoux: [0, -1, 0] },
    decor() { return () => {}; }
  }
};
const _v = new THREE.Vector3(), _w = new THREE.Vector3();
function milieu(man, a, b) {
  man.j[a].getWorldPosition(_v);
  man.j[b].getWorldPosition(_w);
  return _v.clone().add(_w).multiplyScalar(0.5);
}
function placerEntreMains(objet, man) {
  const p = milieu(man, "mainG", "mainD");
  // un peu plus loin que le poignet, dans le creux de la main
  const dirMain = new THREE.Vector3(0, -0.05, 0).applyQuaternion(man.j.mainG.getWorldQuaternion(new THREE.Quaternion()));
  objet.position.copy(p).add(dirMain);
}
function majCable(ligne, de, vers) {
  const pos = ligne.geometry.attributes.position;
  pos.setXYZ(0, de.x, de.y, de.z);
  pos.setXYZ(1, vers.x, vers.y, vers.z);
  pos.needsUpdate = true;
}

/* ===========================================================
   5. LE STUDIO (fond bleu, lumières, tapis)
   =========================================================== */
function texteTapis() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const x = c.getContext("2d");
  x.fillStyle = "#0d0f13"; x.fillRect(0, 0, 512, 512);
  x.fillStyle = "rgba(255,255,255,0.85)";
  x.font = "bold 46px system-ui, sans-serif";
  x.save(); x.translate(60, 470); x.rotate(-Math.PI / 2); x.fillText("MINDSET", 0, 0); x.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Coach3D {
  constructor(conteneur) {
    this.conteneur = conteneur;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    conteneur.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.05, 50);
    this.horloge = new THREE.Clock();
    this.enMarche = false;
    this.redim = () => this.ajusterTaille();
    window.addEventListener("resize", this.redim);
  }

  construireScene(nom) {
    const ex = ANIMATIONS[nom];
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x0a1a4a, 1.1));
    const cle = new THREE.DirectionalLight(0xffffff, 2.2);
    cle.position.set(2.5, 5, 3);
    cle.castShadow = true;
    cle.shadow.mapSize.set(1024, 1024);
    cle.shadow.camera.left = -2; cle.shadow.camera.right = 2; cle.shadow.camera.top = 2.5; cle.shadow.camera.bottom = -1;
    cle.shadow.radius = 6;
    scene.add(cle);
    const contre = new THREE.DirectionalLight(0x6fa8ff, 1.6);
    contre.position.set(-3, 3, -3);
    scene.add(contre);

    // Sol bleu + tapis noir
    const sol = new THREE.Mesh(new THREE.CircleGeometry(6, 48), new THREE.MeshStandardMaterial({ color: 0x0a1f6b, roughness: 0.9 }));
    sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; scene.add(sol);
    const tapis = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.02, 2.0), [MAT_SIEGE, MAT_SIEGE, new THREE.MeshStandardMaterial({ map: texteTapis(), roughness: 0.8 }), MAT_SIEGE, MAT_SIEGE, MAT_SIEGE]);
    tapis.position.y = 0.01; tapis.receiveShadow = true; scene.add(tapis);

    const man = creerMannequin();
    scene.add(man.racine);
    this.man = man;
    this.ex = ex;
    const materiel = new THREE.Group();
    scene.add(materiel);
    this.materiel = materiel;
    this.maj = ex.decor(materiel, man) || (() => {});

    // Muscles : rouge = principal, rose = secondaire
    this.allumes = [];
    for (const [nom, liste] of Object.entries(man.muscles)) {
      const role = ex.principaux.includes(nom) ? 1 : ex.secondaires.includes(nom) ? 2 : 0;
      liste.forEach(m => {
        if (role === 1) { m.material.color.set(0xe3283a); m.material.emissive = new THREE.Color(0x6a0010); this.allumes.push(m); }
        else if (role === 2) { m.material.color.set(0xf2a0a8); }
      });
    }

    this.scene = scene;
  }

  appliquerPose(t) {
    const { a, b } = this.ex;
    const j = this.man.j, racine = this.man.racine;
    const mix = (va, vb, def) => {
      va = va || def; vb = vb || def;
      return va.map((x, i) => x + (vb[i] - x) * t);
    };
    for (const g of Object.values(j)) g.rotation.set(0, 0, 0);
    const pos = mix(a.pos, b.pos, [0, 0.97, 0]);
    const rot = mix(a.rot, b.rot, [0, 0, 0]);
    racine.position.set(...pos);
    racine.rotation.set(rot[0] * DEG, rot[1] * DEG, rot[2] * DEG);
    for (const k of ["colonne", "thorax", "tete"]) {
      const r = mix(a[k], b[k], [0, 0, 0]);
      j[k].rotation.set(r[0] * DEG, r[1] * DEG, r[2] * DEG);
    }
    racine.updateMatrixWorld(true);
    const V = arr => new THREE.Vector3(...arr);
    const miroir = arr => [-arr[0], arr[1], arr[2]];
    if (a.mains) {
      const m = mix(a.mains, b.mains), p = mix(a.coudes, b.coudes, [0, 0, -1]);
      ik(j.epauleG, j.coudeG, V(m), 0.3, 0.26, V(p).normalize(), true);
      ik(j.epauleD, j.coudeD, V(miroir(m)), 0.3, 0.26, V(miroir(p)).normalize(), true);
      const rm = mix(a.rotMain, b.rotMain, [0, 0, 0]);
      j.mainG.rotation.set(rm[0] * DEG, rm[1] * DEG, rm[2] * DEG);
      j.mainD.rotation.set(rm[0] * DEG, -rm[1] * DEG, -rm[2] * DEG);
    }
    if (a.pieds) {
      const pi = mix(a.pieds, b.pieds), g = mix(a.genoux, b.genoux, [0, 0, 1]);
      ik(j.hancheG, j.genouG, V(pi), 0.43, 0.4, V(g).normalize(), false);
      ik(j.hancheD, j.genouD, V(miroir(pi)), 0.43, 0.4, V(miroir(g)).normalize(), false);
      // pieds à plat : on remet la cheville horizontale
      for (const c of ["chevilleG", "chevilleD"]) {
        j[c].parent.getWorldQuaternion(_q);
        j[c].quaternion.copy(_q.invert());
      }
    }
    racine.updateMatrixWorld(true);
  }

  // Cadre la caméra pour voir tout le mannequin et le matériel
  cadrer() {
    const boite3 = new THREE.Box3();
    for (const t of [0, 0.5, 1]) {
      this.appliquerPose(t); this.maj(); this.scene.updateMatrixWorld(true);
      boite3.expandByObject(this.man.racine);
      if (this.materiel) boite3.expandByObject(this.materiel);
    }
    const centre = boite3.getCenter(new THREE.Vector3());
    const taille = boite3.getSize(new THREE.Vector3());
    const rayon = Math.max(taille.x, taille.y, taille.z) * 0.62;
    const fovV = this.camera.fov * DEG;
    const fovH = 2 * Math.atan(Math.tan(fovV / 2) * this.camera.aspect);
    const dist = rayon / Math.sin(Math.min(fovV, fovH) / 2);
    this.cible = centre;
    this.vue = new THREE.Vector3(...this.ex.vue).normalize().multiplyScalar(dist);
  }

  jouer(nom) {
    if (!ANIMATIONS[nom]) return false;
    this.construireScene(nom);
    this.ajusterTaille();
    this.cadrer();
    if (!this.enMarche) { this.enMarche = true; this.boucle(); }
    return true;
  }

  dessinerA(temps) {          // pour les tests : dessine un instant précis
    const t = (1 - Math.cos(temps * Math.PI * 2 / 2.6)) / 2;
    this.appliquerPose(t);
    this.man.racine.updateMatrixWorld(true);
    this.maj();
    // la caméra tourne doucement autour du mannequin
    const v = this.vue.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.sin(temps * 0.25) * 0.3);
    this.camera.position.copy(this.cible).add(v);
    this.camera.lookAt(this.cible);
    const pulse = 0.55 + 0.45 * Math.sin(temps * 4);
    this.allumes.forEach(m => (m.material.emissiveIntensity = pulse));
    this.renderer.render(this.scene, this.camera);
  }

  boucle() {
    if (!this.enMarche) return;
    this.dessinerA(this.horloge.getElapsedTime());
    requestAnimationFrame(() => this.boucle());
  }

  ajusterTaille() {
    const w = this.conteneur.clientWidth || 300, h = this.conteneur.clientHeight || 300;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  arreter() {
    this.enMarche = false;
    window.removeEventListener("resize", this.redim);
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}

export function aUneAnimation(nom) { return !!ANIMATIONS[nom]; }
export function musclesDe(nom) {
  const e = ANIMATIONS[nom];
  return e ? { principaux: e.principaux, secondaires: e.secondaires } : null;
}

// Disponible pour les scripts "classiques" de l'app
window.Coach3D = Coach3D;
window.aUneAnimation3D = aUneAnimation;
window.musclesDe3D = musclesDe;
