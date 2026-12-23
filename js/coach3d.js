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
/* ===========================================================
   4 bis. LA SUITE DES EXERCICES
   Mêmes principes. En plus :
   mainsD / coudesD / piedsD / genouxD : côté droit quand il ne fait
   pas la même chose que le gauche ; arc : mouvement en arc de cercle ;
   libre : le pied suit la jambe ; chevilles : pointe des pieds.
   =========================================================== */
const DEBOUT = { pos: [0, 0.97, 0], pieds: PIEDS_DEBOUT, genoux: [0, 0, 1] };
const ASSIS = { pos: [0, 0.6, 0], rot: [-5, 0, 0], pieds: [0.16, 0.09, 0.42], genoux: [0, 1, 0.4] };

const D = { // petits décors réutilisables
  halteres(s, man) { haltere(man.j.mainG); haltere(man.j.mainD); return () => {}; },
  siege(s, dossier = true) {
    boite(0.42, 0.07, 0.42, MAT_SIEGE, 0, 0.46, 0.02, s);
    boite(0.1, 0.43, 0.1, MAT_METAL, 0, 0.215, 0, s);
    if (dossier) boite(0.38, 0.72, 0.06, MAT_SIEGE, 0, 0.88, -0.2, s).rotation.x = -5 * DEG;
  },
  banc(s, z = -0.28, long = 1.25, h = 0.47, x = 0) {
    boite(0.3, 0.06, long, MAT_SIEGE, x, h, z, s);
    for (const k of [-1, 1]) boite(0.06, h - 0.03, 0.06, MAT_METAL, x, (h - 0.03) / 2, z + k * (long / 2 - 0.12), s);
  },
  barreNue(s, l) { const b = barre(s, l); b.children.slice(1).forEach(c => (c.visible = false)); return b; },
  poulie(s, man, haut, z, x = 0) {
    boite(0.12, 2.3, 0.12, MAT_METAL, x, 1.15, z, s);
    const poignee = D.barreNue(s, 0.4), c = cable(s);
    const de = new THREE.Vector3(x - Math.sign(x) * 0.08, haut, x ? z : z - 0.08);
    return () => { placerEntreMains(poignee, man); majCable(c, de, poignee.position); };
  },
  poignees(s, man) { // poignées de machine reliées à un bâti
    const L = ["mainG", "mainD"].map(m => { const g = cylindre(0.017, 0.16, MAT_METAL_CLAIR, s); return [g, m]; });
    return () => L.forEach(([g, m]) => { man.j[m].getWorldPosition(g.position); g.quaternion.identity(); g.rotation.z = Math.PI / 2; });
  },
  kettlebell(s) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.095, 24, 18), MAT_DISQUE); b.position.y = -0.13; b.castShadow = true; g.add(b);
    const a = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 10, 24), MAT_METAL_CLAIR); a.position.y = -0.03; g.add(a);
    s.add(g); return g;
  },
  kbDeux(s, man) { const k = D.kettlebell(s); return () => placerEntreMains(k, man); },
  kbBalance(s, man) { // la kettlebell suit la direction des bras
    const k = D.kettlebell(s);
    return () => { placerEntreMains(k, man); man.j.mainG.getWorldQuaternion(k.quaternion); };
  },
  kbGauche(s, man) { const k = D.kettlebell(s); return () => { man.j.mainG.getWorldPosition(k.position); k.position.y -= 0.04; }; },
  haltereVertical(s, man) { const h = haltere(s); h.rotation.z = Math.PI / 2; h.scale.setScalar(1.4); return () => { placerEntreMains(h, man); }; }
};

const SQUAT_BAS = { pos: [0, 0.48, -0.2], rot: [22, 0, 0], pieds: [0.17, 0.09, 0.03], genoux: [0.4, 0, 1] };
const GOBLET = {
  principaux: ["quadriceps", "fessiers"], secondaires: ["ischios", "abdos"], vue: [0.9, 0.25, 0.8],
  a: { ...DEBOUT, pieds: [0.17, 0.09, 0.03], genoux: [0.4, 0, 1], mains: [0.06, 1.28, 0.2], coudes: [0.5, -1, 0] },
  b: { ...SQUAT_BAS, mains: [0.06, 0.78, 0.2], coudes: [0.5, -1, 0] }
};
const FENTE = (mainsHaut, mainsBas, coudes) => ({
  principaux: ["quadriceps", "fessiers"], secondaires: ["ischios", "mollets"], vue: [1, 0.25, 0.45],
  a: { pos: [0, 0.84, 0], pieds: [0.1, 0.09, 0.45], genoux: [0, 0.2, 1], piedsD: [-0.1, 0.15, -0.45], genouxD: [0, -0.4, 1], mains: mainsHaut, coudes },
  b: { pos: [0, 0.56, 0], pieds: [0.1, 0.09, 0.45], genoux: [0, 0.2, 1], piedsD: [-0.1, 0.15, -0.45], genouxD: [0, -0.4, 1], mains: mainsBas, coudes }
});
const POMPE_HAUT = { pos: [0, 0.43, -0.03], rot: [68, 0, 0], tete: [-25, 0, 0], mains: [0.25, 0.05, 0.42], coudes: [1, 0.3, -0.8], pieds: [0.1, 0.1, -0.86], genoux: [0, -1, 0] };

Object.assign(ANIMATIONS, {
  /* ----- Pectoraux ----- */
  "Développé incliné haltères": { principaux: ["pectoraux"], secondaires: ["epaules", "triceps"], vue: [1, 0.4, 0.8],
    a: { pos: [0, 0.55, 0.12], rot: [-55, 0, 0], mains: [0.34, 0.95, -0.14], coudes: [1, -0.8, 0], pieds: [0.24, 0.09, 0.55], genoux: [0.2, 1, 0.3] },
    b: { pos: [0, 0.55, 0.12], rot: [-55, 0, 0], mains: [0.2, 1.33, -0.14], coudes: [1, -0.3, 0], pieds: [0.24, 0.09, 0.55], genoux: [0.2, 1, 0.3] },
    decor(s, man) {
      boite(0.32, 0.07, 0.36, MAT_SIEGE, 0, 0.42, 0.14, s); boite(0.08, 0.4, 0.5, MAT_METAL, 0, 0.2, -0.05, s);
      boite(0.32, 0.8, 0.06, MAT_SIEGE, 0, 0.67, -0.3, s).rotation.x = -55 * DEG;
      return D.halteres(s, man);
    } },
  "Chest press machine": { principaux: ["pectoraux"], secondaires: ["triceps", "epaules"], vue: [1, 0.3, 0.8],
    a: { ...ASSIS, mains: [0.3, 1.0, 0.16], coudes: [1, -0.3, -0.6] }, b: { ...ASSIS, mains: [0.2, 1.03, 0.48], coudes: [1, -0.3, -0.3] },
    decor(s, man) { D.siege(s); return D.poignees(s, man); } },
  "Pompes": { principaux: ["pectoraux"], secondaires: ["triceps", "epaules", "abdos"], vue: [1, 0.3, 0.55],
    a: POMPE_HAUT, b: { ...POMPE_HAUT, pos: [0, 0.2, 0.02], rot: [83, 0, 0] }, decor() { return () => {}; } },
  "Écarté à la poulie vis-à-vis": { principaux: ["pectoraux"], secondaires: ["epaules"], vue: [0.35, 0.25, 1], arc: true,
    a: { ...DEBOUT, pos: [0, 0.96, 0], rot: [12, 0, 0], mains: [0.7, 1.38, 0.2], coudes: [0, -0.3, -1] },
    b: { ...DEBOUT, pos: [0, 0.96, 0], rot: [12, 0, 0], mains: [0.05, 1.1, 0.5], coudes: [1, 0.2, 0] },
    decor(s, man) {
      const c = [1, -1].map(k => { boite(0.1, 2.1, 0.1, MAT_METAL, k * 1.05, 1.05, -0.1, s); return cable(s); });
      return () => ["mainG", "mainD"].forEach((m, i) => { man.j[m].getWorldPosition(_v); majCable(c[i], new THREE.Vector3(i ? -1 : 1, 1.95, -0.1), _v); });
    } },
  "Pec deck (butterfly)": { principaux: ["pectoraux"], secondaires: ["epaules"], vue: [0.6, 0.35, 1], arc: true,
    a: { ...ASSIS, mains: [0.66, 1.05, 0.18], coudes: [0, -0.5, -1] }, b: { ...ASSIS, mains: [0.06, 1.05, 0.46], coudes: [1, -0.3, 0] },
    decor(s, man) { D.siege(s); return D.poignees(s, man); } },

  /* ----- Dos ----- */
  "Rowing barre buste penché": { principaux: ["dorsaux"], secondaires: ["biceps", "trapezes", "lombaires"], vue: [1, 0.25, 0.5],
    a: { pos: [0, 0.89, -0.18], rot: [52, 0, 0], tete: [-20, 0, 0], mains: [0.25, 0.66, 0.2], coudes: [0.4, 0.2, -1], pieds: PIEDS_DEBOUT, genoux: [0, 0, 1] },
    b: { pos: [0, 0.89, -0.18], rot: [52, 0, 0], tete: [-20, 0, 0], mains: [0.25, 0.93, 0.05], coudes: [0.4, 0.6, -1], pieds: PIEDS_DEBOUT, genoux: [0, 0, 1] },
    decor(s, man) { const b = barre(s); return () => placerEntreMains(b, man); } },
  "Rowing haltère un bras": { principaux: ["dorsaux"], secondaires: ["biceps", "trapezes"], vue: [1, 0.45, 0.55],
    a: { pos: [0, 0.86, -0.2], rot: [80, 0, 0], tete: [-20, 0, 0], mains: [0.22, 0.42, 0.26], coudes: [0.2, 0.5, -1], mainsD: [-0.2, 0.55, 0.32], coudesD: [-0.3, 0, -1],
      pieds: [0.17, 0.09, -0.2], genoux: [0, 0, 1], piedsD: [-0.13, 0.56, -0.62], genouxD: [0, -1, 0.7] },
    b: { pos: [0, 0.86, -0.2], rot: [80, 0, 0], tete: [-20, 0, 0], mains: [0.24, 0.78, 0.02], coudes: [0.2, 1, -0.7], mainsD: [-0.2, 0.55, 0.32], coudesD: [-0.3, 0, -1],
      pieds: [0.17, 0.09, -0.2], genoux: [0, 0, 1], piedsD: [-0.13, 0.56, -0.62], genouxD: [0, -1, 0.7] },
    decor(s, man) { D.banc(s, -0.1, 1.2, 0.44, -0.17); haltere(man.j.mainG); return () => {}; } },
  "Tirage horizontal poulie": { principaux: ["dorsaux"], secondaires: ["biceps", "trapezes"], vue: [1, 0.35, 0.3],
    a: { pos: [0, 0.55, 0], rot: [10, 0, 0], mains: [0.07, 0.86, 0.56], coudes: [0.4, -0.4, -1], pieds: [0.12, 0.4, 0.72], genoux: [0, 1, 0] },
    b: { pos: [0, 0.55, 0], rot: [-6, 0, 0], mains: [0.07, 0.76, 0.2], coudes: [0.4, -0.2, -1], pieds: [0.12, 0.4, 0.72], genoux: [0, 1, 0] }, libre: true,
    decor(s, man) { boite(0.34, 0.07, 0.6, MAT_SIEGE, 0, 0.41, -0.02, s); boite(0.1, 0.38, 0.1, MAT_METAL, 0, 0.19, 0, s); boite(0.5, 0.34, 0.04, MAT_METAL, 0, 0.38, 0.86, s); return D.poulie(s, man, 0.8, 1.25); } },
  "Tractions assistées": { principaux: ["dorsaux"], secondaires: ["biceps", "trapezes"], vue: [0.7, 0.15, -1],
    a: { pos: [0, 1.12, -0.04], mains: [0.33, 2.06, 0], coudes: [1, -0.6, -0.1], pieds: [0.1, 0.66, -0.38], genoux: [0, -0.7, 1] },
    b: { pos: [0, 1.5, -0.1], mains: [0.33, 2.06, 0], coudes: [1, -1, -0.1], pieds: [0.1, 1.04, -0.44], genoux: [0, -0.7, 1] }, libre: true,
    decor(s, man) {
      const b = D.barreNue(s, 1.3); b.position.set(0, 2.11, 0);
      for (const k of [-1, 1]) boite(0.07, 2.2, 0.07, MAT_METAL, k * 0.62, 1.1, 0, s);
      const p = boite(0.42, 0.06, 0.55, MAT_SIEGE, 0, 0, 0, s);
      return () => { p.position.copy(milieu(man, "genouG", "genouD")); p.position.y -= 0.09; p.position.z -= 0.15; };
    } },
  "Pull-over poulie haute": { principaux: ["dorsaux"], secondaires: ["triceps", "abdos"], vue: [1, 0.25, 0.2], arc: true,
    a: { ...DEBOUT, pos: [0, 0.95, -0.12], rot: [22, 0, 0], mains: [0.18, 1.62, 0.5], coudes: [1, 0, -0.4] },
    b: { ...DEBOUT, pos: [0, 0.95, -0.12], rot: [22, 0, 0], mains: [0.18, 0.88, 0.2], coudes: [1, 0, -0.4] },
    decor(s, man) { return D.poulie(s, man, 2.2, 0.95); } },

  /* ----- Épaules ----- */
  "Développé militaire haltères assis": { principaux: ["epaules"], secondaires: ["triceps", "trapezes"], vue: [0.6, 0.25, 1],
    a: { ...ASSIS, mains: [0.38, 1.24, 0.03], coudes: [0.7, -1, 0.2] }, b: { ...ASSIS, mains: [0.2, 1.6, 0], coudes: [1, -0.4, 0.2] },
    decor(s, man) { D.siege(s); return D.halteres(s, man); } },
  "Shoulder press machine": { principaux: ["epaules"], secondaires: ["triceps", "trapezes"], vue: [0.8, 0.25, 1],
    a: { ...ASSIS, mains: [0.36, 1.2, 0.08], coudes: [0.7, -1, 0.2] }, b: { ...ASSIS, mains: [0.3, 1.58, 0.05], coudes: [1, -0.4, 0.2] },
    decor(s, man) {
      D.siege(s); boite(0.12, 1.7, 0.1, MAT_METAL, 0, 0.85, -0.42, s);
      const bras = [1, -1].map(() => boite(0.04, 0.04, 0.5, MAT_METAL, 0, 0, 0, s)), p = D.poignees(s, man);
      return () => { p(); ["mainG", "mainD"].forEach((m, i) => { man.j[m].getWorldPosition(bras[i].position); bras[i].position.z -= 0.25; bras[i].position.x += i ? -0.08 : 0.08; }); };
    } },
  "Oiseau (arrière d'épaule)": { principaux: ["epaules", "trapezes"], secondaires: ["dorsaux"], vue: [0.55, 0.35, 1], arc: true,
    a: { pos: [0, 0.9, -0.2], rot: [68, 0, 0], tete: [-20, 0, 0], mains: [0.12, 0.56, 0.26], coudes: [1, 0.3, 0], pieds: PIEDS_DEBOUT, genoux: [0, 0, 1] },
    b: { pos: [0, 0.9, -0.2], rot: [68, 0, 0], tete: [-20, 0, 0], mains: [0.7, 1.14, 0.26], coudes: [0, 1, 0], pieds: PIEDS_DEBOUT, genoux: [0, 0, 1] }, decor: D.halteres },
  "Face pull poulie": { principaux: ["epaules", "trapezes"], secondaires: ["biceps"], vue: [1, 0.3, 0.45],
    a: { ...DEBOUT, mains: [0.08, 1.5, 0.52], coudes: [1, -0.1, 0] }, b: { ...DEBOUT, mains: [0.24, 1.56, 0.17], coudes: [1, 0, -0.5] },
    decor(s, man) { return D.poulie(s, man, 1.58, 1.05); } },

  /* ----- Biceps ----- */
  "Curl barre EZ": { principaux: ["biceps"], secondaires: ["avantbras"], vue: [0.9, 0.2, 0.8],
    a: { ...DEBOUT, mains: [0.2, 0.91, 0.12], coudes: [0, 0, -1] }, b: { ...DEBOUT, mains: [0.18, 1.3, 0.27], coudes: [0, -1, -0.3] },
    decor(s, man) { const b = barre(s, 1.0); return () => placerEntreMains(b, man); } },
  "Curl haltères alterné": { principaux: ["biceps"], secondaires: ["avantbras"], vue: [0.7, 0.2, 1],
    a: { ...DEBOUT, mains: [0.25, 0.9, 0.06], coudes: [0, 0, -1], mainsD: [-0.22, 1.3, 0.27], coudesD: [0, -1, -0.3] },
    b: { ...DEBOUT, mains: [0.22, 1.3, 0.27], coudes: [0, -1, -0.3], mainsD: [-0.25, 0.9, 0.06], coudesD: [0, 0, -1] }, decor: D.halteres },
  "Curl marteau": { principaux: ["biceps", "avantbras"], secondaires: [], vue: [0.8, 0.2, 1],
    a: { ...DEBOUT, mains: [0.26, 0.9, 0.06], coudes: [0, 0, -1], rotMain: [0, 90, 0] }, b: { ...DEBOUT, mains: [0.24, 1.3, 0.27], coudes: [0, -1, -0.3], rotMain: [0, 90, 0] }, decor: D.halteres },
  "Curl pupitre machine": { principaux: ["biceps"], secondaires: ["avantbras"], vue: [1, 0.3, 0.5],
    a: { ...ASSIS, rot: [10, 0, 0], mains: [0.16, 0.8, 0.5], coudes: [0, -1, 0.3] }, b: { ...ASSIS, rot: [10, 0, 0], mains: [0.16, 1.14, 0.32], coudes: [0, -1, 0.3] },
    decor(s, man) { D.siege(s, false); boite(0.5, 0.05, 0.34, MAT_SIEGE, 0, 0.76, 0.34, s).rotation.x = 38 * DEG; boite(0.08, 0.72, 0.08, MAT_METAL, 0, 0.36, 0.4, s);
      const b = D.barreNue(s, 0.5); return () => placerEntreMains(b, man); } },

  /* ----- Triceps ----- */
  "Barre au front": { principaux: ["triceps"], secondaires: ["avantbras"], vue: [1, 0.4, 0.4],
    a: { pos: [0, 0.6, 0.15], rot: [-90, 0, 0], mains: [0.14, 0.84, -0.6], coudes: [0, 1, 0.1], pieds: [0.26, 0.09, 0.58], genoux: [0.2, 1, 0.3] },
    b: { pos: [0, 0.6, 0.15], rot: [-90, 0, 0], mains: [0.15, 1.14, -0.36], coudes: [0, 1, 0.1], pieds: [0.26, 0.09, 0.58], genoux: [0.2, 1, 0.3] },
    decor(s, man) { D.banc(s); const b = barre(s, 1.0); return () => placerEntreMains(b, man); } },
  "Extension nuque haltère": { principaux: ["triceps"], secondaires: ["epaules"], vue: [1, 0.2, 0.35],
    a: { ...ASSIS, mains: [0.05, 1.27, -0.27], coudes: [0.4, 1, 0.5] }, b: { ...ASSIS, mains: [0.05, 1.57, -0.06], coudes: [0.6, 1, 0.5] },
    decor(s, man) { D.siege(s, false); return D.haltereVertical(s, man); } },
  "Dips sur banc": { principaux: ["triceps"], secondaires: ["pectoraux", "epaules"], vue: [1, 0.3, 0.45],
    a: { pos: [0, 0.57, 0.06], mains: [0.22, 0.52, -0.1], coudes: [0.1, 0, -1], pieds: [0.1, 0.09, 0.72], genoux: [0, 1, 0] },
    b: { pos: [0, 0.3, 0.09], mains: [0.22, 0.52, -0.1], coudes: [0.1, 0.4, -1], pieds: [0.1, 0.09, 0.72], genoux: [0, 1, 0] },
    decor(s) { boite(1.0, 0.07, 0.3, MAT_SIEGE, 0, 0.43, -0.2, s); for (const k of [-1, 1]) boite(0.06, 0.4, 0.2, MAT_METAL, k * 0.38, 0.2, -0.2, s); return () => {}; } },

  /* ----- Cuisses ----- */
  "Squat barre": { principaux: ["quadriceps", "fessiers"], secondaires: ["ischios", "lombaires"], vue: [1, 0.25, 0.7],
    a: { ...DEBOUT, pieds: [0.17, 0.09, 0.03], genoux: [0.4, 0, 1], mains: [0.36, 1.42, -0.08], coudes: [0.3, -1, -0.3] },
    b: { pos: [0, 0.5, -0.25], rot: [36, 0, 0], tete: [-20, 0, 0], pieds: [0.17, 0.09, 0.03], genoux: [0.4, 0, 1], mains: [0.36, 0.92, -0.04], coudes: [0.3, -1, -0.3] },
    decor(s, man) { const b = barre(s); return () => placerEntreMains(b, man); } },
  "Goblet squat haltère": { ...GOBLET, decor: D.haltereVertical },
  "Fentes marchées haltères": { ...FENTE([0.27, 0.79, 0.04], [0.27, 0.51, 0.04], [0, 0, -1]),  decor(s, man) { man.j.mainG.rotation.y = 0; return D.halteres(s, man); } },
  "Leg extension": { principaux: ["quadriceps"], secondaires: [], vue: [1, 0.3, 0.45], libre: true,
    a: { pos: [0, 0.6, 0], rot: [-12, 0, 0], pieds: [0.1, 0.16, 0.42], genoux: [0, 1, 0.3], mains: [0.27, 0.6, 0], coudes: [0.5, 0, -1] },
    b: { pos: [0, 0.6, 0], rot: [-12, 0, 0], pieds: [0.1, 0.56, 0.82], genoux: [0, 1, 0], mains: [0.27, 0.6, 0], coudes: [0.5, 0, -1] },
    decor(s, man) { D.siege(s); const r = cylindre(0.05, 0.4, MAT_SIEGE, s); r.rotation.z = Math.PI / 2;
      return () => { r.position.copy(milieu(man, "chevilleG", "chevilleD")); man.j.genouG.getWorldQuaternion(_q); r.position.add(new THREE.Vector3(0, 0.06, 0.09).applyQuaternion(_q)); }; } },

  /* ----- Fessiers / ischios ----- */
  "Hip thrust": { principaux: ["fessiers"], secondaires: ["ischios", "quadriceps"], vue: [1, 0.3, 0.35],
    a: { pos: [0, 0.27, 0], rot: [-62, 0, 0], tete: [25, 0, 0], pieds: [0.15, 0.09, 0.52], genoux: [0.1, 1, 0.1], mains: [0.3, 0.4, 0.06], coudes: [1, 0.2, 0] },
    b: { pos: [0, 0.5, 0.04], rot: [-90, 0, 0], tete: [30, 0, 0], pieds: [0.15, 0.09, 0.52], genoux: [0.1, 1, 0.1], mains: [0.3, 0.63, 0.07], coudes: [1, 0.2, 0] },
    decor(s, man) { boite(1.0, 0.09, 0.3, MAT_SIEGE, 0, 0.33, -0.44, s); for (const k of [-1, 1]) boite(0.06, 0.3, 0.2, MAT_METAL, k * 0.38, 0.15, -0.44, s);
      const b = barre(s); return () => { b.position.copy(milieu(man, "mainG", "mainD")); }; } },
  "Leg curl allongé": { principaux: ["ischios"], secondaires: ["mollets"], vue: [1, 0.4, 0.35], libre: true,
    a: { pos: [0, 0.62, 0], rot: [90, 0, 0], tete: [-15, 0, 0], pieds: [0.1, 0.62, -0.88], genoux: [0, -1, 0], mains: [0.24, 0.42, 0.6], coudes: [1, 0, -0.6] },
    b: { pos: [0, 0.62, 0], rot: [90, 0, 0], tete: [-15, 0, 0], pieds: [0.1, 1.0, -0.4], genoux: [0, -1, -0.9], mains: [0.24, 0.42, 0.6], coudes: [1, 0, -0.6] },
    decor(s, man) { D.banc(s, 0.05, 1.15, 0.47); const r = cylindre(0.05, 0.4, MAT_SIEGE, s); r.rotation.z = Math.PI / 2;
      return () => { r.position.copy(milieu(man, "chevilleG", "chevilleD")); man.j.genouG.getWorldQuaternion(_q); r.position.add(new THREE.Vector3(0, 0.06, -0.09).applyQuaternion(_q)); }; } },
  "Abducteurs machine": { principaux: ["fessiers"], secondaires: [], vue: [0.4, 0.45, 1],
    a: { ...ASSIS, pieds: [0.1, 0.16, 0.42], genoux: [0, 1, 0.3], mains: [0.27, 0.6, 0], coudes: [0.5, 0, -1] },
    b: { ...ASSIS, pieds: [0.4, 0.16, 0.34], genoux: [0.8, 1, 0.3], mains: [0.27, 0.6, 0], coudes: [0.5, 0, -1] }, decor(s) { D.siege(s); return () => {}; } },

  /* ----- Mollets ----- */
  "Mollets debout machine": { principaux: ["mollets"], secondaires: [], vue: [1, 0.2, 0.5],
    a: { pos: [0, 1.05, 0], pieds: [0.1, 0.17, 0.03], genoux: [0, 0, 1], chevilles: [-12, 0, 0], mains: [0.3, 1.5, 0.16], coudes: [0.4, -1, 0.3] },
    b: { pos: [0, 1.14, 0], pieds: [0.1, 0.26, 0.03], genoux: [0, 0, 1], chevilles: [38, 0, 0], mains: [0.3, 1.59, 0.16], coudes: [0.4, -1, 0.3] },
    decor(s, man) { boite(0.5, 0.1, 0.2, MAT_METAL, 0, 0.05, 0.16, s); boite(0.12, 2, 0.12, MAT_METAL, 0, 1, 0.6, s);
      const p = [1, -1].map(k => boite(0.12, 0.07, 0.5, MAT_SIEGE, k * 0.2, 0, 0.12, s));
      return () => { milieu(man, "epauleG", "epauleD"); p.forEach(x => (x.position.y = _v.y + 0.11)); }; } },
  "Mollets assis machine": { principaux: ["mollets"], secondaires: [], vue: [1, 0.3, 0.5],
    a: { ...ASSIS, pieds: [0.1, 0.17, 0.42], chevilles: [-12, 0, 0], mains: [0.15, 0.75, 0.36], coudes: [1, 0, -0.5] },
    b: { ...ASSIS, pieds: [0.1, 0.25, 0.42], chevilles: [35, 0, 0], mains: [0.15, 0.8, 0.36], coudes: [1, 0, -0.5] },
    decor(s, man) { D.siege(s, false); boite(0.5, 0.1, 0.2, MAT_METAL, 0, 0.05, 0.55, s); const p = boite(0.4, 0.08, 0.14, MAT_SIEGE, 0, 0, 0, s);
      return () => { p.position.copy(milieu(man, "genouG", "genouD")); p.position.y += 0.09; p.position.z -= 0.06; }; } },

  /* ----- Abdos ----- */
  "Gainage latéral": { principaux: ["obliques"], secondaires: ["abdos", "epaules"], vue: [0.1, 0.25, 1], libre: true,
    a: { pos: [0, 0.29, 0], rot: [0, 0, -76], mains: [0.5, 0.05, 0.26], coudes: [0, -1, -0.3], mainsD: [0.08, 0.5, 0.06], coudesD: [0.3, 1, 0], pieds: [-0.85, 0.07, 0.04], genoux: [0, 0, 1], piedsD: [-0.85, 0.15, -0.02], genouxD: [0, 0, 1] },
    b: { pos: [0, 0.36, 0], rot: [0, 0, -70], mains: [0.5, 0.05, 0.26], coudes: [0, -1, -0.3], mainsD: [0.08, 0.57, 0.06], coudesD: [0.3, 1, 0], pieds: [-0.85, 0.07, 0.04], genoux: [0, 0, 1], piedsD: [-0.85, 0.15, -0.02], genouxD: [0, 0, 1] },
    decor(s) { return () => {}; } },
  "Crunch à la poulie": { principaux: ["abdos"], secondaires: ["obliques"], vue: [1, 0.25, 0.3],
    a: { pos: [0, 0.53, -0.1], rot: [8, 0, 0], mains: [0.1, 1.14, 0.22], coudes: [0.6, -0.6, 0.6], pieds: [0.1, 0.08, -0.5], genoux: [0, -0.8, 1] },
    b: { pos: [0, 0.53, -0.14], rot: [38, 0, 0], colonne: [22, 0, 0], thorax: [18, 0, 0], mains: [0.1, 0.72, 0.5], coudes: [0.6, -0.6, 0.6], pieds: [0.1, 0.08, -0.5], genoux: [0, -0.8, 1] }, libre: true,
    decor(s, man) { return D.poulie(s, man, 2.1, 0.9); } },
  "Relevé de jambes": { principaux: ["abdos"], secondaires: ["quadriceps"], vue: [1, 0.35, 0.35], arc: true, libre: true,
    a: { pos: [0, 0.14, 0], rot: [-90, 0, 0], pieds: [0.06, 0.2, 0.87], genoux: [0, 1, 0], mains: [0.24, 0.06, 0.06], coudes: [1, 0, 0] },
    b: { pos: [0, 0.14, 0], rot: [-90, 0, 0], pieds: [0.06, 0.95, 0.1], genoux: [0, 0, 1], mains: [0.24, 0.06, 0.06], coudes: [1, 0, 0] }, decor() { return () => {}; } },
  "Pallof press": { principaux: ["obliques", "abdos"], secondaires: ["epaules"], vue: [0.7, 0.35, 1],
    a: { ...DEBOUT, pieds: [0.16, 0.09, 0.03], mains: [0.04, 1.24, 0.22], coudes: [1, -0.5, 0] }, b: { ...DEBOUT, pieds: [0.16, 0.09, 0.03], mains: [0.04, 1.28, 0.52], coudes: [1, -0.5, 0] },
    decor(s, man) { return D.poulie(s, man, 1.25, 0.25, -1.15); } },

  /* ----- Maison : kettlebell ----- */
  "Swing kettlebell 2 mains": { principaux: ["fessiers", "ischios"], secondaires: ["lombaires", "epaules"], vue: [1, 0.2, 0.4], arc: true,
    a: { pos: [0, 0.86, -0.2], rot: [60, 0, 0], tete: [-25, 0, 0], mains: [0.04, 0.6, -0.02], coudes: [1, 0, 0], pieds: [0.2, 0.09, 0], genoux: [0.3, 0, 1] },
    b: { ...DEBOUT, pos: [0, 0.96, 0], pieds: [0.2, 0.09, 0], genoux: [0.3, 0, 1], mains: [0.04, 1.36, 0.53], coudes: [1, 0, 0] }, decor: D.kbBalance },
  "Goblet squat": { ...GOBLET, decor: D.kbDeux },
  "Rowing kettlebell un bras": { principaux: ["dorsaux"], secondaires: ["biceps", "trapezes"], vue: [1, 0.3, 0.6],
    a: { pos: [0, 0.8, -0.05], rot: [55, 0, 0], tete: [-20, 0, 0], mains: [0.22, 0.54, 0.34], coudes: [0.2, 0.3, -1], mainsD: [-0.1, 0.62, 0.33], coudesD: [-1, 0.3, 0], pieds: [0.12, 0.09, -0.4], genoux: [0, 0, 1], piedsD: [-0.12, 0.09, 0.3], genouxD: [0, 0, 1] },
    b: { pos: [0, 0.8, -0.05], rot: [55, 0, 0], tete: [-20, 0, 0], mains: [0.24, 0.84, 0.12], coudes: [0.2, 0.8, -1], mainsD: [-0.1, 0.62, 0.33], coudesD: [-1, 0.3, 0], pieds: [0.12, 0.09, -0.4], genoux: [0, 0, 1], piedsD: [-0.12, 0.09, 0.3], genouxD: [0, 0, 1] }, decor: D.kbGauche },
  "Soulevé de terre kettlebell": { principaux: ["fessiers", "ischios"], secondaires: ["quadriceps", "lombaires"], vue: [1, 0.25, 0.55],
    a: { ...DEBOUT, pieds: [0.17, 0.09, 0], genoux: [0.3, 0, 1], mains: [0.05, 0.92, 0.13], coudes: [1, 0, -0.3] },
    b: { pos: [0, 0.62, -0.28], rot: [50, 0, 0], tete: [-20, 0, 0], pieds: [0.17, 0.09, 0], genoux: [0.3, 0, 1], mains: [0.05, 0.4, 0.1], coudes: [1, 0, -0.3] }, decor: D.kbDeux },
  "Clean & press un bras": { principaux: ["epaules"], secondaires: ["triceps", "fessiers"], vue: [0.6, 0.2, 1],
    a: { ...DEBOUT, mains: [0.2, 1.36, 0.16], coudes: [0.4, -1, 0], mainsD: [-0.32, 0.92, 0.05], coudesD: [0, 0, -1] },
    b: { ...DEBOUT, mains: [0.21, 1.98, 0.02], coudes: [1, -0.3, 0], mainsD: [-0.32, 0.92, 0.05], coudesD: [0, 0, -1] }, decor: D.kbGauche },
  "Fentes arrière goblet": { ...FENTE([0.06, 1.14, 0.2], [0.06, 0.86, 0.2], [0.5, -1, 0]), decor: D.kbDeux },
  "Thruster kettlebell": { principaux: ["quadriceps", "epaules"], secondaires: ["fessiers", "triceps"], vue: [0.9, 0.2, 0.8],
    a: { ...SQUAT_BAS, mains: [0.06, 0.82, 0.2], coudes: [0.5, -1, 0] }, b: { ...DEBOUT, pieds: [0.17, 0.09, 0.03], genoux: [0.4, 0, 1], mains: [0.06, 1.95, 0.05], coudes: [1, -0.3, 0.3] }, decor: D.kbDeux },
  "High pull kettlebell": { principaux: ["epaules", "trapezes"], secondaires: ["fessiers", "biceps"], vue: [0.8, 0.2, 0.9],
    a: { pos: [0, 0.8, -0.18], rot: [40, 0, 0], tete: [-15, 0, 0], pieds: [0.17, 0.09, 0], genoux: [0.3, 0, 1], mains: [0.05, 0.62, 0.16], coudes: [1, 0, 0] },
    b: { ...DEBOUT, pieds: [0.17, 0.09, 0], genoux: [0.3, 0, 1], mains: [0.06, 1.32, 0.17], coudes: [1, 0.6, 0] }, decor: D.kbDeux },
  "Russian twist kettlebell": { principaux: ["obliques"], secondaires: ["abdos"], vue: [0.7, 0.45, 1],
    a: { pos: [0, 0.13, 0], rot: [-32, 0, 0], thorax: [0, 38, 0], mains: [0.36, 0.3, 0.1], coudes: [1, -0.3, -0.5], mainsD: [0.28, 0.3, 0.15], coudesD: [-0.5, -1, 0], pieds: [0.1, 0.1, 0.62], genoux: [0, 1, 0] },
    b: { pos: [0, 0.13, 0], rot: [-32, 0, 0], thorax: [0, -38, 0], mains: [-0.28, 0.3, 0.15], coudes: [0.5, -1, 0], mainsD: [-0.36, 0.3, 0.1], coudesD: [-1, -0.3, -0.5], pieds: [0.1, 0.1, 0.62], genoux: [0, 1, 0] }, decor: D.kbDeux },
  "Mountain climbers": { principaux: ["abdos"], secondaires: ["epaules", "quadriceps"], vue: [1, 0.3, 0.4], libre: true,
    a: { ...POMPE_HAUT, pieds: [0.1, 0.16, -0.3], genoux: [0, -0.2, 1], piedsD: [-0.1, 0.1, -0.86], genouxD: [0, -1, 0.1] },
    b: { ...POMPE_HAUT, pieds: [0.1, 0.1, -0.86], genoux: [0, -1, 0.1], piedsD: [-0.1, 0.16, -0.3], genouxD: [0, -0.2, 1] }, decor() { return () => {}; } }
});

// Position de l'épaule (ou de la hanche) gauche/droite pour une pose, pour les mouvements en arc
function attache(pos, rot, x, y) {
  return new THREE.Vector3(x, y, 0).applyEuler(new THREE.Euler(rot[0] * DEG, rot[1] * DEG, rot[2] * DEG)).add(new THREE.Vector3(...pos));
}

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
    const cote = (p, k, d) => p[k + "D"] || miroir(p[k] || d); // côté droit : à part, ou miroir du gauche
    // Point d'arrivée : ligne droite, ou arc de cercle autour de l'articulation
    const cibler = (va, vb, x, y) => {
      if (!this.ex.arc) return V(mix(va, vb));
      const zero = [0, 0, 0];
      const da = V(va).sub(attache(a.pos, a.rot || zero, x, y)), db = V(vb).sub(attache(b.pos, b.rot || zero, x, y));
      const long = da.length() + (db.length() - da.length()) * t;
      return da.normalize().lerp(db.normalize(), t).normalize().multiplyScalar(long).add(attache(pos, rot, x, y));
    };
    if (a.mains) {
      const def = [0, 0, -1];
      ik(j.epauleG, j.coudeG, cibler(a.mains, b.mains, 0.2, 0.47), 0.3, 0.26, V(mix(a.coudes, b.coudes, def)).normalize(), true);
      ik(j.epauleD, j.coudeD, cibler(cote(a, "mains"), cote(b, "mains"), -0.2, 0.47), 0.3, 0.26, V(mix(cote(a, "coudes", def), cote(b, "coudes", def))).normalize(), true);
      const rm = mix(a.rotMain, b.rotMain, [0, 0, 0]);
      j.mainG.rotation.set(rm[0] * DEG, rm[1] * DEG, rm[2] * DEG);
      j.mainD.rotation.set(rm[0] * DEG, -rm[1] * DEG, -rm[2] * DEG);
    }
    if (a.pieds) {
      const def = [0, 0, 1];
      ik(j.hancheG, j.genouG, cibler(a.pieds, b.pieds, 0.088, -0.06), 0.43, 0.4, V(mix(a.genoux, b.genoux, def)).normalize(), false);
      ik(j.hancheD, j.genouD, cibler(cote(a, "pieds"), cote(b, "pieds"), -0.088, -0.06), 0.43, 0.4, V(mix(cote(a, "genoux", def), cote(b, "genoux", def))).normalize(), false);
      // pieds à plat : on remet la cheville horizontale (sauf si le pied suit la jambe)
      if (!this.ex.libre) for (const c of ["chevilleG", "chevilleD"]) {
        j[c].parent.getWorldQuaternion(_q);
        j[c].quaternion.copy(_q.invert());
        const ch = mix(a.chevilles, b.chevilles, [0, 0, 0]);
        j[c].rotateX(ch[0] * DEG);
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
    this.viderScene();
    this.construireScene(nom);
    this.ajusterTaille();
    this.cadrer();
    if (!this.enMarche) { this.enMarche = true; this.boucle(); }
    return true;
  }

  // Libère la mémoire de l'exercice précédent
  viderScene() {
    if (!this.scene) return;
    const communes = [MAT_METAL, MAT_METAL_CLAIR, MAT_SIEGE, MAT_DISQUE];
    this.scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.shadow && o.shadow.map) o.shadow.map.dispose();
      [].concat(o.material || []).forEach(m => { if (!communes.includes(m)) { if (m.map) m.map.dispose(); m.dispose(); } });
    });
    this.scene = null;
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
    // On ne dessine que si le coach est visible (économise la batterie)
    if (this.conteneur.isConnected && !document.hidden && !document.body.classList.contains("mode-poche"))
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

export const EXOS_3D = Object.keys(ANIMATIONS);
export function aUneAnimation(nom) { return !!ANIMATIONS[nom]; }
export function musclesDe(nom) {
  const e = ANIMATIONS[nom];
  return e ? { principaux: e.principaux, secondaires: e.secondaires } : null;
}

// Disponible pour les scripts "classiques" de l'app
window.Coach3D = Coach3D;
window.aUneAnimation3D = aUneAnimation;
window.musclesDe3D = musclesDe;
