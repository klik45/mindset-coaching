/* ===========================================================
   sons.js — fabrique la bande-son d'une séance
   Résultat : un fichier son (WAV) aussi long que la séance,
   silencieux sauf les bips et les cloches aux bons moments.
     3 bips        = attention, ça va changer
     1 cloche      = début de la série
     3 cloches     = fin de la série
     double bip    = change de côté
   =========================================================== */
const Sons = {
  HZ: 11025, // qualité du son (suffisant pour une cloche, fichier léger)
  cache: null,

  // Crée un petit son : f(t) donne une valeur entre -1 et 1. En 8 bits, 128 = silence.
  creer(secondes, f) {
    const t = new Uint8Array(Math.floor(secondes * this.HZ));
    for (let i = 0; i < t.length; i++) t[i] = 128 + Math.round(127 * Math.max(-1, Math.min(1, f(i / this.HZ))));
    return t;
  },

  sons() {
    if (this.cache) return this.cache;
    // Une cloche = plusieurs notes mélangées qui s'éteignent doucement
    const notes = [[820, 0.55, 2.2], [1640, 0.35, 3.2], [2235, 0.3, 4.5], [3390, 0.2, 7]];
    const coup = t => t < 0 ? 0 : 1.1 * Math.min(1, t * 400) *
      notes.reduce((s, [f, v, d]) => s + v * Math.exp(-d * t) * Math.sin(2 * Math.PI * f * t), 0);
    const bip = (f, t, d) => t < 0 || t > d ? 0 : 0.7 * Math.min(1, t * 200, (d - t) * 200) * Math.sin(2 * Math.PI * f * t);
    this.cache = {
      debut: this.creer(1.8, t => coup(t) * Math.min(1, (1.8 - t) * 5)),
      fin: this.creer(2.2, t => 0.8 * (coup(t) + coup(t - 0.3) + coup(t - 0.6)) * Math.min(1, (2.2 - t) * 5)),
      bip: this.creer(0.13, t => bip(880, t, 0.13)),
      cote: this.creer(0.4, t => bip(1320, t, 0.15) + bip(1320, t - 0.22, 0.15))
    };
    return this.cache;
  },

  // Liste des sons à jouer : [seconde, nom du son]
  evenements(phases) {
    const E = [];
    let t = 0;
    phases.forEach((p, k) => {
      const avant = phases[k - 1];
      if (p.type === "travail") E.push([t, "debut"]);
      else if (avant && avant.type === "travail") E.push([t, "fin"]);
      else if (avant) E.push([t, "debut"]);
      if (p.type === "travail" && p.exo && p.exo.unCote) E.push([t + p.duree / 2, "cote"]);
      [3, 2, 1].forEach(s => E.push([t + p.duree - s, "bip"]));
      t += p.duree;
    });
    E.push([t, "fin"]);
    return E;
  },

  piste(phases) {
    const S = this.sons();
    const total = phases.reduce((s, p) => s + p.duree, 0) + 3; // 3 s de plus pour la dernière cloche
    const n = Math.round(total * this.HZ);
    const son = new Uint8Array(44 + n).fill(128);
    // En-tête du format WAV (44 premiers octets)
    const v = new DataView(son.buffer);
    const texte = (pos, m) => [...m].forEach((c, i) => v.setUint8(pos + i, c.charCodeAt(0)));
    texte(0, "RIFF"); v.setUint32(4, 36 + n, true); texte(8, "WAVEfmt ");
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, this.HZ, true); v.setUint32(28, this.HZ, true);
    v.setUint16(32, 1, true); v.setUint16(34, 8, true);
    texte(36, "data"); v.setUint32(40, n, true);
    this.evenements(phases).forEach(([t, nom]) => {
      const debut = 44 + Math.round(t * this.HZ);
      if (debut < son.length) son.set(S[nom].subarray(0, son.length - debut), debut);
    });
    return new Blob([son], { type: "audio/wav" });
  }
};
