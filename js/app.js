/* ===========================================================
   app.js — le "cerveau" de l'app
   Chaque écran est une petite fonction qui renvoie du HTML.
   L'adresse après le # (ex: #/salle) dit quel écran afficher.
   =========================================================== */

const LIEUX = {
  salle: { nom: "Salle", emoji: "🏋️", couleur: "salle", resume: "Ton full body du jour, prêt" },
  maison: { nom: "Maison", emoji: "🏠", couleur: "maison", resume: "Séance kettlebell 30 min" },
  exterieur: { nom: "Extérieur", emoji: "🌳", couleur: "exterieur", resume: "Course à pied ou corde à sauter" },
  tractions: { nom: "Tractions", emoji: "🧗", couleur: "tractions", resume: "Barre à la maison, étape par étape" }
};

/* ---------- Petits outils ---------- */

function debutSemaine(date = new Date()) {
  const d = new Date(date);
  const jour = (d.getDay() + 6) % 7; // lundi = 0
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - jour);
  return d;
}

function salutation() {
  const h = new Date().getHours();
  if (h < 12) return "Bonjour";
  if (h < 18) return "Bon après-midi";
  return "Bonsoir";
}

// Évite qu'un texte casse l'affichage
function esc(t) {
  return String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// Fabrique une rangée de boutons à choix
// multi = plusieurs choix possibles (ex : groupes musculaires)
function puces(nom, options, choisis, multi = false) {
  const liste = Array.isArray(choisis) ? choisis : [choisis];
  return `<div class="puces" data-nom="${nom}" data-multi="${multi}">` +
    Object.entries(options).map(([val, label]) =>
      `<button type="button" class="puce ${liste.includes(val) ? "on" : ""}" data-val="${val}">${label}</button>`
    ).join("") + `</div>`;
}

// Lit les choix d'une rangée de puces
function lirePuces(nom) {
  const zone = document.querySelector(`.puces[data-nom="${nom}"]`);
  const on = [...zone.querySelectorAll(".puce.on")].map(b => b.dataset.val);
  return zone.dataset.multi === "true" ? on : on[0];
}

function message(texte) {
  setTimeout(() => afficherMessage(texte), 60);
}
function afficherMessage(texte) {
  const m = document.createElement("div");
  m.className = "toast";
  m.textContent = texte;
  document.body.appendChild(m);
  setTimeout(() => m.remove(), 2500);
}

/* ---------- Écran d'accueil ---------- */

function ecranAccueil(donnees) {
  const lundi = debutSemaine();
  const faites = donnees.seances.filter(s => new Date(s.date) >= lundi).length;
  const but = donnees.objectifs.seancesParSemaine;
  const pourcent = Math.min(100, Math.round((faites / but) * 100));

  const cartes = Object.entries(LIEUX).map(([cle, l]) => `
    <a class="lieu ${l.couleur}" href="#/${cle}">
      <span class="emoji">${l.emoji}</span>
      <span><strong>${l.nom}</strong><small>${l.resume}</small></span>
    </a>`).join("");

  const enCours = donnees.seanceEnCours ? `
    <a class="reprendre" href="#/seance">
      <span>▶️</span>
      <span><strong>Séance prête</strong><small>${esc(donnees.seanceEnCours.titre)}</small></span>
    </a>` : "";

  return {
    titre: "MindSet Coaching",
    html: `
      <p class="salut">${salutation()} ${esc(donnees.profil.prenom)} 💪</p>
      <p class="sous-titre">Où t'entraînes-tu aujourd'hui ?</p>
      ${enCours}
      <div class="lieux">${cartes}</div>

      <a class="lien-3d" href="coach.html">🧍 Tous les exercices en 3D</a>

      <h2>Cette semaine</h2>
      <div class="semaine">
        <div class="ligne">
          <span class="chiffre">${faites} / ${but}</span>
          <span class="sous-titre" style="margin:0">séances</span>
        </div>
        <div class="barre"><div style="width:${pourcent}%"></div></div>
      </div>`
  };
}

/* ---------- Écrans de choix par lieu ---------- */

function resumeSalle(jour, r) {
  const p = Generateur.planSalle(jour, r);
  const quoi = r.style === "simple" ? "exercices" : "supersets";
  return `${p.supersets.length} ${quoi} × 3 séries · ${r.travail} s effort / ${r.recup} s récup · ${p.minutes} min au total`;
}

function apercuSalle(jour, r) {
  return Generateur.planSalle(jour, r).supersets.map(s =>
    `<li><strong>${esc(GROUPES_SALLE[s.groupe].nom)}</strong><br>${s.noms.map(esc).join(" + ")}</li>`).join("");
}

function ecranSalle(d, jourChoisi) {
  const aujourdhui = Generateur.jourDuJour();
  const jour = PROGRAMME_SALLE[jourChoisi] ? jourChoisi : aujourdhui;
  const prog = PROGRAMME_SALLE[jour];
  const r = d.reglages.salle;
  const etiquette = jour === aujourdhui ? `Aujourd'hui · ${NOMS_JOURS[jour]}` : NOMS_JOURS[jour];
  const autres = Object.entries(NOMS_JOURS).map(([k, nom]) =>
    `<a class="puce ${k === jour ? "on" : ""}" href="#/salle/${k}">${nom}${k === aujourdhui ? " •" : ""}</a>`).join("");
  return {
    titre: "Salle", retour: true,
    html: `
      <div class="carte jour-salle">
        <span class="badge">${etiquette}</span>
        <p class="titre-prog">${esc(prog.nom)}</p>
        <p id="resume-circuit" class="resume">${resumeSalle(jour, r)}</p>
        <ol class="apercu" id="apercu-salle">${apercuSalle(jour, r)}</ol>
      </div>
      <button class="btn-principal salle" data-action="generer" data-lieu="salle" data-jour="${jour}">Voir ma séance</button>
      <details class="reglages" data-jour="${jour}">
        <summary>⚙️ Réglages de la séance</summary>
        <h2>Façon de travailler</h2>
        ${puces("r-style", { superset: "Supersets (2 exercices)", simple: "Séries simples (1 exercice)" }, r.style)}
        <h2>Durée totale</h2>
        ${puces("r-duree", { 30: "30 min", 45: "45 min", 60: "1 h" }, String(r.duree))}
        <h2>Temps d'effort</h2>
        ${puces("r-travail", { 30: "30 s", 40: "40 s", 45: "45 s", 60: "60 s" }, String(r.travail))}
        <h2>Temps de récup</h2>
        ${puces("r-recup", { 30: "30 s", 45: "45 s", 60: "60 s", 90: "90 s" }, String(r.recup))}
        <h2>Temps pour changer de machine</h2>
        ${puces("r-changement", { 60: "1 min", 90: "1 min 30", 120: "2 min", 180: "3 min" }, String(r.changement))}
        <h2>Son de la cloche</h2>
        ${puces("r-cloche", { musique: "🎧 Avec ma musique", verrou: "🔒 Écran verrouillé" }, r.cloche)}
        <p class="aide">🎧 Spotify continue et la cloche sonne par-dessus. Ne verrouille pas le téléphone : pendant la séance, appuie sur « 🌙 Poche » et range-le. Enlève aussi le mode silencieux.<br>
        🔒 La cloche doit sonner téléphone verrouillé, mais Spotify se coupe.</p>
        <button type="button" class="btn-secondaire" data-action="test-son">🔔 Écouter les sons</button>
        <h2>Échauffement (5 min)</h2>
        ${puces("r-echauffement", { "Vélo": "🚴 Vélo", "Tapis de course": "🏃 Tapis", "Rameur": "🚣 Rameur" }, r.echauffement)}
        <h2>Retour au calme (5 min)</h2>
        ${puces("r-calme", { "Vélo": "🚴 Vélo", "Tapis incliné": "⛰️ Tapis incliné" }, r.calme)}
      </details>
      <h2>Autre jour du programme</h2>
      <div class="puces">${autres}</div>`
  };
}

function majReglagesSalle() {
  const d = Stockage.lire();
  d.reglages.salle = {
    style: lirePuces("r-style"), cloche: lirePuces("r-cloche"), changement: Number(lirePuces("r-changement")),
    duree: Number(lirePuces("r-duree")), travail: Number(lirePuces("r-travail")), recup: Number(lirePuces("r-recup")),
    echauffement: lirePuces("r-echauffement"), calme: lirePuces("r-calme")
  };
  Stockage.ecrire(d);
  const jour = document.querySelector(".reglages").dataset.jour;
  document.getElementById("resume-circuit").textContent = resumeSalle(jour, d.reglages.salle);
  document.getElementById("apercu-salle").innerHTML = apercuSalle(jour, d.reglages.salle);
}

function ecranMaison(d) {
  const r = { ...d.reglages.maison };
  if (r.format !== "surprise" && !Generateur.FORMATS_MAISON[r.format]) r.format = "superset";
  const formats = { surprise: "🎲 Surprise" };
  Object.entries(Generateur.FORMATS_MAISON).forEach(([k, f]) => (formats[k] = f.nom));
  const descr = Object.values(Generateur.FORMATS_MAISON)
    .map(f => `<li><strong>${f.nom}</strong> : ${f.description}</li>`).join("");
  return {
    titre: "Maison", retour: true,
    html: `
      <div class="carte">
        <p>Séance de <strong>30 minutes</strong> avec ta kettlebell de <strong>${d.profil.kettlebellKg} kg</strong>.</p>
      </div>
      <h2>Format</h2>
      ${puces("format", formats, r.format)}
      <div class="carte petite"><ul>${descr}</ul></div>
      <button class="btn-principal maison" data-action="generer" data-lieu="maison">Créer ma séance</button>`
  };
}

function ecranExterieur(d) {
  const r = d.reglages.exterieur;
  return {
    titre: "Extérieur", retour: true,
    html: `
      <h2>Activité</h2>
      ${puces("activite", { course: "🏃 Course à pied", corde: "🪢 Corde à sauter" }, r.activite)}
      <h2>Niveau</h2>
      ${puces("niveau", Generateur.NIVEAUX, r.niveau)}
      <h2>Durée</h2>
      ${puces("duree", { 20: "20 min", 30: "30 min", 45: "45 min" }, String(r.duree))}
      <button class="btn-principal exterieur" data-action="generer" data-lieu="exterieur">Créer ma séance</button>`
  };
}

function ecranTractions(d) {
  const t = d.tractions;
  const n = Generateur.niveauTractions(t.max);
  const suivant = NIVEAUX_TRACTIONS.find(x => x.niveau === n.niveau + 1);
  const pct = suivant ? Math.min(100, Math.round(((t.max - n.min + 1) / (suivant.min - n.min + 1)) * 100)) : 100;
  const dernier = t.tests[t.tests.length - 1];
  let rappel;
  if (!dernier) rappel = "Fais d'abord un test : le maximum de tractions propres d'affilée, puis enregistre-le ci-dessous.";
  else {
    const jours = Math.floor((Date.now() - new Date(dernier.date)) / 86400000);
    rappel = jours >= 14 ? `Dernier test il y a ${jours} jours : refais un test aujourd'hui !`
      : `Prochain test dans ${14 - jours} jour${14 - jours > 1 ? "s" : ""}.`;
  }
  return {
    titre: "Tractions", retour: true,
    html: `
      <div class="carte">
        <span class="badge">${esc(n.nom)}</span>
        <div class="semaine" style="padding:0;background:none">
          <div class="ligne"><span class="chiffre">${t.max} traction${t.max > 1 ? "s" : ""}</span>
          <span class="sous-titre" style="margin:0">ton max</span></div>
          <div class="barre"><div style="width:${pct}%"></div></div>
        </div>
        <p style="margin-top:10px">🎯 ${esc(n.but)}</p>
      </div>
      <button class="btn-principal tractions" data-action="generer" data-lieu="tractions">Séance du jour</button>
      <h2>Test du maximum</h2>
      <div class="carte">
        <p>${rappel}</p>
        <div class="compteur">
          <button class="rond" data-action="max-moins" aria-label="Moins">−</button>
          <span id="max-test">${t.max}</span>
          <button class="rond" data-action="max-plus" aria-label="Plus">+</button>
        </div>
        <button class="btn-secondaire" data-action="max-enregistrer">Enregistrer mon test</button>
      </div>
      <div class="carte petite"><ul>
        <li>Fais <strong>3 séances par semaine</strong>, avec un jour de repos entre deux (ex. lundi, mercredi, vendredi).</li>
        <li>Les séances A, B et C tournent automatiquement.</li>
        <li>Refais un test toutes les <strong>2 semaines</strong> : ton niveau s'adapte tout seul.</li>
      </ul></div>`
  };
}

/* ---------- Écran de la séance générée ---------- */

function ecranSeance(d) {
  const s = d.seanceEnCours;
  if (!s) {
    return { titre: "Séance", retour: true, html: `<div class="carte"><p>Aucune séance prête. Choisis un lieu sur l'accueil.</p></div>` };
  }
  const lieu = LIEUX[s.lieu];

  const blocs = s.blocs.map(b => {
    if (b.type === "liste") {
      return `<div class="bloc"><h3>${esc(b.titre)}</h3><ul class="liste">${b.lignes.map(l => `<li>${esc(l)}</li>`).join("")}</ul></div>`;
    }
    if (b.type === "cardio") {
      const ill = illustration(b.machine);
      return `<div class="bloc"><h3>${esc(b.titre)}</h3>
        <div class="exo"><div class="exo-tete">${ill ? `<img class="vignette" src="${ill.photos[0]}" alt="">` : ""}<strong>${esc(b.machine)}</strong></div>
        ${ill ? `<p class="conseil">💡 ${esc(ill.etapes[0])}</p>` : ""}</div></div>`;
    }
    const exos = b.exercices.map((e, i) => {
      const detail = e.series
        ? `<span class="presc">${e.series} × ${esc(e.reps)}</span><span class="repos">⏱ ${e.repos} s de repos</span>`
        : `<span class="presc">${esc(e.prescription)}</span>`;
      const ill = illustration(e.nom);
      // Titre au début de chaque superset (ou de chaque muscle)
      const debutPaire = e.paire !== undefined && (i === 0 || b.exercices[i - 1].paire !== e.paire);
      return `${debutPaire ? `<h4 class="titre-superset">${e.paire + 1}. ${esc(e.membreNom)} <span>3 séries</span></h4>` : ""}
        <div class="exo">
          <div class="exo-tete">
            ${ill ? `<img class="vignette" src="${ill.photos[0]}" alt="">` : `<span class="num">${i + 1}</span>`}
            <strong>${esc(e.nom)}</strong>
            ${e.echangeable ? `<button class="echanger" data-action="echanger" data-index="${i}" aria-label="Changer d'exercice">🔄</button>` : ""}
          </div>
          <div class="exo-detail">${detail}</div>
          ${e.conseil ? `<p class="conseil">💡 ${esc(e.conseil)}</p>` : ""}
          ${ill ? `<details class="comment" data-exo="${esc(e.nom)}"><summary>🧍 Voir le mouvement en 3D</summary>
            <div class="zone-3d"></div>
            <div class="deux-photos"><figure><img src="${ill.photos[0]}" alt=""><figcaption>Départ</figcaption></figure>
            <figure><img src="${ill.photos[1]}" alt=""><figcaption>Arrivée</figcaption></figure></div>
            <ol class="etapes">${ill.etapes.map(x => `<li>${esc(x)}</li>`).join("")}</ol></details>` : ""}
        </div>`;
    }).join("");
    return `<div class="bloc"><h3>${esc(b.titre)}</h3>${b.description ? `<p class="descr">${esc(b.description)}</p>` : ""}${exos}</div>`;
  }).join("");

  return {
    titre: "Ta séance", retour: true, retourVers: `#/${s.lieu}`,
    html: `
      <div class="entete-seance ${lieu.couleur}">
        <span class="emoji">${lieu.emoji}</span>
        <div><strong>${esc(s.titre)}</strong><small>${esc(s.sousTitre)}</small></div>
      </div>
      ${blocs}
      <div class="actions ${["maison", "exterieur"].includes(s.lieu) ? "" : "seul"}">
        ${["maison", "exterieur"].includes(s.lieu) ? `<button class="btn-secondaire" data-action="regenerer">🎲 Autre séance</button>` : ""}
        ${s.lieu === "tractions"
          ? `<button class="btn-principal ${lieu.couleur}" data-action="fait">✅ Séance faite</button>`
          : `<button class="btn-principal ${lieu.couleur}" data-action="commencer">▶️ Commencer</button>`}
      </div>`
  };
}

function ecranHistorique(d) {
  if (!d.seances.length) {
    return { titre: "Historique", html: `<div class="carte"><div class="grand-emoji">📅</div><p>Aucune séance enregistrée pour l'instant. Termine ta première séance et elle apparaîtra ici.</p></div>` };
  }
  const liste = [...d.seances].reverse().map(s => {
    const date = new Date(s.date).toLocaleDateString("fr-CH", { weekday: "long", day: "numeric", month: "long" });
    const totalReps = (s.resultats || []).reduce((t, r) => t + r.reps.reduce((a, b) => a + b, 0), 0);
    const lieu = LIEUX[s.lieu] || { emoji: "💪" };
    const details = (s.resultats || []).map(r =>
      `<li><span>${esc(r.nom)}${r.kg ? ` · ${r.kg} kg` : ""}</span><span>${r.reps.join(" · ")}</span></li>`).join("");
    return `
      <details class="histo">
        <summary><span class="emoji">${lieu.emoji}</span>
          <span class="histo-txt"><strong>${esc(s.titre)}</strong><small>${date}${s.dureeSec ? ` · ${Math.max(1, Math.round(s.dureeSec / 60))} min` : ""}${totalReps ? ` · ${totalReps} rép.` : ""}</small></span></summary>
        ${details ? `<ul class="histo-details">${details}</ul>` : `<p class="conseil" style="margin-left:0">Séance faite ✅</p>`}
      </details>`;
  }).join("");
  return { titre: "Historique", html: `<p class="sous-titre">${d.seances.length} séance${d.seances.length > 1 ? "s" : ""} enregistrée${d.seances.length > 1 ? "s" : ""}</p>${liste}` };
}

function ecranAVenir(titre, emoji, etape, texte) {
  return {
    titre,
    html: `
      <div class="carte">
        <div class="grand-emoji">${emoji}</div>
        <span class="badge">Arrive à l'étape ${etape}</span>
        <p>${texte}</p>
      </div>`
  };
}

/* ---------- Le "routeur" : choisit l'écran selon l'adresse ---------- */

let retourVers = "#/accueil";

function afficher() {
  const donnees = Stockage.lire();
  const morceaux = (location.hash.replace("#/", "") || "accueil").split("/");
  const route = morceaux[0];

  // Le lecteur de séance gère lui-même son affichage
  if (route === "go") {
    document.getElementById("btn-retour").hidden = true;
    if (Lecteur.actif()) Lecteur.rendre();
    else if (Lecteur.seance) Lecteur.terminer();
    else if (donnees.seanceEnCours) Lecteur.demarrer(donnees.seanceEnCours);
    else location.hash = "#/accueil";
    return;
  }
  if (Lecteur.actif()) Lecteur.arreter();

  let ecran;
  if (route === "salle") ecran = ecranSalle(donnees, morceaux[1]);
  else if (route === "tractions") ecran = ecranTractions(donnees);
  else if (route === "maison") ecran = ecranMaison(donnees);
  else if (route === "exterieur") ecran = ecranExterieur(donnees);
  else if (route === "seance") ecran = ecranSeance(donnees);
  else if (route === "historique") ecran = ecranHistorique(donnees);
  else if (route === "objectifs")
    ecran = ecranAVenir("Objectifs", "🎯", 6, "Ton poids par paliers, ta régularité et tes performances en musculation, avec des courbes de progression. Puis tes photos avant / après à l'étape 7.");
  else ecran = ecranAccueil(donnees);

  document.querySelectorAll(".toast").forEach(t => t.remove());
  retourVers = ecran.retourVers || "#/accueil";
  document.getElementById("titre-page").textContent = ecran.titre;
  document.getElementById("ecran").innerHTML = ecran.html;
  document.getElementById("btn-retour").hidden = !ecran.retour;

  const onglet = ["historique", "objectifs"].includes(route) ? route : "accueil";
  document.querySelectorAll(".bottomnav a").forEach(a => a.classList.toggle("actif", a.dataset.onglet === onglet));
  window.scrollTo(0, 0);
}

/* ---------- Les actions (clics sur les boutons) ---------- */

function aujourdhuiISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function genererDepuisEcran(lieu, bouton) {
  const d = Stockage.lire();
  let seance;
  try {
    if (lieu === "salle") {
      seance = Generateur.salleJour(bouton.dataset.jour, d.reglages.salle);
    } else if (lieu === "tractions") {
      // Une nouvelle variante (A → B → C) par jour d'entraînement
      const t = d.tractions;
      if (t.dernierJour !== aujourdhuiISO()) {
        t.variante = { A: "B", B: "C", C: "A" }[t.variante] || "A";
        if (!t.dernierJour) t.variante = "A";
        t.dernierJour = aujourdhuiISO();
      }
      seance = Generateur.tractions(t.max, t.variante);
    } else if (lieu === "maison") {
      const choix = { format: lirePuces("format") };
      d.reglages.maison = choix;
      seance = Generateur.maison({ ...choix, kg: d.profil.kettlebellKg });
    } else {
      const choix = { activite: lirePuces("activite"), niveau: lirePuces("niveau"), duree: Number(lirePuces("duree")) };
      d.reglages.exterieur = choix;
      seance = Generateur.exterieur(choix);
    }
  } catch (e) {
    message(e.message);
    return;
  }
  d.seanceEnCours = { ...seance, creeLe: new Date().toISOString() };
  Stockage.ecrire(d);
  location.hash = "#/seance";
}

function seanceFaite() {
  const d = Stockage.lire();
  const s = d.seanceEnCours;
  d.seances.push({ date: new Date().toISOString(), lieu: s.lieu, titre: s.titre, sousTitre: s.sousTitre, dureeSec: 0, resultats: [] });
  d.seanceEnCours = null;
  Stockage.ecrire(d);
  location.hash = "#/historique";
  message("Bravo, séance enregistrée 💪");
}

function changerMax(delta) {
  const el = document.getElementById("max-test");
  el.textContent = Math.max(0, Math.min(50, Number(el.textContent) + delta));
}

function enregistrerMax() {
  const d = Stockage.lire();
  const max = Number(document.getElementById("max-test").textContent);
  const avant = Generateur.niveauTractions(d.tractions.max).niveau;
  d.tractions.max = max;
  d.tractions.tests.push({ date: new Date().toISOString(), max });
  Stockage.ecrire(d);
  const apres = Generateur.niveauTractions(max).niveau;
  afficher();
  message(apres > avant ? `Bravo ! Tu passes au niveau ${apres} 🎉` : `Test enregistré : ${max} traction${max > 1 ? "s" : ""} 💪`);
}

function regenerer() {
  const d = Stockage.lire();
  const s = d.seanceEnCours;
  if (!s) return;
  let nouvelle;
  if (s.lieu === "maison") nouvelle = Generateur.maison({ format: d.reglages.maison.format, kg: d.profil.kettlebellKg });
  else nouvelle = Generateur.exterieur(s.params);
  d.seanceEnCours = { ...nouvelle, creeLe: new Date().toISOString() };
  Stockage.ecrire(d);
  afficher();
  message("Nouvelle séance créée 🎲");
}

function echanger(index) {
  const d = Stockage.lire();
  const s = d.seanceEnCours;
  const ok = s.lieu === "salle" ? Generateur.echangerSalle(s, index) : Generateur.echangerMaison(s, index);
  if (!ok) { message("Pas d'autre exercice disponible pour ce muscle."); return; }
  Stockage.ecrire(d);
  const y = window.scrollY;
  afficher();
  window.scrollTo(0, y);
}

document.getElementById("ecran").addEventListener("click", ev => {
  // Clic sur une puce (bouton de choix)
  const puce = ev.target.closest("button.puce");
  if (puce) {
    const zone = puce.parentElement;
    if (zone.dataset.multi === "true") puce.classList.toggle("on");
    else {
      zone.querySelectorAll(".puce").forEach(p => p.classList.remove("on"));
      puce.classList.add("on");
    }
    if (zone.dataset.nom.startsWith("r-")) majReglagesSalle();
    return;
  }
  // Clic sur un bouton d'action
  const btn = ev.target.closest("[data-action]");
  if (!btn) return;
  const action = btn.dataset.action;
  if (action === "generer") genererDepuisEcran(btn.dataset.lieu, btn);
  else if (action === "max-moins") changerMax(-1);
  else if (action === "max-plus") changerMax(1);
  else if (action === "max-enregistrer") enregistrerMax();
  else if (action === "regenerer") regenerer();
  else if (action === "echanger") echanger(Number(btn.dataset.index));
  else if (action === "commencer") {
    // Démarré directement pendant l'appui : l'iPhone n'autorise le son qu'à ce moment-là
    Lecteur.demarrer(Stockage.lire().seanceEnCours);
    location.hash = "#/go";
  }
  else if (action === "lec-poche") Lecteur.modePoche();
  else if (action === "test-son") Lecteur.testerSon();
  else if (action === "fait") seanceFaite();
  else if (action === "lec-pause") Lecteur.basculerPause();
  else if (action === "lec-passer") Lecteur.passer();
  else if (action === "lec-reps") Lecteur.changerValeur("reps", Number(btn.dataset.delta));
  else if (action === "lec-kg") Lecteur.changerValeur("kg", Number(btn.dataset.delta));
  else if (action === "lec-quitter") {
    if (Lecteur.confirmeQuitter) { Lecteur.arreter(); Lecteur.seance = null; location.hash = "#/seance"; }
    else { Lecteur.confirmeQuitter = true; btn.textContent = "Quitter ?"; setTimeout(() => { Lecteur.confirmeQuitter = false; if (btn.isConnected) btn.textContent = "✕"; }, 3000); }
  }
  else if (action === "lec-enregistrer") { Lecteur.enregistrer(); location.hash = "#/historique"; message("Séance enregistrée 💪"); }
});

// Ouvrir « Voir le mouvement en 3D » : on y place le coach et on referme les autres
document.getElementById("ecran").addEventListener("toggle", ev => {
  const det = ev.target;
  if (!det.matches || !det.matches("details.comment") || !det.open) return;
  document.querySelectorAll("details.comment[open]").forEach(x => { if (x !== det) x.open = false; });
  Scene3D.montrer(det.querySelector(".zone-3d"), det.dataset.exo);
}, true);

// Saisie au clavier des répétitions / de la charge dans le lecteur
document.getElementById("ecran").addEventListener("input", ev => {
  if (ev.target.id === "lec-reps") Lecteur.saisir("reps", ev.target.value);
  if (ev.target.id === "lec-kg") Lecteur.saisir("kg", ev.target.value);
  if (ev.target.dataset.note) Lecteur.noter(Number(ev.target.dataset.i), ev.target.dataset.note, ev.target.value);
});

document.getElementById("btn-retour").addEventListener("click", () => {
  location.hash = retourVers;
});
window.addEventListener("hashchange", afficher);
afficher();

/* ---------- Mode hors ligne (service worker) ---------- */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(err =>
      console.warn("Service worker non enregistré :", err)
    );
  });
}
