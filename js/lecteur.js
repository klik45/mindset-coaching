/* ===========================================================
   lecteur.js — le "lecteur" de séance (minuteur + Tabata)
   Il transforme la séance en une suite de "phases" :
   échauffement → effort → récup → effort → … → retour au calme.
   En superset, tu notes une seule fois par exercice, au changement
   de machine ou à la fin de la séance.
   =========================================================== */

const Lecteur = {
  seance: null, phases: [], index: 0,
  debuts: [], total: 0,          // seconde de départ de chaque phase, durée totale
  piste: null, urlPiste: null,   // la bande-son de la séance (cloches + silences)
  sonMaitre: false,              // vrai = c'est la bande-son qui donne l'heure
  origine: 0, posPause: 0, enPause: false,
  debut: 0, minuterie: null, log: {}, notes: {}, verrou: null,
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
        } else if (iv.mode === "superset") {
          // Les exercices d'un même muscle vont ensemble : 3 séries, puis on change de machine
          const groupes = [];
          ex.forEach((e, i) => (groupes[e.paire] = groupes[e.paire] || []).push({ e, i }));
          P.push({ type: "changement", duree: iv.changement });
          groupes.forEach((g, gi) => {
            for (let s = 1; s <= iv.series; s++) {
              g.forEach(({ e, i }, k) => {
                P.push({ type: "travail", duree: iv.travail, exo: e, i, superset: true,
                  info: `${e.membreNom} · Série ${s}/${iv.series}${g.length > 1 ? ` · Exercice ${"AB"[k]}` : ""}` });
                if (k < g.length - 1) P.push({ type: "recup", duree: iv.enchaine, enchaine: true });
                else if (s < iv.series) P.push({ type: "recup", duree: iv.repos });
              });
            }
            P.push({ type: "changement", duree: iv.changement, fini: g.map(x => x.i) });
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
    P.forEach((p, k) => (p.suivante = P.slice(k + 1).find(q => q.type !== "recup" && q.type !== "changement") || null));
    return P;
  },

  /* ---------- 2. Démarrer / arrêter ---------- */
  demarrer(seance) {
    this.arreter();
    this.seance = seance;
    this.phases = this.construirePhases(seance);
    this.debuts = []; this.total = 0;
    this.phases.forEach(p => { this.debuts.push(this.total); this.total += p.duree; });
    this.index = 0; this.log = {}; this.notes = {}; this.enPause = false; this.confirmeQuitter = false;
    this.debut = Date.now();
    this.origine = Date.now();
    this.lancerPiste();
    this.garderEcranAllume();
    document.body.classList.add("mode-lecteur");
    this.rendre();
    this.minuterie = setInterval(() => this.tic(), 250);
  },

  arreter(laisserFinirSon = false) {
    clearInterval(this.minuterie);
    this.minuterie = null;
    this.sonMaitre = false;
    if (this.piste && !laisserFinirSon) this.piste.pause();
    document.body.classList.remove("mode-lecteur");
    this.sortirPoche();
    if (this.verrou) { this.verrou.release().catch(() => {}); this.verrou = null; }
  },

  actif() { return this.minuterie !== null; },

  /* ---------- 3. L'heure de la séance ----------
     Toute la séance (cloches + silences) est UN seul fichier son.
     L'iPhone continue de le jouer écran verrouillé, alors qu'il
     endort les minuteurs classiques. */
  position() {
    if (this.enPause) return this.posPause;
    return this.sonMaitre ? this.piste.currentTime : (Date.now() - this.origine) / 1000;
  },

  phaseA(pos) {
    let k = this.phases.length - 1;
    while (k > 0 && this.debuts[k] > pos + 0.05) k--;
    return k;
  },

  tic() {
    if (this.enPause) return;
    const pos = this.position();
    if (pos >= this.total) { this.terminer(); return; }
    const k = this.phaseA(pos);
    if (k !== this.index) {
      this.index = k;
      this.confirmeQuitter = false;
      this.vibrer(this.phases[k].type === "travail" ? [300, 100, 300] : [200]);
      this.rendre();
    }
    // Les 2 photos alternent toutes les 1,2 s pour montrer le mouvement
    const img = document.querySelector(".lec-photo img[data-photos]");
    if (img) {
      const n = Math.floor(Date.now() / 1200) % 2;
      if (n !== this.imageAlternee) { this.imageAlternee = n; img.src = img.dataset.photos.split("|")[n]; }
    }
    this.majTemps();
    this.sonnerCloches(pos);
  },

  reste() {
    const p = this.phases[this.index];
    return Math.min(p.duree, Math.max(0, Math.ceil(this.debuts[this.index] + p.duree - this.position())));
  },

  majTemps() {
    const reste = this.reste();
    const fait = this.debuts[this.index] + this.phases[this.index].duree - reste;
    const el = document.getElementById("lec-temps");
    if (el) el.textContent = this.mmss(reste);
    const poche = document.getElementById("poche-temps");
    if (poche) {
      poche.textContent = this.mmss(reste);
      const p = this.phases[this.index];
      document.getElementById("poche-phase").textContent = this.nomPhase(p) + (p.exo ? ` · ${p.exo.nom}` : "");
    }
    const barre = document.getElementById("lec-barre");
    if (barre) barre.style.width = `${Math.min(100, (fait / this.total) * 100)}%`;
    const restant = document.getElementById("lec-restant");
    if (restant) restant.textContent = `${this.mmss(this.total - fait)} restantes`;
  },

  passer() {
    if (this.index + 1 >= this.phases.length) { this.terminer(); return; }
    this.index++;
    const pos = this.debuts[this.index];
    this.posPause = pos;
    this.sonJusqua = pos;
    this.origine = Date.now() - pos * 1000;
    if (this.piste) this.piste.currentTime = pos;
    this.confirmeQuitter = false;
    this.rendre();
  },

  mettreEnPause() {
    if (this.enPause) return;
    this.posPause = this.position();
    this.enPause = true;
    if (this.piste) this.piste.pause();
    this.rendre();
  },

  reprendre() {
    if (!this.enPause) return;
    this.enPause = false;
    this.sonJusqua = this.posPause;
    this.origine = Date.now() - this.posPause * 1000;
    if (this.ctx && this.ctx.state !== "running") this.ctx.resume().catch(() => {});
    if (this.piste) { this.piste.currentTime = this.posPause; this.jouerPiste(); }
    this.rendre();
  },

  basculerPause() { this.enPause ? this.reprendre() : this.mettreEnPause(); },

  /* ---------- 4. Affichage d'une phase ---------- */
  mmss(s) {
    s = Math.max(0, s);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  },

  blocPhoto(nom, petite = false) {
    const ill = illustration(nom);
    if (!ill) return "";
    return `<div class="lec-photo ${petite ? "petite" : ""}" ${petite ? "" : `data-exo3d="${esc(nom)}"`}><img src="${ill.photos[0]}" ${petite ? "" : `data-photos="${ill.photos.join("|")}"`} alt="${esc(nom)}"></div>`;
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

  nomPhase(p) {
    if (p.type === "recup") return p.active ? "RÉCUP ACTIVE" : p.enchaine ? "ENCHAÎNE" : "RÉCUP";
    return { echauffement: "ÉCHAUFFEMENT", travail: "EFFORT", changement: "CHANGE DE MACHINE", calme: "RETOUR AU CALME" }[p.type];
  },

  /* Écran noir pour ranger le téléphone sans le verrouiller :
     les appuis accidentels sont bloqués, on sort en restant appuyé 1 seconde. */
  modePoche() {
    if (document.getElementById("poche")) return;
    this.garderEcranAllume();
    const d = document.createElement("div");
    d.id = "poche";
    d.innerHTML = `<small id="poche-phase"></small><strong id="poche-temps"></strong><small>Reste appuyé 1 seconde pour revenir</small>`;
    let minuteur;
    const lacher = () => { clearTimeout(minuteur); d.classList.remove("appui"); };
    d.addEventListener("pointerdown", ev => { ev.preventDefault(); d.classList.add("appui"); minuteur = setTimeout(() => this.sortirPoche(), 1000); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(n => d.addEventListener(n, lacher));
    d.addEventListener("contextmenu", ev => ev.preventDefault());
    document.body.appendChild(d);
    document.body.classList.add("mode-poche");
    this.majTemps();
  },

  sortirPoche() {
    const d = document.getElementById("poche");
    if (d) d.remove();
    document.body.classList.remove("mode-poche");
  },

  rendre() {
    const p = this.phases[this.index];
    const reste = this.reste();
    let centre = "";

    if (p.type === "travail" && p.exo) {
      const info = p.info ? p.info : p.tours ? `${p.libelleTour || "Tour"} ${p.tour}/${p.tours}${p.nb && !p.libelleTour ? ` · Exercice ${p.i + 1}/${p.nb}` : ""}` : "";
      centre = `
        <p class="lec-info">${info}</p>
        <h2 class="lec-nom">${esc(p.exo.nom)}</h2>
        <p class="lec-presc">${esc(p.superset ? (p.exo.unCote ? "Change de côté au double bip" : "Continue jusqu'à la cloche") : p.emom ? p.exo.prescription + " puis repos" : p.exo.prescription || "")}</p>
        ${this.blocPhoto(p.exo.nom)}
        ${this.blocEtapes(p.exo.nom)}`;
    } else if (p.type === "changement") {
      const s = p.suivante, apres = this.phases.slice(this.index + 1).filter(q => q.type === "travail");
      const b = s && s.exo && apres[1] && apres[1].exo !== s.exo && apres[1].exo.paire === s.exo.paire ? apres[1].exo : null;
      const nom = this.libelleSuivante(s);
      const kg = e => { const c = e && e.noterKg && Stockage.lire().charges[e.nom]; return c ? ` · ${c} kg la dernière fois` : ""; };
      centre = `
        <p class="lec-info">${s && s.exo ? `Prochain muscle : ${esc(s.exo.membreNom || "")}` : "Dernière étape"}</p>
        <h2 class="lec-nom">${esc(nom)}</h2>
        <p class="lec-presc">Installe-toi et règle la charge${s ? esc(kg(s.exo)) : ""}</p>
        ${b ? `<div class="lec-ensuite">${this.blocPhoto(b.nom, true)}<div><small>Prépare aussi, juste après</small><strong>${esc(b.nom)}</strong><small>${esc(kg(b).slice(3))}</small></div></div>` : ""}
        ${p.fini ? `<div class="lec-notes"><p class="lec-question petit">Note ce que tu viens de faire (ou plus tard, à la fin)</p>${this.lignesNotes(p.fini)}</div>` : ""}
        ${this.blocPhoto(nom)}`;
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
        <div class="lec-phase">${this.nomPhase(p)}</div>
        <div id="lec-temps" class="lec-temps">${this.mmss(reste)}</div>
        <div class="lec-centre">${centre}</div>
        <div class="lec-bas">
          <button class="lec-btn" data-action="lec-pause">${this.enPause ? "▶️ Reprendre" : "⏸ Pause"}</button>
          <button class="lec-btn" data-action="lec-poche">🌙 Poche</button>
          <button class="lec-btn" data-action="lec-passer">⏭ Passer</button>
        </div>
      </div>`;
    const zone = document.querySelector("[data-exo3d]");
    if (zone) Scene3D.montrer(zone, zone.dataset.exo3d);
    this.imageAlternee = 0;
    this.majTemps();
    window.scrollTo(0, 0);
  },

  /* ---------- 5a. Supersets : une seule note par exercice ---------- */
  exosSuperset() {
    const b = this.seance.blocs.find(x => x.intervalles && x.intervalles.mode === "superset");
    return b ? b.exercices : [];
  },

  note(i) {
    if (!this.notes[i]) {
      const e = this.exosSuperset()[i], d = Stockage.lire(), avant = d.dernier[e.nom];
      this.notes[i] = { reps: (avant && avant.reps[0]) || 0, kg: e.noterKg ? d.charges[e.nom] || 0 : null };
    }
    return this.notes[i];
  },

  lignesNotes(indices) {
    const exos = this.exosSuperset();
    return indices.filter(i => exos[i].noterReps).map(i => {
      const n = this.note(i), nom = esc(exos[i].nom);
      return `<div class="note"><span>${nom}</span>
        <label><input type="number" inputmode="numeric" min="0" placeholder="–" value="${n.reps || ""}" data-note="reps" data-i="${i}" aria-label="Répétitions par série, ${nom}"> rép.</label>
        ${n.kg === null ? `<label></label>` : `<label><input type="number" inputmode="decimal" min="0" step="0.5" placeholder="–" value="${n.kg || ""}" data-note="kg" data-i="${i}" aria-label="Charge en kg, ${nom}"> kg</label>`}</div>`;
    }).join("");
  },

  noter(i, champ, valeur) {
    const v = Math.max(0, Number(String(valeur).replace(",", ".")) || 0);
    this.note(i)[champ] = champ === "reps" ? Math.round(v) : Math.round(v * 10) / 10;
  },

  /* ---------- 5b. Autres formats : noter les répétitions pendant la récup ---------- */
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
    const exos = this.exosSuperset();
    if (exos.length) {
      const series = this.seance.blocs.find(x => x.intervalles).intervalles.series;
      return exos.map((e, i) => {
        const n = e.noterReps ? this.note(i) : { reps: 0, kg: null };
        return { nom: e.nom, reps: n.reps ? Array(series).fill(n.reps) : [], kg: n.kg };
      });
    }
    const parExo = {};
    Object.values(this.log).sort((a, b) => a.tour - b.tour).forEach(l => {
      if (!parExo[l.nom]) parExo[l.nom] = { nom: l.nom, reps: [], kg: l.kg };
      parExo[l.nom].reps.push(l.reps);
      if (l.kg !== null) parExo[l.nom].kg = l.kg;
    });
    return Object.values(parExo);
  },

  terminer() {
    // Fin naturelle : on laisse sonner la dernière cloche
    const dejaFinie = !this.actif();
    this.arreter(!dejaFinie && this.position() >= this.total - 0.5);
    const res = this.resultats();
    const duree = Math.round((Date.now() - this.debut) / 1000);
    if (!dejaFinie) this.dureeReelle = duree;
    const superset = this.exosSuperset();
    const lignes = res.map(r => `
      <tr><td>${esc(r.nom)}${r.kg ? `<small>${r.kg} kg</small>` : ""}</td>
      <td>${r.reps.join(" · ")}</td><td><strong>${r.reps.reduce((a, b) => a + b, 0)}</strong></td></tr>`).join("");
    document.getElementById("ecran").innerHTML = `
      <div class="fin-seance">
        <div class="grand-emoji">🎉</div>
        <h2 class="lec-nom">Séance terminée !</h2>
        <p class="sous-titre">${esc(this.seance.titre)} · ${Math.round(this.dureeReelle / 60)} min</p>
        ${superset.length ? `<div class="lec-notes"><p class="lec-question petit">Répétitions par série et charge (facultatif)</p>${this.lignesNotes(superset.map((_, i) => i))}</div>`
          : res.length ? `<table class="recap"><thead><tr><th>Exercice</th><th>Par tour</th><th>Total</th></tr></thead><tbody>${lignes}</tbody></table>` : ""}
        <button class="btn-principal" data-action="lec-enregistrer">💾 Enregistrer la séance</button>
      </div>`;
    if (!dejaFinie) this.vibrer([300, 100, 300, 100, 300]);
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
      if (r.reps.length) d.dernier[r.nom] = { reps: r.reps, kg: r.kg, date: new Date().toISOString() };
      if (r.kg) d.charges[r.nom] = r.kg;
    });
    d.seanceEnCours = null;
    Stockage.ecrire(d);
    this.seance = null;
  },

  /* ---------- 7. Son, vibration, écran allumé ---------- */
  modeSon() { return Stockage.lire().reglages.salle.cloche; },

  reglerSessionAudio() {
    // iPhone récent : "playback" = sonne écran verrouillé ; "ambient" = se mélange à ta musique
    try { if (navigator.audioSession) navigator.audioSession.type = this.modeSon() === "musique" ? "ambient" : "playback"; } catch (e) { /* pas grave */ }
  },

  /* --- Mode « avec ma musique » : chaque cloche est jouée au bon moment,
         par-dessus Spotify. Il faut que l'app reste ouverte à l'écran. --- */
  ctx: null, tampons: null, evts: [], sonJusqua: 0,

  ouvrirCtx() {
    this.reglerSessionAudio(); // toujours AVANT d'ouvrir le son, sinon Spotify se coupe
    if (!this.ctx || this.ctx.state === "closed") {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.tampons = {};
      for (const [nom, oct] of Object.entries(Sons.sons())) {
        const b = this.ctx.createBuffer(1, oct.length, Sons.HZ), v = b.getChannelData(0);
        for (let i = 0; i < oct.length; i++) v[i] = (oct[i] - 128) / 128;
        this.tampons[nom] = b;
      }
    }
    if (this.ctx.state !== "running") this.ctx.resume().catch(() => {});
  },

  jouerCloche(nom, dans = 0) {
    if (!this.ctx || this.ctx.state !== "running") return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.tampons[nom];
    src.connect(this.ctx.destination);
    src.start(this.ctx.currentTime + Math.max(0, dans));
  },

  // Prépare les sons qui tombent dans la prochaine demi-seconde
  sonnerCloches(pos) {
    if (this.sonMaitre || !this.ctx) return;
    if (pos - this.sonJusqua > 1.5) this.sonJusqua = pos; // retour après une absence : on ne rattrape pas
    const fin = pos + 0.5;
    this.evts.forEach(([t, nom]) => { if (t >= this.sonJusqua && t < fin) this.jouerCloche(nom, t - pos); });
    this.sonJusqua = Math.max(this.sonJusqua, fin);
  },

  lancerPiste() {
    this.evts = Sons.evenements(this.phases);
    this.sonJusqua = 0;
    this.sonMaitre = false;
    if (this.modeSon() === "musique") {
      // On ferme la bande-son de l'autre mode, qui couperait la musique
      if (this.piste) { this.piste.pause(); this.piste.removeAttribute("src"); this.piste.load(); this.piste = null; }
      try { this.ouvrirCtx(); } catch (e) { console.warn("Son impossible", e); }
      return;
    }
    if (this.ctx) { this.ctx.close().catch(() => {}); this.ctx = null; }
    try {
      if (!this.piste) {
        this.piste = new Audio();
        // Pause venue de l'extérieur : appel téléphonique, écran verrouillé, écouteurs débranchés
        this.piste.addEventListener("pause", () => {
          if (this.actif() && !this.enPause && this.sonMaitre && !this.piste.ended) this.mettreEnPause();
        });
        this.piste.addEventListener("ended", () => { if (this.actif() && this.sonMaitre) this.terminer(); });
      }
      if (this.urlPiste) URL.revokeObjectURL(this.urlPiste);
      this.urlPiste = URL.createObjectURL(Sons.piste(this.phases));
      this.piste.src = this.urlPiste;
      this.reglerSessionAudio();
      this.jouerPiste();
      this.commandesVerrouillage();
    } catch (e) { console.warn("Son impossible", e); this.piste = null; this.sonMaitre = false; }
  },

  jouerPiste() {
    const promesse = this.piste.play();
    this.sonMaitre = true;
    if (promesse) promesse.catch(err => {
      if (err.name === "AbortError" || !this.actif()) return;
      // Son refusé (page rechargée par ex.) : on attend un appui sur « Reprendre »
      if (err.name === "NotAllowedError") this.mettreEnPause();
      else { // fichier son illisible : le minuteur continue sans son
        const pos = this.position();
        this.sonMaitre = false; this.origine = Date.now() - pos * 1000; this.piste = null;
      }
    });
  },

  // Boutons lecture / pause / suivant sur l'écran verrouillé
  commandesVerrouillage() {
    if (!("mediaSession" in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: this.seance.titre, artist: "MindSet Coaching",
        artwork: [{ src: "icons/icon-512.png", sizes: "512x512", type: "image/png" }] });
      navigator.mediaSession.setActionHandler("play", () => this.actif() && this.reprendre());
      navigator.mediaSession.setActionHandler("pause", () => this.actif() && this.mettreEnPause());
      navigator.mediaSession.setActionHandler("nexttrack", () => this.actif() && this.passer());
    } catch (e) { /* pas grave */ }
  },

  // Petit exemple : 3 bips, début de série, puis fin de série
  testerSon() {
    if (this.modeSon() === "musique") {
      this.ouvrirCtx();
      const jouer = () => [[0.3, "bip"], [1.3, "bip"], [2.3, "bip"], [3.3, "debut"], [6.3, "fin"]].forEach(([t, n]) => this.jouerCloche(n, t));
      if (this.ctx.state === "running") jouer(); else this.ctx.resume().then(jouer).catch(() => {});
      message("3 bips → 1 cloche : début · 3 cloches : fin");
      return;
    }
    this.reglerSessionAudio();
    const a = this.essai = new Audio(URL.createObjectURL(Sons.piste([
      { type: "recup", duree: 4 }, { type: "travail", duree: 6 }])));
    a.play().catch(() => message("Le son n'a pas pu démarrer."));
    message("3 bips → 1 cloche : début · 3 cloches : fin");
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
  if (document.visibilityState !== "visible" || !Lecteur.actif()) return;
  Lecteur.garderEcranAllume();
  // Mode « avec ma musique » : l'iPhone coupe le son quand on quitte l'app, on le rallume
  if (!Lecteur.sonMaitre && Lecteur.ctx) {
    Lecteur.ctx.resume().catch(() => {});
    setTimeout(() => {
      if (Lecteur.actif() && Lecteur.ctx && Lecteur.ctx.state !== "running") message("Touche l'écran pour réactiver la cloche 🔔");
    }, 700);
  }
});

// Un appui n'importe où rallume la cloche si l'iPhone l'a coupée
document.addEventListener("click", () => {
  if (!Lecteur.actif() || Lecteur.sonMaitre || !Lecteur.ctx || Lecteur.ctx.state === "running") return;
  const ancien = Lecteur.ctx;
  Lecteur.ctx = null;
  ancien.close().catch(() => {});
  Lecteur.ouvrirCtx();
}, true);
