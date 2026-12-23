/* ===========================================================
   exercices.js — le catalogue des exercices
   Pour ajouter un exercice, copie une ligne et change le texte.
   type "poly" = exercice qui fait travailler plusieurs articulations
   (squat, développé couché…) : il passe en premier dans la séance.
   type "iso"  = exercice qui cible un seul muscle (curl, élévations…).
   type "gainage" = exercice tenu en secondes.
   =========================================================== */

const GROUPES_SALLE = {
  pectoraux: {
    nom: "Pectoraux", emoji: "🫁", gros: true,
    exercices: [
      { nom: "Développé couché barre", type: "poly", conseil: "Omoplates serrées, barre qui descend au milieu de la poitrine." },
      { nom: "Développé incliné haltères", type: "poly", conseil: "Banc à 30°, descends lentement en 2 secondes." },
      { nom: "Chest press machine", type: "poly", conseil: "Dos bien collé au dossier, poignées à hauteur de poitrine." },
      { nom: "Pompes", type: "poly", conseil: "Corps gainé. Sur les genoux si besoin." },
      { nom: "Écarté à la poulie vis-à-vis", type: "iso", conseil: "Bras légèrement fléchis, serre les pectoraux en fin de mouvement." },
      { nom: "Pec deck (butterfly)", type: "iso", conseil: "Mouvement contrôlé, ne laisse pas les poids claquer." }
    ]
  },
  dos: {
    nom: "Dos", emoji: "🔙", gros: true,
    exercices: [
      { nom: "Tirage vertical poulie haute", type: "poly", conseil: "Tire la barre vers le haut de la poitrine, coudes vers le bas." },
      { nom: "Rowing barre buste penché", type: "poly", conseil: "Dos plat, tire la barre vers le nombril." },
      { nom: "Rowing haltère un bras", type: "poly", conseil: "Genou et main sur le banc, coude qui frôle le corps." },
      { nom: "Tirage horizontal poulie", type: "poly", conseil: "Poitrine sortie, ramène les coudes en arrière." },
      { nom: "Tractions assistées", type: "poly", conseil: "Machine d'assistance ou élastique, menton au-dessus de la barre." },
      { nom: "Pull-over poulie haute", type: "iso", conseil: "Bras presque tendus, descends la barre jusqu'aux cuisses." }
    ]
  },
  epaules: {
    nom: "Épaules", emoji: "🤷",
    exercices: [
      { nom: "Développé militaire haltères assis", type: "poly", conseil: "Dos collé au dossier, ne cambre pas." },
      { nom: "Shoulder press machine", type: "poly", conseil: "Poignées à hauteur des oreilles au départ." },
      { nom: "Élévations latérales haltères", type: "iso", conseil: "Monte jusqu'à l'horizontale, coudes légèrement fléchis." },
      { nom: "Oiseau (arrière d'épaule)", type: "iso", conseil: "Buste penché, ouvre les bras comme des ailes." },
      { nom: "Face pull poulie", type: "iso", conseil: "Corde vers le visage, coudes hauts." }
    ]
  },
  biceps: {
    nom: "Biceps", emoji: "💪",
    exercices: [
      { nom: "Curl barre EZ", type: "iso", conseil: "Coudes fixes le long du corps, pas d'élan." },
      { nom: "Curl haltères alterné", type: "iso", conseil: "Tourne le poignet vers l'extérieur en montant." },
      { nom: "Curl marteau", type: "iso", conseil: "Pouces vers le haut, mouvement lent." },
      { nom: "Curl pupitre machine", type: "iso", conseil: "Bras bien posés sur le pupitre, descente contrôlée." }
    ]
  },
  triceps: {
    nom: "Triceps", emoji: "🦾",
    exercices: [
      { nom: "Extension triceps poulie haute", type: "iso", conseil: "Coudes collés au corps, tends complètement les bras." },
      { nom: "Barre au front", type: "iso", conseil: "Coudes vers le plafond, descends vers le front lentement." },
      { nom: "Extension nuque haltère", type: "iso", conseil: "Haltère tenu à deux mains derrière la tête." },
      { nom: "Dips sur banc", type: "poly", conseil: "Mains sur le banc, descends jusqu'à 90° aux coudes." }
    ]
  },
  quadriceps: {
    nom: "Cuisses (avant)", emoji: "🦵", gros: true,
    exercices: [
      { nom: "Presse à cuisses", type: "poly", conseil: "Pieds largeur d'épaules, ne verrouille pas les genoux en haut." },
      { nom: "Squat barre", type: "poly", conseil: "Dos droit, descends jusqu'à cuisses parallèles au sol." },
      { nom: "Goblet squat haltère", type: "poly", conseil: "Haltère contre la poitrine, coudes entre les genoux." },
      { nom: "Fentes marchées haltères", type: "poly", conseil: "Grand pas, genou arrière qui frôle le sol." },
      { nom: "Leg extension", type: "iso", conseil: "Marque une pause d'1 seconde jambes tendues." }
    ]
  },
  ischios: {
    nom: "Fessiers / arrière cuisses", emoji: "🍑", gros: true,
    exercices: [
      { nom: "Soulevé de terre roumain", type: "poly", conseil: "Jambes presque tendues, pousse les fesses en arrière, dos plat." },
      { nom: "Hip thrust", type: "poly", conseil: "Haut du dos sur le banc, serre les fessiers en haut." },
      { nom: "Leg curl allongé", type: "iso", conseil: "Bassin collé au banc, ramène les talons vers les fesses." },
      { nom: "Abducteurs machine", type: "iso", conseil: "Ouvre les jambes lentement, garde 1 seconde." }
    ]
  },
  mollets: {
    nom: "Mollets", emoji: "🦶",
    exercices: [
      { nom: "Mollets debout machine", type: "iso", conseil: "Monte le plus haut possible, descends talons sous la marche." },
      { nom: "Mollets assis machine", type: "iso", conseil: "Mouvement complet et lent." }
    ]
  },
  abdos: {
    nom: "Abdos / gainage", emoji: "🧱",
    exercices: [
      { nom: "Planche", type: "gainage", conseil: "Corps aligné de la tête aux talons, respire normalement." },
      { nom: "Gainage latéral", type: "gainage", conseil: "Hanches hautes, fais chaque côté." },
      { nom: "Crunch à la poulie", type: "iso", conseil: "Enroule le dos, ne tire pas avec les bras." },
      { nom: "Relevé de jambes", type: "iso", conseil: "Allongé ou suspendu, monte les jambes sans élan." },
      { nom: "Pallof press", type: "iso", conseil: "Résiste à la rotation, bras tendus devant toi." }
    ]
  }
};

/* Kettlebell 16 kg + poids du corps (maison) */
const EXERCICES_MAISON = [
  { nom: "Swing kettlebell 2 mains", reps: 15, conseil: "Le mouvement part des hanches, pas des bras. Kettlebell à hauteur de poitrine." },
  { nom: "Goblet squat", reps: 12, conseil: "Kettlebell contre la poitrine, descends en gardant le dos droit." },
  { nom: "Rowing kettlebell un bras", reps: 10, conseil: "Buste penché, dos plat. 10 de chaque côté sur les tours suivants." },
  { nom: "Soulevé de terre kettlebell", reps: 12, conseil: "Kettlebell entre les pieds, pousse le sol avec les jambes." },
  { nom: "Clean & press un bras", reps: 6, conseil: "Ramène la kettlebell à l'épaule puis pousse au-dessus de la tête. Alterne les bras." },
  { nom: "Fentes arrière goblet", reps: 10, conseil: "Kettlebell contre la poitrine, alterne les jambes." },
  { nom: "Thruster kettlebell", reps: 10, conseil: "Squat puis poussée au-dessus de la tête en un seul mouvement." },
  { nom: "High pull kettlebell", reps: 12, conseil: "Tire la kettlebell jusqu'au menton, coudes hauts." },
  { nom: "Russian twist kettlebell", reps: 16, conseil: "Assis, pieds au sol si besoin, tourne le buste de chaque côté." },
  { nom: "Pompes", reps: 10, conseil: "Sur les genoux si besoin, corps gainé." },
  { nom: "Mountain climbers", reps: 20, conseil: "En position de pompe, ramène les genoux vers la poitrine." },
  { nom: "Planche", reps: 0, conseil: "Tiens la position, corps aligné." }
];

const ECHAUFFEMENT_MAISON = [
  "1 min de montées de genoux sur place",
  "1 min de rotations des bras et des épaules",
  "1 min de halos kettlebell (autour de la tête), sens alterné",
  "1 min de squats sans charge",
  "1 min de swings légers pour te mettre en route"
];

const RETOUR_CALME = [
  "Étirement des cuisses (avant et arrière), 30 s par côté",
  "Étirement des fessiers, 30 s par côté",
  "Étirement des épaules et du dos, 30 s",
  "Respiration lente : 1 min, inspire 4 s, expire 6 s"
];

const SAUTS_CORDE = [
  "Pieds joints", "Pas alterné (comme un jogging)", "Pas de boxeur (balancé d'un pied sur l'autre)",
  "Pieds joints avant / arrière", "Pieds écartés / serrés", "Montées de genoux"
];

/* ===========================================================
   PROGRAMME SALLE : un full body différent pour chaque jour
   Chaque ligne = un SUPERSET : [muscle, exercice A, exercice B]
   → les 2 exercices travaillent le même muscle, on fait 3 séries,
   puis seulement après on change de machine.
   L'exercice B se fait presque toujours à côté de la machine A.
   Selon la durée choisie, l'app prend les 2, 4 ou 6 premiers.
   (les noms doivent exister dans GROUPES_SALLE ci-dessus)
   =========================================================== */
const PROGRAMME_SALLE = {
  lundi: { nom: "Full body A", supersets: [
    ["quadriceps", "Presse à cuisses", "Goblet squat haltère"],
    ["pectoraux", "Développé couché barre", "Pompes"],
    ["dos", "Tirage vertical poulie haute", "Pull-over poulie haute"],
    ["triceps", "Extension triceps poulie haute", "Dips sur banc"],
    ["epaules", "Développé militaire haltères assis", "Élévations latérales haltères"],
    ["abdos", "Planche", "Relevé de jambes"]] },
  mardi: { nom: "Full body B", supersets: [
    ["ischios", "Hip thrust", "Soulevé de terre roumain"],
    ["dos", "Tirage horizontal poulie", "Rowing haltère un bras"],
    ["epaules", "Shoulder press machine", "Élévations latérales haltères"],
    ["biceps", "Curl barre EZ", "Curl marteau"],
    ["quadriceps", "Leg extension", "Fentes marchées haltères"],
    ["abdos", "Crunch à la poulie", "Pallof press"]] },
  mercredi: { nom: "Full body C", supersets: [
    ["quadriceps", "Leg extension", "Fentes marchées haltères"],
    ["pectoraux", "Développé incliné haltères", "Pompes"],
    ["dos", "Tractions assistées", "Rowing haltère un bras"],
    ["abdos", "Gainage latéral", "Relevé de jambes"],
    ["biceps", "Curl haltères alterné", "Curl marteau"],
    ["epaules", "Face pull poulie", "Oiseau (arrière d'épaule)"]] },
  jeudi: { nom: "Full body D", supersets: [
    ["ischios", "Leg curl allongé", "Soulevé de terre roumain"],
    ["pectoraux", "Chest press machine", "Pompes"],
    ["epaules", "Développé militaire haltères assis", "Élévations latérales haltères"],
    ["triceps", "Barre au front", "Dips sur banc"],
    ["dos", "Tirage vertical poulie haute", "Pull-over poulie haute"],
    ["abdos", "Planche", "Relevé de jambes"]] },
  vendredi: { nom: "Full body E", supersets: [
    ["quadriceps", "Squat barre", "Fentes marchées haltères"],
    ["dos", "Rowing barre buste penché", "Rowing haltère un bras"],
    ["pectoraux", "Pec deck (butterfly)", "Pompes"],
    ["biceps", "Curl pupitre machine", "Curl haltères alterné"],
    ["ischios", "Hip thrust", "Soulevé de terre roumain"],
    ["abdos", "Crunch à la poulie", "Pallof press"]] },
  weekend: { nom: "Full body week-end", supersets: [
    ["quadriceps", "Goblet squat haltère", "Fentes marchées haltères"],
    ["pectoraux", "Développé couché barre", "Pompes"],
    ["dos", "Tirage vertical poulie haute", "Pull-over poulie haute"],
    ["triceps", "Extension nuque haltère", "Dips sur banc"],
    ["epaules", "Oiseau (arrière d'épaule)", "Élévations latérales haltères"],
    ["abdos", "Planche", "Gainage latéral"]] }
};

/* Supersets à la maison : même principe, avec la kettlebell */
const MEMBRES_MAISON = {
  jambes: { nom: "Cuisses", exercices: ["Goblet squat", "Fentes arrière goblet", "Thruster kettlebell"] },
  haut: { nom: "Haut du corps", exercices: ["Pompes", "Clean & press un bras", "Rowing kettlebell un bras", "High pull kettlebell"] },
  arriere: { nom: "Fessiers / arrière cuisses", exercices: ["Swing kettlebell 2 mains", "Soulevé de terre kettlebell"] },
  abdos: { nom: "Abdos / gainage", exercices: ["Russian twist kettlebell", "Mountain climbers", "Planche"] }
};

// Exercices où il faut changer de côté à la moitié du temps (double bip)
const UN_COTE = ["Rowing haltère un bras", "Gainage latéral", "Pallof press",
  "Rowing kettlebell un bras", "Clean & press un bras"];

const NOMS_JOURS = { lundi: "Lundi", mardi: "Mardi", mercredi: "Mercredi", jeudi: "Jeudi", vendredi: "Vendredi", weekend: "Week-end" };

/* ===========================================================
   TRACTIONS à la maison : 4 niveaux selon ton maximum
   Chaque niveau a 3 séances (A, B, C) qui tournent.
   =========================================================== */
const NIVEAUX_TRACTIONS = [
  { niveau: 1, min: 0,  max: 3,  nom: "Niveau 1 · Les bases",       but: "Atteindre 4 tractions d'affilée" },
  { niveau: 2, min: 4,  max: 6,  nom: "Niveau 2 · Le volume",       but: "Atteindre 7 tractions d'affilée" },
  { niveau: 3, min: 7,  max: 10, nom: "Niveau 3 · L'endurance",     but: "Atteindre 11 tractions d'affilée" },
  { niveau: 4, min: 11, max: 99, nom: "Niveau 4 · La force",        but: "Ajouter du poids (kettlebell)" }
];

const ECHAUFFEMENT_TRACTIONS = [
  "1 min de rotations des épaules et des bras",
  "2 × 8 tractions scapulaires : bras tendus, tu serres les omoplates pour monter de quelques cm",
  "2 × 15 s de suspension active : épaules basses, loin des oreilles",
  "1 traction très facile (ou une négative) pour te mettre en route"
];
