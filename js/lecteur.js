/* ===========================================================
   lecteur.js — le "lecteur" de séance (minuteur + Tabata)
   Il transforme la séance en une suite de "phases" :
   échauffement → effort → récup → effort → … → retour au calme.
   Pendant chaque récup, tu notes tes répétitions (et la charge).
   =========================================================== */

const Lecteur = {
  seance: null, phases: [], index: 0,
  finPhase: 0, enPause: false, restePause: 0,
  debut: 0, minuterie: null, log: {}, audio: null, verrou: null,
  confirmeQuitter: false, imageAlternee: 0,

  /* ---------- 1. Construire la liste des phases ---------- */
  construirePhases(seance) {
    const P = [];
    const blocs = seance.blocs;
    blocs.forEach((b, bi) => {
      const position = bi === 0 ? "echauffement" : (bi === blocs.length - 1 ? "calme" : "travail");
      if (b.type === "cardio") {
        P.push({ type: position, duree: b.dureeSec, titre: b.titre, exoNom: b.machine });
      } else if (b.type === "liste" && b.dureeSec) {
        P.push({ type: position, duree: b.dureeSec, titre: b.titre, lignes: b.lignes });
      } else if (b.type === "exercices" && b.intervalles) {
        const iv = b.intervalles, ex = b.exercices, n = ex.length;
        if (iv.mode === "circuit") {
          for (let t = 1; t <= iv.tours; t++) ex.forEach((e, i) => {
            P.push({ type: "travail", duree: iv.travail, exo: e, i, tour: t, tours: iv.tours, nb: n });
            const finTour = i === n - 1 && t < iv.tours && iv.reposEntreTours;
            P.push({ type: "recup", duree: finTour ? iv.reposEntreTours : iv.repos, noter: e.noterReps ? { e, i, tour: t } : null });
          });
        } else if (iv.mode === "tabata") {
          ex.forEach((e, i) => {
            for (let r = 1; r <= iv.tours; r++) {
              P.push({ type: "travail", duree: iv.travail, exo: e, i, tour: r, tours: iv.tours, nb: n, libelleTour: "Round" });
              if (r < iv.tours) P.push({ type: "recup", duree: iv.repos });
            }
            P.push({ type: "recup", duree: iv.reposEntreBlocs, noter: e.noterReps ? { e, i, tour: 1, total: true } : null });
          });
        } else if (iv.mode === "emom") {
          for (let t = 1; t <= iv.tours; t++) ex.forEach((e, i) =>
            P.push({ type: "travail", duree: 60, exo: e, i, tour: t, tours: iv.tours, nb: n, emom: true }));
        } else if (iv.mode === "alterne") {
          for (let t = 1; t <= iv.tours; t++) {
            P.push({ type: "travail", duree: iv.travail, exo: ex[0], i: 0, tour: t, tours: iv.tours });
            P.push({ type: "recup", duree: iv.repos, exo: ex[1], active: true });
          }
        } else if (iv.mode === "rounds") {
          for (let t = 1; t <= iv.tours; t++) {
            P.push({ type: "travail", duree: iv.travail, exo: ex[(t - 1) % n], i: (t - 1) % n, tour: t, tours: iv.tours, libelleTour: "Round" });
            if (t < iv.tours) P.push({ type: "recup", duree: iv.repos });
          }
        }
      }
    });
    // Chaque phase connaît la suivante (pour afficher « Ensuite : … »)
    P.forEach((p, k) => (p.suivante = P.slice(k + 1).find(q => q.type !== "recup") || null));
    return P;
  },

  /* ---------- 2. Démarrer / arrêter ---------- */
  demarrer(seance) {
    this.seance = seance;
    this.phases = this.construirePhases(seance);
    this.index = 0; this.log = {}; this.enPause = false; this.confirmeQuitter = false;
    this.debut = Date.now();
    this.finPhase = Date.now() + this.phases[0].duree * 1000;
    this.preparerSon();
    this.garderEcranAllume();
    document.body.classList.add("mode-lecteur");
    this.rendre();
    clearInterval(this.minuterie);
    this.minuterie = setInterval(() => this.tic(), 250);
  },

  arreter() {
    clearInterval(this.minuterie);
    this.minuterie = null;
    document.body.classList.remove("mode-lecteur");
    if (this.verrou) { this.verrou.release().catch(() => {}); this.verrou = null; }
  },

  actif() { return this.minuterie !== null; },

  /* ---------- 3. Le tic-tac (4 fois par seconde) ---------- */
  tic() {
    if (this.enPause) return;
    const reste = Math.ceil((this.finPhase - Date.now()) / 1000);
    if (reste <= 0) { this.passer(true); return; }
    if (reste <= 3 && reste !== this.dernierBip) { this.bip(660, 0.12); this.dernierBip = reste; }
    // Les 2 photos alternent toutes les 1,2 s pour montrer le mouvement
    const img = document.querySelector(".lec-photo img");
    if (img && img.dataset.photos) {
      const n = Math.floor(Date.now() / 1200) % 2;
      if (n !== this.imageAlternee) { this.imageAlternee = n; img.src = img.dataset.photos.split("|")[n]; }
    }
    this.majTemps(reste);
  },

  majTemps(reste) {
    const el = document.getElementById("lec-temps");
    if (el) el.textContent = this.mmss(reste);
    const total = this.phases.reduce((s, p) => s + p.duree, 0);
    const fait = this.phases.slice(0, this.index).reduce((s, p) => s + p.duree, 0) + (this.phases[this.index].duree - reste);
    const barre = document.getElementById("lec-barre");
    if (barre) barre.style.width = `${Math.min(100, (fait / total) * 100)}%`;
    const restant = document.getElementById("lec-restant");
    if (restant) restant.textContent = `${this.mmss(total - fait)} restantes`;
  },

  passer(auto = false) {
    this.index++;
    this.dernierBip = null;
    if (this.index >= this.phases.length) { this.terminer(); return; }
    const p = this.phases[this.index];
    // Si on était en retard (écran verrouillé), on garde le vrai temps
    this.finPhase = (auto ? this.finPhase : Date.now()) + p.duree * 1000;
    if (this.finPhase < Date.now()) this.finPhase = Date.now() + p.duree * 1000;
    this.bip(p.type === "travail" ? 990 : 520, 0.35);
    this.vibrer(p.type === "travail" ? [300, 100, 300] : [200]);
    this.confirmeQuitter = false;
    this.rendre();
  },

  basculerPause() {
    if (this.enPause) {
      this.finPhase = Date.now() + this.restePause;
      this.enPause = false;
    } else {
      this.restePause = this.finPhase - Date.now();
      this.enPause = true;
    }
    this.rendre();
  },

  /* ---------- 4. Affichage d'une phase ---------- */
  mmss(s) {
    s = Math.max(0, s);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  },

  blocPhoto(nom, petite = false) {
    const ill = illustration(nom);
    if (!ill) return "";
    return `<div class="lec-photo ${petite ? "petite" : ""}"><img src="${ill.photos[0]}" ${petite ? "" : `data-photos="${ill.photos.join("|")}"`} alt="${esc(nom)}"></div>`;
  },

  blocEtapes(nom) {
    const ill = illustration(nom);
    if (!ill) return "";
    return `<ol class="lec-etapes">${ill.etapes.map(e => `<li>${esc(e)}</li>`).join("")}</ol>`;
  },

  libelleSuivante(p) {
    if (!p) return "Fin de la séance 🎉";
    if (p.exo) return p.exo.nom;
    if (p.exoNom) return p.exoNom;
    return p.titre;
  },

  rendre() {
    const p = this.phases[this.index];
    const reste = this.enPause ? Math.ceil(this.restePause / 1000) : Math.ceil((this.finPhase - Date.now()) / 1000);
    const noms = { echauffement: "ÉCHAUFFEMENT", travail: "EFFORT", recup: p.active ? "RÉCUP ACTIVE" : "RÉCUP", calme: "RETOUR AU CALME" };
    let centre = "";

    if (p.type === "travail" && p.exo) {
      const info = p.tours ? `${p.libelleTour || "Tour"} ${p.tour}/${p.tours}${p.nb && !p.libelleTour ? ` · Exercice ${p.i + 1}/${p.nb}` : ""}` : "";
      centre = `
        <p class="lec-info">${info}</p>
        <h2 class="lec-nom">${esc(p.exo.nom)}</h2>
        <p class="lec-presc">${esc(p.emom ? p.exo.prescription + " puis repos" : p.exo.prescription || "")}</p>
        ${this.blocPhoto(p.exo.nom)}
        ${this.blocEtapes(p.exo.nom)}`;
    } else if (p.type === "recup") {
      centre = p.noter ? this.blocNoter(p.noter) : (p.exo ? `<h2 class="lec-nom">${esc(p.exo.nom)}</h2><p class="lec-presc">${esc(p.exo.conseil || "")}</p>` : `<p class="lec-respire">Respire 😮‍💨</p>`);
      if (p.suivante) centre += `
        <div class="lec-ensuite">
          ${p.suivante.exo || p.suivante.exoNom ? this.blocPhoto(this.libelleSuivante(p.suivante), true) : ""}
          <div><small>Ensuite</small><strong>${esc(this.libelleSuivante(p.suivante))}</strong></div>
        </div>`;
    } else if (p.exoNom) {
      centre = `<h2 class="lec-nom">${esc(p.exoNom)}</h2>${this.blocPhoto(p.exoNom)}${this.blocEtapes(p.exoNom)}`;
    } else if (p.lignes) {
      centre = `<h2 class="lec-nom">${esc(p.titre)}</h2><ul class="lec-etapes">${p.lignes.map(l => `<li>${esc(l)}</li>`).join("")}</ul>`;
    }

    document.getElementById("ecran").innerHTML = `
      <div class="lecteur ${p.type}">
        <div class="lec-haut">
          <button class="lec-btn-quitter" data-action="lec-quitter">${this.confirmeQuitter ? "Quitter ?" : "✕"}</button>
          <div class="lec-progression"><div id="lec-barre"></div></div>
          <span id="lec-restant"></span>
        </div>
        <div class="lec-phase">${noms[p.type]}</div>
        <div id="lec-temps" class="lec-temps">${this.mmss(reste)}</div>
        <div class="lec-centre">${centre}</div>
        <div class="lec-bas">
          <button class="lec-btn" data-action="lec-pause">${this.enPause ? "▶️ Reprendre" : "⏸ Pause"}</button>
          <button class="lec-btn" data-action="lec-passer">⏭ Passer</button>
        </div>
      </div>`;
    this.imageAlternee = 0;
    this.majTemps(reste);
    window.scrollTo(0, 0);
  },

  /* ---------- 5. Noter les répétitions pendant la récup ---------- */
  cle(i, tour) { return `${i}-${tour}`; },

  blocNoter({ e, i, tour, total }) {
    const d = Stockage.lire();
    const k = this.cle(i, tour);
    const avant = d.dernier[e.nom];
    const precedent = this.log[this.cle(i, tour - 1)];
    if (!this.log[k]) {
      this.log[k] = { nom: e.nom, i, tour,
        reps: precedent ? precedent.reps : (avant && avant.reps[tour - 1]) || 0,
        kg: e.noterKg ? (precedent ? precedent.kg : d.charges[e.nom] || 0) : null };
    }
    const l = this.log[k];
    const rappel = avant ? `La dernière fois : ${avant.reps[tour - 1] ?? avant.reps[0]} répétitions${avant.kg ? ` à ${avant.kg} kg` : ""}` : "";
    return `
      <h2 class="lec-nom">${esc(e.nom)}</h2>
      <p class="lec-question">${total ? "Combien de répétitions au total ?" : "Combien de répétitions ?"}</p>
      <div class="compteur grand">
        <button class="rond" data-action="lec-reps" data-delta="-1">−</button>
        <input id="lec-reps" class="saisie" type="number" inputmode="numeric" min="0" value="${l.reps}" aria-label="Répétitions">
        <button class="rond" data-action="lec-reps" data-delta="1">+</button>
      </div>
      ${l.kg !== null ? `
      <p class="lec-question petit">Charge</p>
      <div class="compteur">
        <button class="rond petit" data-action="lec-kg" data-delta="-2.5">−</button>
        <span class="kg"><input id="lec-kg" class="saisie" type="number" inputmode="decimal" min="0" step="0.5" value="${l.kg}" aria-label="Charge en kg"> kg</span>
        <button class="rond petit" data-action="lec-kg" data-delta="2.5">+</button>
      </div>` : ""}
      ${rappel ? `<p class="lec-rappel">${rappel}</p>` : ""}`;
  },

  changerValeur(champ, delta) {
    const p = this.phases[this.index];
    if (!p.noter) return;
    const l = this.log[this.cle(p.noter.i, p.noter.tour)];
    if (champ === "reps") {
      l.reps = Math.max(0, l.reps + delta);
      document.getElementById("lec-reps").value = l.reps;
    } else {
      l.kg = Math.max(0, Math.round((l.kg + delta) * 10) / 10);
      document.getElementById("lec-kg").value = l.kg;
    }
  },

  // Quand tu tapes directement un chiffre au clavier
  saisir(champ, valeur) {
    const p = this.phases[this.index];
    if (!p.noter) return;
    const l = this.log[this.cle(p.noter.i, p.noter.tour)];
    const v = Math.max(0, Number(String(valeur).replace(",", ".")) || 0);
    if (champ === "reps") l.reps = Math.round(v); else l.kg = Math.round(v * 10) / 10;
  },

  /* ---------- 6. Fin de séance ---------- */
  resultats() {
    const parExo = {};
    Object.values(this.log).sort((a, b) => a.tour - b.tour).forEach(l => {
      if (!parExo[l.nom]) parExo[l.nom] = { nom: l.nom, reps: [], kg: l.kg };
      parExo[l.nom].reps.push(l.reps);
      if (l.kg !== null) parExo[l.nom].kg = l.kg;
    });
    return Object.values(parExo);
  },

  terminer() {
    this.arreter();
    const res = this.resultats();
    const duree = Math.round((Date.now() - this.debut) / 1000);
    this.dureeReelle = duree;
    const lignes = res.map(r => `
      <tr><td>${esc(r.nom)}${r.kg ? `<small>${r.kg} kg</small>` : ""}</td>
      <td>${r.reps.join(" · ")}</td><td><strong>${r.reps.reduce((a, b) => a + b, 0)}</strong></td></tr>`).join("");
    document.getElementById("ecran").innerHTML = `
      <div class="fin-seance">
        <div class="grand-emoji">🎉</div>
        <h2 class="lec-nom">Séance terminée !</h2>
        <p class="sous-titre">${esc(this.seance.titre)} · ${Math.round(duree / 60)} min</p>
        ${res.length ? `<table class="recap"><thead><tr><th>Exercice</th><th>Par tour</th><th>Total</th></tr></thead><tbody>${lignes}</tbody></table>` : ""}
        <button class="btn-principal" data-action="lec-enregistrer">💾 Enregistrer la séance</button>
      </div>`;
    this.bip(990, 0.5);
    this.vibrer([300, 100, 300, 100, 300]);
  },

  enregistrer() {
    const d = Stockage.lire();
    const res = this.resultats();
    d.seances.push({
      date: new Date().toISOString(), lieu: this.seance.lieu,
      titre: this.seance.titre, sousTitre: this.seance.sousTitre,
      dureeSec: this.dureeReelle || 0, resultats: res
    });
    res.forEach(r => {
      d.dernier[r.nom] = { reps: r.reps, kg: r.kg, date: new Date().toISOString() };
      if (r.kg) d.charges[r.nom] = r.kg;
    });
    d.seanceEnCours = null;
    Stockage.ecrire(d);
    this.seance = null;
  },

  /* ---------- 7. Son, vibration, écran allumé ---------- */
  preparerSon() {
    try {
      this.audio = this.audio || new (window.AudioContext || window.webkitAudioContext)();
      this.audio.resume();
    } catch (e) { this.audio = null; }
  },

  bip(freq, duree) {
    if (!this.audio) return;
    try {
      const o = this.audio.createOscillator(), g = this.audio.createGain();
      o.frequency.value = freq; o.type = "sine";
      g.gain.setValueAtTime(0.25, this.audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, this.audio.currentTime + duree);
      o.connect(g); g.connect(this.audio.destination);
      o.start(); o.stop(this.audio.currentTime + duree);
    } catch (e) { /* pas de son, pas grave */ }
  },

  vibrer(motif) {
    if (navigator.vibrate) navigator.vibrate(motif); // pas disponible sur iPhone
  },

  async garderEcranAllume() {
    try {
      if ("wakeLock" in navigator) this.verrou = await navigator.wakeLock.request("screen");
    } catch (e) { /* pas grave */ }
  }
};

// Si l'app repasse au premier plan, on redemande l'écran allumé
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && Lecteur.actif()) Lecteur.garderEcranAllume();
});
