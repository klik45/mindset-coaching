/* ===========================================================
   sw.js — "service worker"
   Petit programme qui garde une copie de l'app dans le téléphone
   pour qu'elle s'ouvre même sans réseau (ex: au sous-sol de la salle).
   À CHAQUE mise à jour de l'app, augmente le numéro de VERSION.
   =========================================================== */
const VERSION = "mindset-v7";
const FICHIERS = [
  "./",
  "./index.html",
  "./css/style.css",
  "./js/stockage.js",
  "./js/exercices.js",
  "./js/generateur.js",
  "./js/illustrations.js",
  "./js/sons.js",
  "./js/lecteur.js",
  "./js/scene3d.js",
  "./js/coach3d.js",
  "./js/vendor/three.module.min.js",
  "./coach.html",
  "./js/app.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

// Installation : on met les fichiers de côté
self.addEventListener("install", event => {
  event.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS)));
  self.skipWaiting();
});

// Activation : on supprime les anciennes copies
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(cles =>
      Promise.all(cles.filter(c => c !== VERSION).map(c => caches.delete(c)))
    )
  );
  self.clients.claim();
});

// Réseau d'abord (pour avoir la dernière version), copie locale si hors ligne
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request)
      .then(rep => {
        const copie = rep.clone();
        caches.open(VERSION).then(c => c.put(event.request, copie));
        return rep;
      })
      .catch(() => caches.match(event.request))
  );
});
