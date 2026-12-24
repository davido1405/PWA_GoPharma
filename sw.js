/* ⚠️ À INCRÉMENTER à chaque modification d'un fichier listé ci-dessous (JS, CSS,
   pages PHP). Le service worker sert ces fichiers en « cache d'abord » : sans
   changement de ce nom, un navigateur déjà équipé continue d'afficher
   l'ancienne version, même après un redéploiement.
   v4 : suppression du mode démonstration du tableau de bord.
   v5 : bascule local/production de api_base() (config/app.php).
   v6 : correctif dashboard — code pharmacie (et non code utilisateur) pour
        l'abonnement et la vérification d'accès.
   v7 : renouvellement silencieux du jeton (refresh token) dans api.js.
   v8 : correctifs tableau de bord — historique sur le code pharmacie, profil
        « aucune pharmacie » non confondu avec un profil chargé, plus d'appel
        à la route inexistante /abonnements/utilisation.
   v9 : photo publiée en PUT (la route modifierpharmacie n'accepte pas POST) et
        champs latitude/longitude + bouton « position actuelle » dans le profil.
   v10 : localisation GPS également proposée à l'étape « profil de votre
         pharmacie » de l'inscription.
   v11 : retrait des abonnements, forfaits, newsletters et notifications.
   v12 : retrait des annonces et des statistiques.
   v13 : localisation automatique de la pharmacie et validation des
         coordonnées (Côte d'Ivoire, lat/lon non inversées).
   v14 : CSP stricte (configuration via meta, Leaflet auto-hébergé) et
         révocation du refresh token à la déconnexion.
   v15 : purge du cache des réponses API à la déconnexion.
   v16 : photo de la pharmacie (validation, compression, aperçu blob autorisé
         par la CSP), filtres assurances et villes. */
const CACHE_NAME = 'gopharma-v16';
const DATA_CACHE = 'gopharma-data-v1';
const ASSETS = [
  '/',
  '/index.php',
  '/pharmacies.php',
  '/carte.php',
  '/dashboard.php',
  '/connexion.php',
  '/inscription.php',
  '/manifest.webmanifest',
  '/assets/css/app.css',
  '/assets/js/config.js',
  '/assets/js/ui.js',
  '/assets/js/api.js',
  '/assets/js/localisation.js',
  '/assets/js/pwa.js',
  '/assets/js/share.js',
  '/assets/js/landing.js',
  '/assets/js/pharmacies.js',
  '/assets/js/carte.js',
  '/assets/js/connexion.js',
  '/assets/js/inscription.js',
  '/assets/js/dashboard.js',
  '/assets/vendor/leaflet/leaflet.css',
  '/assets/vendor/leaflet/leaflet.js',
  '/assets/vendor/leaflet/images/marker-icon.png',
  '/assets/vendor/leaflet/images/marker-icon-2x.png',
  '/assets/vendor/leaflet/images/marker-shadow.png',
  '/assets/vendor/leaflet/images/layers.png',
  '/assets/vendor/leaflet/images/layers-2x.png',
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(ASSETS).catch(function () {});
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE_NAME && k !== DATA_CACHE; })
            .map(function (k) { return caches.delete(k); })
      );
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'PURGE_DATA_CACHE') {
    event.waitUntil(caches.delete(DATA_CACHE));
  }
});

self.addEventListener('fetch', function (event) {
  const requete = event.request;
  if (requete.method !== 'GET') return;

  let url;
  try { url = new URL(requete.url); } catch (err) { return; }

  /* Données de l'API : réseau d'abord, cache de secours (dernières données
     consultées disponibles hors ligne). */
  if (url.pathname.indexOf('/api/') === 0) {
    event.respondWith(
      fetch(requete).then(function (reponse) {
        if (reponse && reponse.ok) {
          const copie = reponse.clone();
          caches.open(DATA_CACHE).then(function (cache) {
            cache.put(requete, copie).catch(function () {});
          }).catch(function () {});
        }
        return reponse;
      }).catch(function () {
        return caches.match(requete).then(function (cachee) {
          if (cachee) return cachee;
          return new Response(
            JSON.stringify({ success: false, hors_ligne: true, message: 'Hors ligne', data: [] }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        });
      })
    );
    return;
  }

  /* Pages et ressources locales : cache d'abord, réseau en secours. */
  event.respondWith(
    caches.match(requete).then(function (cachee) {
      return cachee || fetch(requete).then(function (reponse) {
        if (reponse && reponse.ok && url.origin === self.location.origin) {
          const copie = reponse.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(requete, copie).catch(function () {});
          }).catch(function () {});
        }
        return reponse;
      }).catch(function () {
        return caches.match('/index.php').then(function (secours) {
          if (secours && requete.mode === 'navigate') return secours;
          return Response.error();
        });
      });
    })
  );
});
