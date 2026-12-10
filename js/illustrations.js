/* ===========================================================
   illustrations.js — photos et consignes de posture
   img   = dossier des 2 photos dans images/exos/ (0 = départ, 1 = arrivée)
           Photos : Free Exercise DB (github.com/yuhonas/free-exercise-db),
           publiée dans le domaine public (licence Unlicense).
   etapes = comment faire l'exercice correctement, en 3 points
   =========================================================== */
const ILLUSTRATIONS = {
  /* ----- Pectoraux ----- */
  "Développé couché barre": { img: "Barbell_Bench_Press_-_Medium_Grip", etapes: [
    "Allongé, pieds bien à plat au sol, yeux sous la barre. Mains un peu plus larges que les épaules.",
    "Descends la barre jusqu'au milieu de la poitrine en inspirant, puis pousse en soufflant.",
    "Omoplates serrées et fesses collées au banc pendant tout le mouvement."] },
  "Développé incliné haltères": { img: "Incline_Dumbbell_Press", etapes: [
    "Banc incliné à 30°, un haltère dans chaque main à hauteur de poitrine.",
    "Pousse les haltères vers le haut jusqu'à bras presque tendus.",
    "Redescends lentement, coudes à environ 45° du corps (pas collés, pas à l'horizontale)."] },
  "Chest press machine": { img: "Leverage_Chest_Press", etapes: [
    "Règle le siège pour avoir les poignées à hauteur du milieu de la poitrine.",
    "Pousse devant toi sans verrouiller les coudes à la fin.",
    "Reviens lentement, dos et tête collés au dossier."] },
  "Pompes": { img: "Pushups", etapes: [
    "Mains un peu plus larges que les épaules, corps droit de la tête aux talons.",
    "Descends la poitrine près du sol, coudes à 45° du corps.",
    "Pousse en gardant le ventre serré. Sur les genoux si c'est trop dur."] },
  "Écarté à la poulie vis-à-vis": { img: "Cable_Crossover", etapes: [
    "Debout entre les deux poulies hautes, un pas en avant, buste légèrement penché.",
    "Bras légèrement fléchis, ramène les mains l'une vers l'autre devant toi.",
    "Serre les pectoraux 1 seconde, puis ouvre lentement."] },
  "Pec deck (butterfly)": { img: "Butterfly", etapes: [
    "Assis, dos collé au dossier, avant-bras ou mains sur les poignées.",
    "Ramène les bras devant toi en serrant la poitrine.",
    "Ouvre lentement sans laisser les poids claquer."] },

  /* ----- Dos ----- */
  "Tirage vertical poulie haute": { img: "Wide-Grip_Lat_Pulldown", etapes: [
    "Assis, cuisses bloquées, mains plus larges que les épaules sur la barre.",
    "Tire la barre vers le haut de la poitrine en descendant les coudes.",
    "Buste légèrement en arrière, remonte lentement bras tendus."] },
  "Rowing barre buste penché": { img: "Bent_Over_Barbell_Row", etapes: [
    "Genoux fléchis, buste penché à 45°, dos bien plat.",
    "Tire la barre vers le nombril en serrant les omoplates.",
    "Redescends lentement sans arrondir le dos."] },
  "Rowing haltère un bras": { img: "One-Arm_Dumbbell_Row", etapes: [
    "Une main et un genou sur le banc, dos plat parallèle au sol.",
    "Tire l'haltère vers la hanche, coude près du corps.",
    "Redescends bras tendu. Change de côté à mi-temps."] },
  "Tirage horizontal poulie": { img: "Seated_Cable_Rows", etapes: [
    "Assis, pieds sur les cales, genoux légèrement fléchis, dos droit.",
    "Tire la poignée vers le ventre en ramenant les coudes en arrière.",
    "Poitrine sortie, ne te balance pas d'avant en arrière."] },
  "Tractions assistées": { img: "Band_Assisted_Pull-Up", etapes: [
    "Genoux sur la plateforme de la machine (ou pied dans l'élastique).",
    "Tire jusqu'à avoir le menton au-dessus de la barre.",
    "Redescends lentement jusqu'à bras tendus."] },
  "Pull-over poulie haute": { img: "Straight-Arm_Pulldown", etapes: [
    "Debout face à la poulie haute, bras tendus, buste légèrement penché.",
    "Descends la barre jusqu'aux cuisses en gardant les bras presque tendus.",
    "Remonte lentement à hauteur des yeux."] },

  /* ----- Épaules ----- */
  "Développé militaire haltères assis": { img: "Seated_Dumbbell_Press", etapes: [
    "Assis, dos collé au dossier, haltères à hauteur des oreilles.",
    "Pousse au-dessus de la tête sans cogner les haltères.",
    "Redescends lentement, sans cambrer le bas du dos."] },
  "Shoulder press machine": { img: "Machine_Shoulder_Military_Press", etapes: [
    "Règle le siège : poignées à hauteur des épaules.",
    "Pousse vers le haut sans verrouiller les coudes.",
    "Dos collé au dossier pendant tout le mouvement."] },
  "Élévations latérales haltères": { img: "Side_Lateral_Raise", etapes: [
    "Debout, haltères le long du corps, coudes légèrement fléchis.",
    "Monte les bras sur les côtés jusqu'à l'horizontale.",
    "Redescends lentement. Pas d'élan avec le dos."] },
  "Oiseau (arrière d'épaule)": { img: "Reverse_Flyes", etapes: [
    "Buste penché presque à l'horizontale, dos plat, haltères sous la poitrine.",
    "Ouvre les bras sur les côtés comme des ailes.",
    "Serre les omoplates en haut, redescends lentement."] },
  "Face pull poulie": { img: "Face_Pull", etapes: [
    "Poulie à hauteur du visage, corde tenue à deux mains.",
    "Tire la corde vers ton front en écartant les mains, coudes hauts.",
    "Tiens 1 seconde, puis reviens lentement."] },

  /* ----- Biceps ----- */
  "Curl barre EZ": { img: "EZ-Bar_Curl", etapes: [
    "Debout, barre EZ tenue paumes vers le haut, coudes le long du corps.",
    "Monte la barre en pliant les coudes, sans bouger le haut des bras.",
    "Redescends lentement jusqu'à bras tendus."] },
  "Curl haltères alterné": { img: "Dumbbell_Alternate_Bicep_Curl", etapes: [
    "Debout, haltères le long du corps.",
    "Monte un bras en tournant la paume vers le haut.",
    "Redescends lentement, puis l'autre bras."] },
  "Curl marteau": { img: "Hammer_Curls", etapes: [
    "Debout, haltères tenus pouces vers le haut.",
    "Monte en pliant les coudes, sans tourner les poignets.",
    "Coudes fixes, redescends lentement."] },
  "Curl pupitre machine": { img: "Machine_Preacher_Curls", etapes: [
    "Bras posés à plat sur le pupitre, aisselles contre le bord.",
    "Monte les poignées en pliant les coudes.",
    "Redescends lentement presque jusqu'à bras tendus."] },

  /* ----- Triceps ----- */
  "Extension triceps poulie haute": { img: "Triceps_Pushdown", etapes: [
    "Debout face à la poulie haute, coudes collés aux côtes.",
    "Pousse la barre vers le bas jusqu'à bras tendus.",
    "Remonte jusqu'à 90° sans décoller les coudes."] },
  "Barre au front": { img: "EZ-Bar_Skullcrusher", etapes: [
    "Allongé sur le banc, barre au-dessus de la poitrine, bras tendus.",
    "Plie les coudes pour descendre la barre vers le front.",
    "Coudes pointés vers le plafond, remonte en tendant les bras."] },
  "Extension nuque haltère": { img: "Overhead_Triceps", etapes: [
    "Assis ou debout, un haltère tenu à deux mains au-dessus de la tête.",
    "Descends l'haltère derrière la nuque en pliant les coudes.",
    "Remonte en gardant les coudes près de la tête."] },
  "Dips sur banc": { img: "Bench_Dips", etapes: [
    "Mains sur le bord du banc derrière toi, jambes devant.",
    "Descends en pliant les coudes jusqu'à 90°.",
    "Remonte en poussant. Jambes pliées pour faciliter."] },

  /* ----- Cuisses ----- */
  "Presse à cuisses": { img: "Leg_Press", etapes: [
    "Dos et fesses collés au dossier, pieds largeur d'épaules sur la plateforme.",
    "Descends jusqu'à genoux à 90°, sans décoller les fesses.",
    "Pousse sans verrouiller complètement les genoux."] },
  "Squat barre": { img: "Barbell_Squat", etapes: [
    "Barre sur le haut du dos, pieds largeur d'épaules, pointes légèrement ouvertes.",
    "Descends les fesses en arrière jusqu'à cuisses parallèles au sol.",
    "Dos droit, genoux dans l'axe des pieds, remonte en poussant le sol."] },
  "Goblet squat haltère": { img: "Goblet_Squat", etapes: [
    "Haltère tenu contre la poitrine, pieds un peu plus larges que les épaules.",
    "Descends entre tes jambes, poitrine haute, dos droit.",
    "Pousse les genoux vers l'extérieur avec les coudes, remonte."] },
  "Fentes marchées haltères": { img: "Bodyweight_Walking_Lunge", etapes: [
    "Debout, un haltère dans chaque main.",
    "Fais un grand pas en avant et descends le genou arrière près du sol.",
    "Buste droit, pousse sur la jambe avant et enchaîne avec l'autre jambe."] },
  "Leg extension": { img: "Leg_Extensions", etapes: [
    "Assis, dos collé, boudin posé sur le bas des tibias.",
    "Tends les jambes et tiens 1 seconde.",
    "Redescends lentement."] },

  /* ----- Fessiers / arrière cuisses ----- */
  "Soulevé de terre roumain": { img: "Romanian_Deadlift", etapes: [
    "Debout, barre ou haltères contre les cuisses, genoux légèrement fléchis.",
    "Pousse les fesses en arrière et descends la charge le long des jambes.",
    "Dos parfaitement plat, remonte en serrant les fessiers."] },
  "Hip thrust": { img: "Barbell_Hip_Thrust", etapes: [
    "Haut du dos sur le banc, barre sur les hanches (avec mousse), pieds à plat.",
    "Monte les hanches jusqu'à avoir le corps droit des épaules aux genoux.",
    "Serre fort les fessiers en haut, redescends lentement."] },
  "Leg curl allongé": { img: "Lying_Leg_Curls", etapes: [
    "Allongé sur le ventre, boudin derrière les chevilles.",
    "Ramène les talons vers les fesses.",
    "Hanches collées au banc, redescends lentement."] },
  "Abducteurs machine": { img: "Thigh_Abductor", etapes: [
    "Assis, coussins contre l'extérieur des genoux.",
    "Écarte les jambes le plus possible.",
    "Tiens 1 seconde, reviens lentement."] },

  /* ----- Mollets ----- */
  "Mollets debout machine": { img: "Standing_Calf_Raises", etapes: [
    "Avant des pieds sur la marche, épaules sous les coussins.",
    "Monte sur la pointe des pieds le plus haut possible.",
    "Redescends talons sous le niveau de la marche."] },
  "Mollets assis machine": { img: "Seated_Calf_Raise", etapes: [
    "Assis, coussin sur le bas des cuisses, avant des pieds sur la marche.",
    "Monte les talons le plus haut possible.",
    "Redescends lentement."] },

  /* ----- Abdos / gainage ----- */
  "Planche": { img: "Plank", etapes: [
    "En appui sur les avant-bras et la pointe des pieds.",
    "Corps aligné de la tête aux talons : ni fesses en l'air, ni dos creusé.",
    "Serre le ventre et respire normalement."] },
  "Gainage latéral": { img: "Side_Bridge", etapes: [
    "Allongé sur le côté, en appui sur un avant-bras.",
    "Monte les hanches pour aligner le corps.",
    "Tiens, puis change de côté à mi-temps."] },
  "Crunch à la poulie": { img: "Cable_Crunch", etapes: [
    "À genoux face à la poulie haute, corde tenue près de la tête.",
    "Enroule le dos en descendant les coudes vers les genoux.",
    "Ce sont les abdos qui travaillent, pas les bras. Remonte lentement."] },
  "Relevé de jambes": { img: "Flat_Bench_Lying_Leg_Raise", etapes: [
    "Allongé sur le banc, mains derrière la tête tenant le banc.",
    "Monte les jambes jusqu'à la verticale.",
    "Redescends lentement sans toucher le banc, bas du dos collé."] },
  "Pallof press": { img: "Pallof_Press", etapes: [
    "De profil à la poulie, poignée tenue contre la poitrine.",
    "Pousse les bras devant toi et résiste à la rotation.",
    "Ramène, puis change de côté à mi-temps."] },

  /* ----- Maison (kettlebell) ----- */
  "Swing kettlebell 2 mains": { img: "One-Arm_Kettlebell_Swings", etapes: [
    "Pieds un peu plus larges que les épaules, kettlebell tenue à deux mains.",
    "Fais passer la kettlebell entre les jambes en poussant les fesses en arrière.",
    "Donne un coup de hanches pour la propulser à hauteur de poitrine. Les bras ne tirent pas."] },
  "Goblet squat": { img: "Goblet_Squat", etapes: [
    "Kettlebell tenue par les cornes contre la poitrine.",
    "Descends entre tes jambes, dos droit, poitrine haute.",
    "Remonte en poussant le sol."] },
  "Rowing kettlebell un bras": { img: "One-Arm_Kettlebell_Row", etapes: [
    "Buste penché, une main en appui (chaise, genou), dos plat.",
    "Tire la kettlebell vers la hanche.",
    "Redescends lentement. Change de bras à mi-temps."] },
  "Soulevé de terre kettlebell": { img: "Kettlebell_One-Legged_Deadlift", etapes: [
    "Kettlebell au sol entre les pieds.",
    "Fléchis hanches et genoux, dos plat, attrape la kettlebell.",
    "Remonte en poussant le sol avec les jambes et en serrant les fessiers."] },
  "Clean & press un bras": { img: "One-Arm_Kettlebell_Clean_and_Jerk", etapes: [
    "Kettlebell entre les jambes, ramène-la d'un coup de hanches contre l'épaule.",
    "Pousse-la au-dessus de la tête, bras tendu.",
    "Redescends à l'épaule puis entre les jambes. Alterne les bras."] },
  "Fentes arrière goblet": { img: "Dumbbell_Rear_Lunge", etapes: [
    "Kettlebell tenue contre la poitrine.",
    "Recule une jambe et descends le genou près du sol.",
    "Reviens debout et alterne les jambes."] },
  "Thruster kettlebell": { img: "Kettlebell_Thruster", etapes: [
    "Kettlebell tenue à l'épaule (ou contre la poitrine).",
    "Descends en squat.",
    "En remontant, pousse la kettlebell au-dessus de la tête d'un seul mouvement."] },
  "High pull kettlebell": { img: "Kettlebell_Sumo_High_Pull", etapes: [
    "Pieds écartés, kettlebell au sol entre les pieds.",
    "Remonte en tirant la kettlebell jusqu'au menton, coudes hauts.",
    "Redescends contrôlé."] },
  "Russian twist kettlebell": { img: "Russian_Twist", etapes: [
    "Assis, buste penché en arrière, kettlebell tenue devant toi.",
    "Tourne le buste pour amener la kettlebell d'un côté puis de l'autre.",
    "Pieds au sol pour faciliter, en l'air pour corser."] },
  "Mountain climbers": { img: "Mountain_Climbers", etapes: [
    "En position de pompe, bras tendus.",
    "Ramène un genou vers la poitrine, puis l'autre, rapidement.",
    "Garde les hanches basses."] },

  /* ----- Tractions ----- */
  "Tractions": { img: "Pullups", etapes: [
    "Suspendu, mains un peu plus larges que les épaules, paumes vers l'avant.",
    "Tire jusqu'à avoir le menton au-dessus de la barre.",
    "Redescends lentement jusqu'à bras tendus. Pas d'élan."] },
  "Négatives": { img: "Pullups", etapes: [
    "Monte en haut de la barre avec un saut ou une chaise.",
    "Descends le plus lentement possible (5 secondes ou plus).",
    "Repose les pieds, remonte et recommence."] },
  "Suspension": { img: "Scapular_Pull-Up", etapes: [
    "Suspendu à la barre, bras tendus.",
    "Épaules basses, loin des oreilles, ventre serré.",
    "Tiens le plus longtemps possible."] },
  "Maintien en haut": { img: "Pullups", etapes: [
    "Monte menton au-dessus de la barre (avec un saut si besoin).",
    "Tiens la position sans bouger.",
    "Redescends lentement."] },
  "Maintien à mi-hauteur": { img: "Pullups", etapes: [
    "Monte jusqu'à avoir les coudes à 90°.",
    "Tiens sans bouger.",
    "Redescends lentement."] },
  "Tractions prise serrée paumes vers toi": { img: "Chin-Up", etapes: [
    "Mains largeur d'épaules, paumes tournées vers toi.",
    "Tire jusqu'au menton au-dessus de la barre.",
    "Redescends lentement."] },
  "Tractions prise large": { img: "Wide-Grip_Rear_Pull-Up", etapes: [
    "Mains bien plus larges que les épaules.",
    "Tire la poitrine vers la barre.",
    "Redescends lentement."] },
  "Tractions avec kettlebell": { img: "Pullups", etapes: [
    "Kettlebell accrochée à une ceinture ou serrée entre les pieds.",
    "Traction stricte, menton au-dessus de la barre.",
    "Redescends contrôlé."] },

  /* ----- Cardio (échauffement / retour au calme) ----- */
  "Vélo": { img: "Bicycling_Stationary", etapes: ["Rythme tranquille, tu dois pouvoir parler.", "Augmente doucement la résistance.", "Dos droit, épaules relâchées."] },
  "Tapis de course": { img: "Walking_Treadmill", etapes: ["Marche rapide, puis trot léger si tu te sens bien.", "Regarde devant toi, pas tes pieds.", "Ne te tiens pas aux barres."] },
  "Tapis incliné": { img: "Walking_Treadmill", etapes: ["Inclinaison 8 à 12 %, vitesse de marche.", "Ne te tiens pas aux barres.", "Respire lentement pour faire redescendre le cœur."] },
  "Rameur": { img: "Rowing_Stationary", etapes: ["Pousse d'abord avec les jambes, puis tire avec les bras.", "Dos droit, poignée vers le bas des côtes.", "Rythme régulier, sans forcer."] }
};

// Renvoie les 2 photos et les étapes d'un exercice (ou null)
function illustration(nom) {
  const i = ILLUSTRATIONS[nom];
  if (!i) return null;
  return { photos: [`images/exos/${i.img}/0.jpg`, `images/exos/${i.img}/1.jpg`], etapes: i.etapes };
}
