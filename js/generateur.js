/* ===========================================================
   generateur.js — fabrique une séance selon le lieu et tes choix
   Une séance = un titre + des "blocs" (échauffement, travail,
   retour au calme). Chaque bloc contient des exercices.
   =========================================================== */

const Generateur = {

  /* ---------- Petits outils ---------- */
  hasard(liste) { return liste[Math.floor(Math.random() * liste.length)]; },
  melanger(liste) {
    const l = [...liste];
    for (let i = l.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [l[i], l[j]] = [l[j], l[i]];
    }
    return l;
  },
  mmss(secondes) {
    const m = Math.floor(secondes / 60), s = secondes % 60;
    return s ? `${m} min ${String(s).padStart(2, "0")}` : `${m} min`;
  },

  /* ---------- Réglages selon l'objectif (salle) ---------- */
  OBJECTIFS: {
    muscle: { nom: "Prise de muscle",
      poly: { series: 4, reps: "8 à 10", repos: 90 },
      iso: { series: 3, reps: "10 à 12", repos: 60 },
      gainage: { series: 3, reps: "30 à 45 s", repos: 45 } },
    force: { nom: "Force",
      poly: { series: 5, reps: "5", repos: 150 },
      iso: { series: 3, reps: "8", repos: 90 },
      gainage: { series: 3, reps: "45 s", repos: 60 } },
    seche: { nom: "Perte de poids",
      poly: { series: 3, reps: "12 à 15", repos: 60 },
      iso: { series: 3, reps: "15", repos: 45 },
      gainage: { series: 3, reps: "30 s", repos: 30 } }
  },

  prescriptionSalle(ex, objectif) {
    const r = this.OBJECTIFS[objectif][ex.type];
    return { series: r.series, reps: r.reps, repos: r.repos };
  },

  /* ===========================================================
     SALLE : groupes choisis + objectif + durée
     =========================================================== */
  salle({ groupes, objectif = "muscle", duree = 60 }) {
    if (!groupes || groupes.length === 0) throw new Error("Choisis au moins un groupe musculaire.");

    // Nombre d'exercices selon la durée (l'échauffement prend ~10 min)
    const cible = { 45: 5, 60: 6, 75: 7 }[duree] || 6;
    const total = Math.min(8, Math.max(cible, groupes.length));

    // Répartition : 1 exercice par groupe, puis on en ajoute à tour de rôle,
    // en commençant par les gros muscles (max 4 pour un gros muscle,
    // 2 pour un petit, 1 pour les mollets)
    const plafond = g => g === "mollets" ? 1 : Math.min(GROUPES_SALLE[g].exercices.length, GROUPES_SALLE[g].gros ? 4 : 2);
    const parGroupe = {};
    groupes.forEach(g => (parGroupe[g] = 1));
    let reste = total - groupes.length;
    const ordre = [...groupes.filter(g => GROUPES_SALLE[g].gros), ...groupes.filter(g => !GROUPES_SALLE[g].gros)];
    let ajout = true;
    while (reste > 0 && ajout) {
      ajout = false;
      for (const g of ordre) {
        if (reste > 0 && parGroupe[g] < plafond(g)) { parGroupe[g]++; reste--; ajout = true; }
      }
    }

    // Choix des exercices : on alterne poly / iso pour chaque groupe
    const choisis = [];
    groupes.forEach(g => {
      const dispo = GROUPES_SALLE[g].exercices;
      const poly = this.melanger(dispo.filter(e => e.type === "poly"));
      const autres = this.melanger(dispo.filter(e => e.type !== "poly"));
      const tri = [];
      while (poly.length || autres.length) {
        if (poly.length) tri.push(poly.shift());
        if (autres.length) tri.push(autres.shift());
      }
      tri.slice(0, parGroupe[g]).forEach(ex => choisis.push({ ...ex, groupe: g }));
    });

    // Ordre dans la séance : poly → iso → gainage (abdos à la fin)
    const rang = { poly: 0, iso: 1, gainage: 2 };
    choisis.sort((a, b) => rang[a.type] - rang[b.type]);

    const exercices = choisis.map(ex => ({
      nom: ex.nom, groupe: ex.groupe, type: ex.type, conseil: ex.conseil,
      ...this.prescriptionSalle(ex, objectif), echangeable: true
    }));

    const noms = groupes.map(g => GROUPES_SALLE[g].nom).join(" + ");
    return {
      lieu: "salle",
      titre: noms,
      sousTitre: `${this.OBJECTIFS[objectif].nom} · ${duree} min`,
      dureeMin: duree,
      params: { groupes, objectif, duree },
      blocs: [
        { titre: "Échauffement", type: "liste", lignes: [
          "5 min de vélo, rythme tranquille",
          "5 min de marche inclinée sur le tapis",
          "1 série légère de 12 répétitions avant chaque premier exercice d'un muscle"
        ]},
        { titre: "Exercices", type: "exercices", exercices },
        { titre: "Retour au calme", type: "liste", lignes: RETOUR_CALME }
      ]
    };
  },

  echangerSalle(seance, index) {
    const bloc = seance.blocs.find(b => b.type === "exercices");
    const actuel = bloc.exercices[index];
    const dejaLa = bloc.exercices.map(e => e.nom);
    const dispo = GROUPES_SALLE[actuel.groupe].exercices.filter(e => !dejaLa.includes(e.nom));
    if (!dispo.length) return false;
    const memeType = dispo.filter(e => e.type === actuel.type);
    const nouveau = this.hasard(memeType.length ? memeType : dispo);
    if (seance.params.reglages) {
      bloc.exercices[index] = this.exoSalle(nouveau.nom, actuel.paire, seance.params.reglages);
    } else {
      bloc.exercices[index] = {
        nom: nouveau.nom, groupe: actuel.groupe, type: nouveau.type, conseil: nouveau.conseil,
        ...this.prescriptionSalle(nouveau, seance.params.objectif), echangeable: true
      };
    }
    return true;
  },

  /* ===========================================================
     MAISON : kettlebell 16 kg, 30 min
     =========================================================== */
  FORMATS_MAISON: {
    superset: { nom: "Supersets", description: "3 supersets : 2 exercices enchaînés pour le même muscle, 3 séries de 40 s chacun, puis on passe au muscle suivant." },
    emom: { nom: "EMOM 20 min", description: "Au début de chaque minute, fais les répétitions demandées, puis récupère le reste de la minute. 4 exercices en boucle, 5 tours." },
    tabata: { nom: "Tabata kettlebell", description: "4 blocs de Tabata : 8 × (20 s d'effort / 10 s de récup), 1 min de pause entre les blocs." }
  },

  maison({ format = "surprise", kg = 16 }) {
    if (format === "surprise") format = this.hasard(Object.keys(this.FORMATS_MAISON));
    if (!this.FORMATS_MAISON[format]) format = "superset"; // ancien réglage « Circuit »
    const f = this.FORMATS_MAISON[format];
    const nb = 4;
    const pioche = this.melanger(EXERCICES_MAISON.filter(e => e.nom !== "Planche" || format !== "emom")).slice(0, nb);

    let intervalles, exercices;
    if (format === "superset") {
      intervalles = { travail: 40, enchaine: 10, repos: 40, series: 3, changement: 45, mode: "superset" };
      const membres = this.melanger(["jambes", "haut", this.hasard(["arriere", "abdos"])]);
      exercices = membres.flatMap((m, paire) =>
        this.melanger(MEMBRES_MAISON[m].exercices).slice(0, 2).map(nom => this.exoMaison(nom, m, paire)));
    } else if (format === "emom") {
      intervalles = { minute: 60, tours: 5, mode: "emom" };
      exercices = pioche.map(e => ({ nom: e.nom, conseil: e.conseil,
        prescription: e.reps ? `${e.reps} répétitions` : "30 s", echangeable: true }));
    } else {
      intervalles = { travail: 20, repos: 10, tours: 8, reposEntreBlocs: 60, mode: "tabata" };
      exercices = pioche.map(e => ({ nom: e.nom, conseil: e.conseil, prescription: "8 × 20 s / 10 s", echangeable: true, noterReps: e.nom !== "Planche" }));
    }

    return {
      lieu: "maison",
      titre: `${f.nom} · ${kg} kg`,
      sousTitre: "Environ 30 min",
      dureeMin: 30,
      params: { format, kg },
      blocs: [
        { titre: "Échauffement · 5 min", type: "liste", dureeSec: 300, lignes: ECHAUFFEMENT_MAISON },
        { titre: f.nom, type: "exercices", description: f.description, intervalles, exercices },
        { titre: "Retour au calme · 3 min", type: "liste", dureeSec: 180, lignes: RETOUR_CALME }
      ]
    };
  },

  exoMaison(nom, membre, paire) {
    const e = EXERCICES_MAISON.find(x => x.nom === nom);
    if (!e) throw new Error("Exercice inconnu à la maison : " + nom);
    return { nom, conseil: e.conseil, paire, membre, membreNom: MEMBRES_MAISON[membre].nom,
      prescription: "3 × 40 s", echangeable: true, noterReps: nom !== "Planche", unCote: UN_COTE.includes(nom) };
  },

  echangerMaison(seance, index) {
    const bloc = seance.blocs.find(b => b.type === "exercices");
    const dejaLa = bloc.exercices.map(e => e.nom);
    if (seance.params.format === "superset") {
      const a = bloc.exercices[index];
      const choix = MEMBRES_MAISON[a.membre].exercices.filter(n => !dejaLa.includes(n));
      if (!choix.length) return false;
      bloc.exercices[index] = this.exoMaison(this.hasard(choix), a.membre, a.paire);
      return true;
    }
    const dispo = EXERCICES_MAISON.filter(e => !dejaLa.includes(e.nom) &&
      !(e.nom === "Planche" && seance.params.format === "emom"));
    if (!dispo.length) return false;
    const n = this.hasard(dispo);
    const format = seance.params.format;
    const prescription = format === "circuit" ? "40 s"
      : format === "emom" ? (n.reps ? `${n.reps} répétitions` : "30 s")
      : "8 × 20 s / 10 s";
    bloc.exercices[index] = { nom: n.nom, conseil: n.conseil, prescription, echangeable: true, noterReps: format !== "emom" && n.nom !== "Planche" };
    return true;
  },

  /* ===========================================================
     EXTÉRIEUR : course à pied ou corde à sauter
     =========================================================== */
  NIVEAUX: { debutant: "Débutant", intermediaire: "Intermédiaire", confirme: "Confirmé" },

  exterieur({ activite = "course", niveau = "debutant", duree = 30 }) {
    return activite === "corde" ? this.corde(niveau, duree) : this.course(niveau, duree);
  },

  course(niveau, duree) {
    const echauf = 5 * 60, calme = 5 * 60;
    const dispo = duree * 60 - echauf - calme;
    const reglage = {
      debutant: { travail: 60, repos: 120, mot: "course légère", recup: "marche rapide" },
      intermediaire: { travail: 180, repos: 90, mot: "course", recup: "marche" },
      confirme: { travail: 300, repos: 60, mot: "course soutenue", recup: "trot léger" }
    }[niveau];
    const tours = Math.max(2, Math.floor(dispo / (reglage.travail + reglage.repos)));

    return {
      lieu: "exterieur",
      titre: "Course à pied en intervalles",
      sousTitre: `${this.NIVEAUX[niveau]} · ${duree} min`,
      dureeMin: duree,
      params: { activite: "course", niveau, duree },
      blocs: [
        { titre: "Échauffement · 5 min", type: "liste", dureeSec: 300, lignes: [
          "5 min de marche rapide, en accélérant progressivement",
          "Quelques rotations des chevilles et des hanches"
        ]},
        { titre: "Intervalles", type: "exercices",
          description: `${tours} fois : ${this.mmss(reglage.travail)} de ${reglage.mot}, puis ${this.mmss(reglage.repos)} de ${reglage.recup}.`,
          intervalles: { travail: reglage.travail, repos: reglage.repos, tours, mode: "alterne" },
          exercices: [
            { nom: `${reglage.mot[0].toUpperCase()}${reglage.mot.slice(1)}`, prescription: this.mmss(reglage.travail),
              conseil: "Tu dois pouvoir parler en phrases courtes. Si tu es essoufflé, ralentis." },
            { nom: `${reglage.recup[0].toUpperCase()}${reglage.recup.slice(1)}`, prescription: this.mmss(reglage.repos),
              conseil: "Récupère activement, ne t'arrête pas complètement." }
          ]
        },
        { titre: "Retour au calme · 5 min", type: "liste", dureeSec: 300, lignes: [
          "5 min de marche tranquille", ...RETOUR_CALME.slice(0, 2)
        ]}
      ]
    };
  },

  corde(niveau, duree) {
    const echauf = 3 * 60, calme = 3 * 60;
    const dispo = duree * 60 - echauf - calme;
    const reglage = {
      debutant: { travail: 30, repos: 30 },
      intermediaire: { travail: 45, repos: 30 },
      confirme: { travail: 60, repos: 30 }
    }[niveau];
    const tours = Math.max(4, Math.floor(dispo / (reglage.travail + reglage.repos)));
    const sauts = this.melanger(SAUTS_CORDE).slice(0, Math.min(4, SAUTS_CORDE.length));

    return {
      lieu: "exterieur",
      titre: "Corde à sauter",
      sousTitre: `${this.NIVEAUX[niveau]} · ${duree} min`,
      dureeMin: duree,
      params: { activite: "corde", niveau, duree },
      blocs: [
        { titre: "Échauffement · 3 min", type: "liste", dureeSec: 180, lignes: [
          "1 min de petits sauts sur place sans corde",
          "1 min de rotations des poignets, chevilles et épaules",
          "1 min de corde très tranquille"
        ]},
        { titre: "Rounds", type: "exercices",
          description: `${tours} rounds : ${reglage.travail} s de corde, ${reglage.repos} s de récup. Change de type de saut à chaque round.`,
          intervalles: { travail: reglage.travail, repos: reglage.repos, tours, mode: "rounds" },
          exercices: sauts.map(s => ({ nom: s, prescription: `${reglage.travail} s`,
            conseil: "Sauts bas, sur l'avant du pied. Les poignets font tourner la corde, pas les bras." }))
        },
        { titre: "Retour au calme · 3 min", type: "liste", dureeSec: 180, lignes: [
          "Étirement des mollets, 30 s par côté", ...RETOUR_CALME.slice(2)
        ]}
      ]
    };
  }
};

/* ===========================================================
   Ajouts : programme salle du jour + progression tractions
   =========================================================== */
Generateur.OBJECTIFS.fullbody = { nom: "Full body",
  poly: { series: 3, reps: "10", repos: 75 },
  iso: { series: 3, reps: "12", repos: 60 },
  gainage: { series: 3, reps: "30 à 45 s", repos: 45 } };

Object.assign(Generateur, {

  // Retrouve un exercice (et son groupe) dans le catalogue par son nom
  trouverExercice(nom) {
    for (const [g, groupe] of Object.entries(GROUPES_SALLE)) {
      const ex = groupe.exercices.find(e => e.nom === nom);
      if (ex) return { ...ex, groupe: g };
    }
    throw new Error("Exercice inconnu dans le catalogue : " + nom);
  },

  // Clé du jour d'aujourd'hui : lundi … vendredi, ou weekend
  jourDuJour(date = new Date()) {
    return ["weekend", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "weekend"][date.getDay()];
  },

  /* ---------- SALLE : full body du jour, en supersets chronométrés ---------- */
  // r = réglages : style (superset / simple), duree (min), travail (s), recup (s),
  //     changement (s, pour changer de machine), echauffement, calme
  SERIES: 3,
  ENCHAINE: 15, // secondes pour passer de l'exercice A à l'exercice B

  exoSalle(nom, paire, r) {
    const ex = this.trouverExercice(nom);
    const gainage = ex.type === "gainage";
    return { nom: ex.nom, groupe: ex.groupe, type: ex.type, conseil: ex.conseil,
      paire, membreNom: GROUPES_SALLE[ex.groupe].nom,
      prescription: `${this.SERIES} × ${r.travail} s${gainage ? " de maintien" : ""}`,
      echangeable: true, unCote: UN_COTE.includes(ex.nom), noterReps: !gainage,
      noterKg: !gainage && !["Pompes", "Tractions assistées", "Dips sur banc", "Relevé de jambes"].includes(ex.nom) };
  },

  // Combien de muscles tiennent dans la durée choisie, et le temps réel
  planSalle(jour, r) {
    const tous = PROGRAMME_SALLE[jour].supersets;
    const simple = r.style === "simple";
    const serie = simple ? r.travail : 2 * r.travail + this.ENCHAINE;
    const bloc = this.SERIES * serie + (this.SERIES - 1) * r.recup + r.changement;
    const dispo = (r.duree - 10) * 60 - r.changement; // 10 min = échauffement + retour au calme
    const nb = Math.min(tous.length, Math.max(1, Math.floor(dispo / bloc)));
    return {
      supersets: tous.slice(0, nb).map(([g, a, b]) => ({ groupe: g, noms: simple ? [a] : [a, b] })),
      minutes: Math.round((600 + r.changement + nb * bloc) / 60)
    };
  },

  salleJour(jour, r) {
    const prog = PROGRAMME_SALLE[jour];
    const plan = this.planSalle(jour, r);
    const nb = plan.supersets.length;
    const simple = r.style === "simple";
    const exercices = plan.supersets.flatMap((s, paire) => s.noms.map(nom => this.exoSalle(nom, paire, r)));
    return {
      lieu: "salle",
      titre: prog.nom,
      sousTitre: `${NOMS_JOURS[jour]} · ${nb} ${simple ? "exercices" : "supersets"} · ${plan.minutes} min`,
      dureeMin: plan.minutes,
      params: { jour, objectif: "fullbody", reglages: r },
      blocs: [
        { titre: `Échauffement · 5 min de ${r.echauffement.toLowerCase()}`, type: "cardio", machine: r.echauffement, dureeSec: 300 },
        { titre: simple ? "Séries" : "Supersets", type: "exercices",
          description: simple
            ? `3 séries de ${r.travail} s sur chaque exercice, ${r.recup} s de récup entre les séries, puis ${r.changement} s pour changer de machine.`
            : `Pour chaque muscle : exercice A, puis B juste après, ${r.recup} s de récup. 3 fois. Ensuite, ${r.changement} s pour changer de machine.`,
          intervalles: { travail: r.travail, enchaine: this.ENCHAINE, repos: r.recup, series: this.SERIES, changement: r.changement, mode: "superset" },
          exercices },
        { titre: `Retour au calme · 5 min de ${r.calme.toLowerCase()}`, type: "cardio", machine: r.calme, dureeSec: 300 }
      ]
    };
  },

  /* ---------- TRACTIONS : séance selon ton max ---------- */
  niveauTractions(max) {
    return NIVEAUX_TRACTIONS.find(n => max >= n.min && max <= n.max) || NIVEAUX_TRACTIONS[0];
  },

  tractions(max, variante = "A") {
    const n = this.niveauTractions(max);
    const m = Math.max(1, max);
    const ex = (nom, prescription, repos, conseil) => ({ nom, prescription: `${prescription}${repos ? ` · ⏱ ${repos} s de repos` : ""}`, conseil });
    const rowing = ex("Rowing kettlebell un bras", "3 × 10 par bras", 60, "Renforce le dos pour t'aider à monter. Dos plat, coude près du corps.");
    const negative = s => ex("Négatives", `${s}`, 90, "Monte en haut avec un petit saut ou une chaise, puis descends le plus lentement possible.");

    let titre, description, exercices;
    if (n.niveau === 1) {
      if (variante === "A") {
        titre = "Séance A · Tractions simples";
        description = "Peu de répétitions, beaucoup de séries : on apprend le mouvement parfait.";
        exercices = [
          ex("Tractions", `6 séries de ${m >= 3 ? 2 : 1}`, 90, "Menton au-dessus de la barre, descente contrôlée. Arrête la série avant d'être à fond."),
          negative("4 négatives de 5 s"),
          rowing
        ];
      } else if (variante === "B") {
        titre = "Séance B · Négatives";
        description = "La descente lente est la meilleure façon de progresser quand on fait peu de tractions.";
        exercices = [
          negative("5 négatives de 5 s"),
          ex("Suspension", "3 × le plus longtemps possible", 60, "Épaules basses, corps gainé. Note ton temps."),
          ex("Tractions", `2 séries de ${m}`, 120, "Ton maximum propre, sans balancer."),
          rowing
        ];
      } else {
        titre = "Séance C · Maintiens";
        description = "Tenir une position renforce les muscles là où c'est le plus dur.";
        exercices = [
          ex("Maintien en haut", "4 × 10 s", 60, "Menton au-dessus de la barre, tiens. Monte avec un saut si besoin."),
          ex("Maintien à mi-hauteur", "4 × 10 s", 60, "Coudes à 90°, tiens sans bouger."),
          ex("Tractions", `3 séries de ${m >= 3 ? 2 : 1}`, 90, "Le plus propre possible."),
          rowing
        ];
      }
    } else if (n.niveau === 2) {
      if (variante === "A") {
        titre = "Séance A · Volume";
        description = "On accumule des tractions sans aller à l'échec.";
        exercices = [ex("Tractions", `6 séries de ${m - 2}`, 90, "Garde 2 tractions « en réserve » à chaque série."),
          negative("3 négatives de 6 s"), rowing];
      } else if (variante === "B") {
        titre = "Séance B · Échelles";
        description = "1 traction, repos 30 s, 2 tractions, repos 30 s, 3 tractions. Repos 2 min, puis recommence.";
        exercices = [ex("Échelle 1-2-3", "3 échelles", 120, "Si la dernière marche est trop dure, arrête l'échelle à 2."),
          ex("Suspension", "2 × le plus longtemps possible", 60, "Note ton temps."), rowing];
      } else {
        titre = "Séance C · Prises variées";
        description = "On change la prise pour renforcer tous les muscles qui tirent.";
        exercices = [ex("Tractions prise serrée paumes vers toi", `4 séries de ${m - 2}`, 90, "Mains écartées de la largeur des épaules."),
          ex("Tractions prise large", `3 séries de ${Math.max(1, m - 3)}`, 90, "Poitrine vers la barre."),
          negative("3 négatives de 6 s"), rowing];
      }
    } else if (n.niveau === 3) {
      if (variante === "A") {
        titre = "Séance A · Volume";
        description = "Beaucoup de tractions propres, sans aller à l'échec.";
        exercices = [ex("Tractions", `5 séries de ${m - 3}`, 90, "Garde 3 tractions « en réserve »."), rowing];
      } else if (variante === "B") {
        titre = "Séance B · Pyramide";
        description = "1, 2, 3, 4, 3, 2, 1 tractions, avec 45 s de repos entre chaque palier.";
        exercices = [ex("Pyramide 1-2-3-4-3-2-1", "1 pyramide", 45, "Monte jusqu'à 5 au sommet quand ça devient facile."),
          ex("Suspension", "2 × le plus longtemps possible", 60, "")];
      } else {
        titre = "Séance C · Total de 30";
        description = "Fais 30 tractions au total, en autant de séries qu'il faut.";
        exercices = [ex("Tractions", "30 au total", 60, "Note le nombre de séries : il doit baisser au fil des semaines."), rowing];
      }
    } else {
      if (variante === "A") {
        titre = "Séance A · Lestée";
        description = "Tu ajoutes ta kettlebell de 16 kg, accrochée à une ceinture ou serrée entre les pieds.";
        exercices = [ex("Tractions avec kettlebell", "5 × 3", 150, "Mouvement strict, sans élan."),
          ex("Tractions sans poids", `2 séries de ${m - 4}`, 90, "")];
      } else if (variante === "B") {
        titre = "Séance B · Volume";
        description = "Le volume entretient l'endurance.";
        exercices = [ex("Tractions", `5 séries de ${m - 4}`, 90, "Alterne prise large et serrée.")];
      } else {
        titre = "Séance C · Total de 50";
        description = "50 tractions au total, en le moins de séries possible.";
        exercices = [ex("Tractions", "50 au total", 60, "Note ton nombre de séries.")];
      }
    }

    return {
      lieu: "tractions",
      titre,
      sousTitre: `${n.nom} · environ 20 min`,
      dureeMin: 20,
      params: { max, variante },
      blocs: [
        { titre: "Échauffement · 4 min", type: "liste", lignes: ECHAUFFEMENT_TRACTIONS },
        { titre: "Travail", type: "exercices", description, exercices },
        { titre: "Retour au calme", type: "liste", lignes: ["Étirement des dorsaux : suspends-toi 20 s, détendu", "Étirement des biceps contre un mur, 30 s par bras"] }
      ]
    };
  }
});
