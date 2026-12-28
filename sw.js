/* ⚠️ À INCRÉMENTER à chaque modification d'un fichier listé ci-dessous (JS, CSS,
   pages PHP). Les assets versionnés (?v=…) sont servis en « cache d'abord »
   (leur URL change à chaque déploiement), les pages et fichiers non versionnés
   sont servis « réseau d'abord » pour ne jamais bloquer une mise à jour.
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
         par la CSP), filtres assurances et villes.
   v17 : cache-busting (?v=hash) sur CSS/JS/manifest/icônes, réseau d'abord
         pour pages et assets non versionnés, cache d'abord pour les assets
         versionnés, aucune mise en cache des requêtes API authentifiées
         (Authorization) et purge de l'ancien cache de données.
   v18 : refonte de la page d'accueil (orientée bénéfices utilisateur) et
         aperçu de la fiche pharmacie (profil, assurances, garde) sur
         l'inscription. */
const CACHE_NAME = 'gopharma-v18';
const DATA_CACHE = 'gopharma-data-v2';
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
  '/assets/img/logo.png',
  '/assets/img/logo-icone.png',
  '/assets/img/icon-192.png',
  '/assets/img/icon-512.png',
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

function reponseHorsLigne() {
  return new Response(
    JSON.stringify({ success: false, hors_ligne: true, message: 'Hors ligne', data: [] }),
    { status: 503, headers: { 'Content-Type': 'application/json' } }
  );
}

function estApiPubliqueCacheable(pathname) {
  return (
    pathname === '/api/pharmacie' ||
    pathname === '/api/pharmacie/' ||
    pathname === '/api/pharmacie/rechercher' ||
    pathname === '/api/assurance' ||
    pathname === '/api/assurance/'
  );
}

function mettreEnCache(nomCache, requete, reponse) {
  if (!reponse || !reponse.ok) return;
  const copie = reponse.clone();
  caches.open(nomCache).then(function (cache) {
    cache.put(requete, copie).catch(function () {});
  }).catch(function () {});
}

function reseauPuisCache(requete, nomCache, secoursNavigation) {
  return fetch(requete).then(function (reponse) {
    if (reponse && reponse.ok && new URL(requete.url).origin === self.location.origin) {
      mettreEnCache(nomCache, requete, reponse);
    }
    return reponse;
  }).catch(function () {
    return caches.match(requete).then(function (cachee) {
      if (cachee) return cachee;
      if (secoursNavigation) {
        return caches.match('/index.php').then(function (index) {
          return index || Response.error();
        });
      }
      return Response.error();
    });
  });
}

function cachePuisReseau(requete) {
  return caches.match(requete).then(function (cachee) {
    if (cachee) return cachee;
    return fetch(requete).then(function (reponse) {
      if (reponse && reponse.ok) {
        mettreEnCache(CACHE_NAME, requete, reponse);
      }
      return reponse;
    });
  });
}

self.addEventListener('fetch', function (event) {
  const requete = event.request;
  if (requete.method !== 'GET') return;

  let url;
  try { url = new URL(requete.url); } catch (err) { return; }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  /* API : aucune donnée authentifiée n'est jamais mise en cache. Les lectures
     publiques (annuaire, assurances) restent disponibles hors ligne. */
  if (url.pathname.indexOf('/api/') === 0) {
    const authentifie = !!(requete.headers.get('authorization'));
    if (authentifie || !estApiPubliqueCacheable(url.pathname)) {
      event.respondWith(
        fetch(requete).catch(function () { return reponseHorsLigne(); })
      );
      return;
    }

    event.respondWith(
      fetch(requete).then(function (reponse) {
        if (reponse && reponse.ok) {
          mettreEnCache(DATA_CACHE, requete, reponse);
        }
        return reponse;
      }).catch(function () {
        return caches.match(requete).then(function (cachee) {
          if (cachee) return cachee;
          return caches.match(requete, { ignoreSearch: true }).then(function (cacheeLarge) {
            return cacheeLarge || reponseHorsLigne();
          });
        });
      })
    );
    return;
  }

  /* Hors origine (tuiles, polices, etc.) : laisser le navigateur gérer. */
  if (url.origin !== self.location.origin) return;

  /* Le service worker lui-même ne doit jamais être servi depuis un cache. */
  if (url.pathname === '/sw.js') {
    event.respondWith(fetch(requete, { cache: 'no-store' }));
    return;
  }

  /* Pages (navigation) : réseau d'abord, secours sur la page en cache puis
     l'accueil hors ligne. */
  if (requete.mode === 'navigate') {
    event.respondWith(reseauPuisCache(requete, CACHE_NAME, true));
    return;
  }

  /* Assets versionnés (?v=hash) et Leaflet auto-hébergé : cache d'abord, leur
     URL change à chaque déploiement ou est stable pour un même CACHE_NAME. */
  if (url.searchParams.has('v') || url.pathname.indexOf('/assets/vendor/') === 0) {
    event.respondWith(cachePuisReseau(requete));
    return;
  }

  /* Derniers assets non versionnés : réseau d'abord pour éviter tout bundle
     obsolète, repli sur le cache hors ligne. */
  event.respondWith(reseauPuisCache(requete, CACHE_NAME, false));
});
