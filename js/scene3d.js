/* ===========================================================
   scene3d.js — place le coach 3D dans les écrans de l'app
   Une seule scène 3D pour toute l'app (plus léger pour le téléphone) :
   on la déplace là où il faut. Si la 3D ne marche pas sur
   l'appareil, la photo reste affichée à la place.
   =========================================================== */
const MUSCLES_FR = {
  pectoraux: "Pectoraux", dorsaux: "Dorsaux", epaules: "Épaules", biceps: "Biceps", triceps: "Triceps",
  avantbras: "Avant-bras", abdos: "Abdos", obliques: "Obliques", lombaires: "Lombaires", trapezes: "Trapèzes",
  fessiers: "Fessiers", quadriceps: "Quadriceps", ischios: "Ischios", mollets: "Mollets"
};

const Scene3D = {
  module: null, coach: null, boite: null, enPanne: false, exo: null,

  // Charge le moteur 3D une seule fois, la première fois qu'on en a besoin
  charger() {
    if (!this.module) this.module = import("./coach3d.js").catch(e => { this.module = null; throw e; });
    return this.module;
  },

  // zone = l'élément (contenant déjà la photo) où afficher le coach
  async montrer(zone, nom) {
    if (!zone || this.enPanne) return;
    try {
      const m = await this.charger();
      if (!zone.isConnected || !m.aUneAnimation(nom)) return;
      if (!this.boite) {
        this.boite = document.createElement("div");
        this.boite.className = "boite-3d";
        this.boite.innerHTML = `<div class="toile-3d"></div><div class="muscles-3d"></div>`;
      }
      // La photo cachée d'une zone précédente réapparaît
      const ancienne = this.boite.parentElement;
      if (ancienne && ancienne !== zone) ancienne.classList.remove("en-3d");
      zone.appendChild(this.boite);
      zone.classList.add("en-3d");
      if (!this.coach) this.coach = new m.Coach3D(this.boite.firstChild);
      if (this.exo !== nom) {
        this.coach.jouer(nom);
        this.exo = nom;
        const mu = m.musclesDe(nom);
        this.boite.lastChild.innerHTML =
          mu.principaux.map(x => `<span><i style="background:#e3283a"></i>${MUSCLES_FR[x]}</span>`).join("") +
          mu.secondaires.map(x => `<span><i style="background:#f2a0a8"></i>${MUSCLES_FR[x]}</span>`).join("");
      } else { this.coach.ajusterTaille(); this.coach.cadrer(); }
    } catch (e) {
      console.warn("3D indisponible, on garde les photos.", e);
      zone.classList.remove("en-3d");
      if (this.module) this.enPanne = true;
      if (this.boite) this.boite.remove();
    }
  }
};
