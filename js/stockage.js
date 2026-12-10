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
      seances: [] // l'historique des séances (rempli à l'étape 4)
    };
  },

  lire() {
    try {
      const texte = localStorage.getItem(this.CLE);
      if (!texte) return this.parDefaut();
      return Object.assign(this.parDefaut(), JSON.parse(texte));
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
