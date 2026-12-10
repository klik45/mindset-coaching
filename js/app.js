/* ===========================================================
   app.js — le "cerveau" de l'app
   Chaque écran est une petite fonction qui renvoie du HTML.
   L'adresse après le # (ex: #/salle) dit quel écran afficher.
   =========================================================== */

const LIEUX = {
  salle: {
    nom: "Salle", emoji: "🏋️", couleur: "salle",
    resume: "Programme par groupe musculaire",
    details: [
      "Tu choisis les groupes musculaires du jour (pectoraux, dos, jambes…)",
      "L'app te propose les exercices, séries, répétitions et repos",
      "Tu notes tes charges pour suivre ta progression"
    ]
  },
  maison: {
    nom: "Maison", emoji: "🏠", couleur: "maison",
    resume: "Séance kettlebell 30 min",
    details: [
      "Séance de 30 minutes avec ta kettlebell de 16 kg",
      "Swings, goblet squats, rowing, presses…",
      "Minuteur intégré pour le travail et la récupération"
    ]
  },
  exterieur: {
    nom: "Extérieur", emoji: "🌳", couleur: "exterieur",
    resume: "Course à pied ou corde à sauter",
    details: [
      "Course en intervalles (marche / course) adaptée à ton niveau",
      "Ou séance de corde à sauter en rounds",
      "Minuteur avec signal sonore et vibration"
    ]
  }
};

/* ---------- Petits outils ---------- */

// Début de la semaine en cours (lundi 00:00)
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

/* ---------- Les écrans ---------- */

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

  return {
    titre: "MindSet Coaching",
    html: `
      <p class="salut">${salutation()} ${donnees.profil.prenom} 💪</p>
      <p class="sous-titre">Où t'entraînes-tu aujourd'hui ?</p>
      <div class="lieux">${cartes}</div>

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

function ecranLieu(cle) {
  const l = LIEUX[cle];
  return {
    titre: l.nom,
    retour: true,
    html: `
      <div class="carte">
        <div class="grand-emoji">${l.emoji}</div>
        <span class="badge">Arrive à l'étape 2</span>
        <p>Voici ce que tu pourras faire ici :</p>
        <ul>${l.details.map(d => `<li>${d}</li>`).join("")}</ul>
      </div>`
  };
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

function afficher() {
  const donnees = Stockage.lire();
  const route = (location.hash.replace("#/", "") || "accueil").split("/")[0];

  let ecran;
  if (LIEUX[route]) ecran = ecranLieu(route);
  else if (route === "historique")
    ecran = ecranAVenir("Historique", "📅", 4, "Toutes tes séances terminées s'afficheront ici, jour par jour.");
  else if (route === "objectifs")
    ecran = ecranAVenir("Objectifs", "🎯", 5, "Ton poids par paliers, ta régularité et tes performances en musculation, avec des courbes de progression.");
  else ecran = ecranAccueil(donnees);

  document.getElementById("titre-page").textContent = ecran.titre;
  document.getElementById("ecran").innerHTML = ecran.html;
  document.getElementById("btn-retour").hidden = !ecran.retour;

  // Met en couleur l'onglet actif en bas
  document.querySelectorAll(".bottomnav a").forEach(a => {
    a.classList.toggle("actif", a.dataset.onglet === (LIEUX[route] ? "accueil" : route));
  });
  window.scrollTo(0, 0);
}

document.getElementById("btn-retour").addEventListener("click", () => {
  location.hash = "#/accueil";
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
