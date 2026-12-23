/* ===========================================================
   stockage.js — enregistre les données DANS le téléphone
   (dans le navigateur, via "localStorage").
   Rien n'est envoyé sur Internet.
   =========================================================== */
const Stockage = {
  CLE: "mindset-coaching-donnees",

  // Données de départ si l'app est ouverte pour la première fois
  parDefaut() {
    return {
      version: 1,
      profil: { prenom: "Malik", kettlebellKg: 16 },
      objectifs: { seancesParSemaine: 3 },
      // Tes derniers choix sur chaque écran (pour ne pas tout refaire)
      reglages: {
        salle: { style: "superset", duree: 45, travail: 45, recup: 45, changement: 90, cloche: "musique", echauffement: "Vélo", calme: "Tapis incliné" },
        maison: { format: "surprise" },
        exterieur: { activite: "course", niveau: "debutant", duree: 30 }
      },
      // Progression tractions (barre à la maison)
      tractions: { max: 2, tests: [], variante: null, dernierJour: null },
      charges: {},   // dernière charge utilisée par exercice (kg)
      dernier: {},   // dernières répétitions par exercice
      seanceEnCours: null, // la séance créée, prête à démarrer
      seances: [] // l'historique des séances (rempli à l'étape 5)
    };
  },

  lire() {
    try {
      const texte = localStorage.getItem(this.CLE);
      if (!texte) return this.parDefaut();
      const base = this.parDefaut();
      const lu = JSON.parse(texte);
      const donnees = Object.assign(base, lu);
      const defR = this.parDefaut().reglages, luR = lu.reglages || {};
      donnees.reglages = {};
      for (const k of Object.keys(defR)) donnees.reglages[k] = Object.assign(defR[k], luR[k] || {});
      if (donnees.reglages.salle.recup < 30) donnees.reglages.salle.recup = 30; // choix 15 / 20 s supprimés
      donnees.tractions = Object.assign(this.parDefaut().tractions, lu.tractions || {});
      return donnees;
    } catch (e) {
      console.warn("Lecture impossible, valeurs par défaut utilisées.", e);
      return this.parDefaut();
    }
  },

  ecrire(donnees) {
    try {
      localStorage.setItem(this.CLE, JSON.stringify(donnees));
      return true;
    } catch (e) {
      console.warn("Enregistrement impossible.", e);
      return false;
    }
  }
};
