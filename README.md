# GoPharma — Espace pharmacie (site web PHP)

Refonte web de toute la partie **gestion de la pharmacie** de l'application
AssurAppCI : page d'accueil, inscription, connexion et tableau de bord
(profil et assurances).

> **État des modules.** Le tableau de bord n'affiche **aucune donnée fictive**.
> Les modules Annonces et Statistiques ainsi que les abonnements, forfaits,
> newsletters et notifications ont été retirés de l'API, de la base et de la PWA.

Le site est écrit en **PHP** (pages et assets servis par `router.php` en
développement ou Apache en production) et appelle l'**API Node** en direct :
`http://localhost:4000/api` en local, API Railway en production. Il n'y a plus
de relais PHP `/api`. Le code Flutter de l'application (partie
utilisateur/client) n'a **pas** été modifié.

## Pages

| Fichier          | Rôle |
| ---------------- | ---- |
| `index.php`      | Landing page : présentation, fonctionnalités, étapes |
| `inscription.php`| Inscription en 3 étapes (infos perso → code PIN → infos pharmacie facultatives, créables plus tard depuis le tableau de bord) |
| `connexion.php`  | Connexion du gérant (numéro + code PIN) |
| `dashboard.php`  | Tableau de bord (navigation par ancre `#/vue`) : accueil, profil pharmacie (+ création de pharmacie) |

## Pile technique

- **PHP 8** : pages, routeur allowlist, configuration sans secrets (`config/app.php`)
- **MySQL** : base locale `assurappci` (ou API distante en production)
- HTML5 + [Tailwind CSS](https://tailwindcss.com) 3.4 (compilé, **sans CDN**)
- JavaScript vanilla (aucun framework)
- Logo repris de `assets/images/` de l'application Flutter

## Démarrage rapide (test immédiat)

```bash
npm install        # une seule fois (outillage Tailwind + jsdom)
npm run build      # génère assets/css/app.css
php scripts/maj-base.php   # migre la base locale (idempotent, dump assurappci.sql)
npm start          # http://localhost:8080
```

- Pages : <http://localhost:8080/> (la racine `router.php` sert `index.php`)
- API Node locale : <http://localhost:4000/api> (la PWA n'expose pas de relais PHP `/api`)
- Configuration locale : copier `config/app.local.example.php` vers `config/app.local.php` (fichier ignoré par git) et y renseigner l'environnement et les éventuels identifiants de base

`npm run watch` surveille les fichiers CSS pendant le développement.

### Comptes de test (base locale)

| Profil | Identifiant | Numéro | Code PIN |
| ------ | ----------- | ------ | -------- |
| Gérant | `GERANT001` | `+2250701010101` (ou `0701010101`) | `gerant123` → PHARM001 / PHARM002 |
| Gérant | `GERANT002` | `+2250751010102` (ou `0751010102`) | `gerant123` → PHARM003 |

Les codes PIN font 4 à 6 chiffres et sont hachés en bcrypt par l'API. Un ancien
PIN stocké en clair est accepté **une seule fois** à la connexion, puis migré
obligatoirement en bcrypt (si la migration échoue, la connexion est refusée).
Les comptes ci-dessus sont des exemples de la base locale de développement : ne
jamais les utiliser en production.

## Configuration : local ⇄ production

`config/app.php` **ne contient plus aucun secret**. Les valeurs par défaut sont
neutres (`APP_ENV='prod'`, identifiants BDD vides) et peuvent être surchargées :

- par `config/app.local.php` (copié depuis `config/app.local.example.php`, **ignoré
  par git**, jamais versionné) ;
- ou par des variables d'environnement : `APP_ENV`, `APP_DEBUG`, `BDD_HOST`,
  `BDD_PORT`, `BDD_NOM`, `BDD_USER`, `BDD_PASS`, et éventuellement
  `ASSET_VERSION` pour forcer la version des assets (sinon hash automatique).

```php
// config/app.local.php (exemple local)
return [
    'APP_ENV'   => 'local', // 'local' | 'prod'
    'APP_DEBUG' => false,
];
```

| `APP_ENV` | `api_base()` | État |
| --------- | ------------ | ---- |
| `'local'` | `http://localhost:4000/api` (API Node du poste) **si** l'hôte est local | ✅ opérationnel |
| `'prod'`  | `https://apiassureappci-production-7708.up.railway.app/api` (appel direct du navigateur) | ✅ opérationnel |

**Filet de sécurité** : si `APP_ENV` reste `'local'` sur un hôte public (déploiement
non configuré), `est_local()` renvoie faux et le site appelle **l'API Railway** —
un visiteur n'appelle jamais son propre `localhost`.

Hôtes considérés comme locaux : `localhost`, `127.*`, `::1`, `*.local`, `*.test`,
réseaux privés `10.*`, `192.168.*`, `172.16-31.*` (test depuis un téléphone sur le
même Wi-Fi). En ligne de commande (scripts, migrations, tests) : local.

> ⚠️ Le front appelle Railway **directement** : côté API, `CORS_ALLOWED_ORIGINS`
> doit contenir le domaine du site, sinon le navigateur bloque les réponses.
> Voir `RAPPORT_ETAT_PROJET.md`.

### Sécurité des pages et du serveur

- **CSP stricte sans script inline** : la configuration `env`/`apiBase`/`debug`
  est injectée dans une balise `<meta name="gopharma-config" content="...">`
  lue par `assets/js/config.js` ; aucun `window.GOPHARMA_CONFIG` inline dans les
  pages.
- **En-têtes de sécurité** émis par `config/app.php` (et en repli par
  `.htaccess`) : `Content-Security-Policy`, `X-Content-Type-Options`,
  `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`,
  `Cross-Origin-Opener-Policy`, `Strict-Transport-Security` en HTTPS.
- **HTTPS obligatoire en production** (`APP_ENV=prod`) sur un hôte public :
  redirection 301 des GET/HEAD vers HTTPS, refus 403 JSON des autres méthodes
  en clair (mêmes exceptions locales que `hote_est_local()`).
- **Cache-busting** : `asset_url()` suffixe CSS, JS, icônes, Leaflet et
  `manifest.webmanifest` avec `?v=<hash>` (hash des fichiers ou
  `ASSET_VERSION`) ; `pwa.js` enregistre `/sw.js?v=<hash>` et le routeur sert
  ces assets versionnés avec un cache long immuable (`sw.js` reste en
  `no-cache`).
- **Leaflet auto-hébergé** dans `assets/vendor/leaflet/` (plus aucun CDN unpkg
  dans `carte.php`).
- **Routeur durci** : `router.php` et `.htaccess` bloquent les fichiers cachés,
  `config/`, `scripts/`, `tests/`, `node_modules/`, les rapports `.md`, les
  fichiers `.sql/.log/.ini/.sh/...` et les fichiers internes (`router.php`,
  `Dockerfile`, `package*.json`, `tailwind.config.js`). Les scripts PHP refusent
  l'exécution en CLI hors usage prévu.
- **Docker** : image multi-étapes, `npm ci`, utilisateur non-root `www-data`,
  `.dockerignore` excluant `scripts/`, `tests/`, `config/app.local.php`, etc.

## Mise en production

Voir `RAPPORT_ETAT_PROJET.md` (verdict, bloquants, checklist ordonnée). Il reste,
côté hébergement :

1. déployer la branche API `fix/prerequis-pwa` et définir
   `NODE_ENV=production`, `CORS_ALLOWED_ORIGINS=https://<domaine-exact-nowildcard>`,
   `JWT_KEY`, `JWT_REFRESH_KEY` (deux secrets distincts), `AUTH_STRICT_MODE=true`
   (imposé de toute façon en production), `LOGTAIL_TOKEN` pour Betterstack
   Logs et les identifiants MySQL d'un utilisateur dédié avec TLS
   (`MYSQL_SSL=true`, `MYSQL_SSL_CA` si certificat privé). En production,
   `trust proxy` vaut `1` par défaut derrière Railway (`TRUST_PROXY` seulement
   pour surcharger) ;
2. sauvegarder la base, puis exécuter `npm run db:migrer` (idempotent : crée
   seulement `jetons_revoques` si absent ; ne supprime aucune table historique) ;
3. déployer le dossier en HTTPS, vérifier le parcours complet depuis le domaine
   et contrôler le monitoring Betterstack : Uptime sur
   `https://apiassureappci-production-7708.up.railway.app/health` et sur la page
   d'accueil PWA finale, logs API via `LOGTAIL_TOKEN` ;
4. en cas de changement de logique du service worker, incrémenter `CACHE_NAME`
   / `DATA_CACHE` dans `sw.js` (actuellement `gopharma-v17` /
   `gopharma-data-v2`) ; les changements de CSS/JS/pages n'exigent plus de
   vider manuellement le cache grâce au versionnement `?v=<hash>` et au réseau
   d'abord.

Le fichier `.htaccess` fourni à la racine (Apache / WAMP / XAMPP) gère la
réécriture de `/` vers `index.php`, l'accès sans extension et le service des
fichiers statiques. Sous Nginx, les mêmes règles se traduisent en `location`
blocks. Il n'y a **pas** de relais PHP `/api` : le front appelle l'API Node.

> Le serveur de développement PHP (`php -S`) est **mono-requête** :
> `router.php` envoie systématiquement `Connection: close` et sert lui-même les
> fichiers statiques (table MIME + content-length). En production Apache ne
> passe pas par `router.php`.

> **Conflit de port** : si `8080` est déjà pris (WildFly, Tomcat, autre projet),
> lancer `php -S 127.0.0.1:8081 router.php` et pointer les tests avec
> `BASE_URL` : `$env:BASE_URL='http://127.0.0.1:8081'; node tests/functional/run-functional-tests.js`.

### Mettre à jour une version déjà installée

Les pages et assets non versionnés sont servis **réseau d'abord** par le
service worker (`sw.js`), les assets `?v=<hash>` et Leaflet sont servis en
**cache d'abord** (leur URL change à chaque déploiement), et les réponses API
publiques (`GET /api/pharmacie`, `/api/pharmacie/rechercher`, `/api/assurance`
sans en-tête `Authorization`) sont mises en cache pour le hors-ligne. Aucune
réponse API authentifiée n'est jamais mise en cache.

Après une modification de page/CSS/JS :

1. le hash de `version_assets()` change automatiquement (ou forcer
   `ASSET_VERSION`), donc les URLs `?v=…` et `/sw.js?v=…` changent ;
2. recharger l'application : le navigateur détecte le nouveau service worker,
   supprime les anciens caches et propose « Nouvelle version disponible.
   Recharger ? » ;
3. si seule la logique de `sw.js` change sans changement détecté, incrémenter
   `CACHE_NAME` (actuellement `gopharma-v17`) et `DATA_CACHE`
   (`gopharma-data-v2`).

`sw.js` est servi en `no-cache` (`router.php` en développement, `.htaccess` en
Apache) pour que la mise à jour soit détectée tout de suite.

## Architecture

```
navigateur ── pages PHP / assets ──▶ router.php (dev) ou Apache + .htaccess (prod)
navigateur ── fetch(apiBase) ──────▶ API Node (localhost:4000 en local, Railway en prod)
```

- Aucun relais PHP `/api` : `router.php` répond `404` JSON sur `/api/*`.
- `config/app.php` expose `config_frontend()` (métadonnée JSON) et
  `entetes_securite()` ; `assets/js/config.js` lit la balise meta.
- `assets/vendor/leaflet/` contient Leaflet 1.9.4 auto-hébergé (CSS, JS et
  marqueurs) pour `carte.php`.
- `router.php` (dev) et `.htaccess` (Apache) appliquent la même allowlist :
  pages publiques + `/assets/`, `/sw.js`, `/manifest.webmanifest`.

## Routes utilisées (module pharmacies)

| Élément                | Méthode | Route                                  |
| ---------------------- | ------- | -------------------------------------- |
| Inscription            | POST    | `/utilisateur/inscription`             |
| Connexion              | POST    | `/utilisateur/connexion`               |
| Déconnexion (révocation refresh token) | POST | `/utilisateur/deconnexion`          |
| Profil utilisateur     | POST    | `/utilisateur/profilutilisateur`       |
| Profil pharmacie       | POST    | `/pharmacie/profilPharmacie`           |
| Création pharmacie     | POST    | `/pharmacie/ajouterPharmacie`          |
| Mise à jour du profil  | PUT     | `/pharmacie/modifierpharmacie`         |
| Statut de garde        | PUT     | `/pharmacie/modifierstatutgarde`       |
| Liste des assurances   | GET     | `/assurance`                           |

## Localisation des pharmacies

- `assets/js/localisation.js` centralise la validation (zone Côte d'Ivoire :
  latitude 4–11, longitude -9 à -2), le rejet des coordonnées vides, `(0,0)`,
  hors zone ou inversées, et la récupération de la position de l'appareil.
- Inscription (étape 3) et création/modification dans le tableau de bord : la
  position est récupérée automatiquement depuis l'appareil (téléphone ou
  ordinateur) dès l'arrivée sur l'étape/le profil si les champs sont vides, avec
  bouton « Utiliser ma position actuelle » et lien de vérification Google Maps.
- La position est obligatoire : sans coordonnées valides en Côte d'Ivoire,
  l'enregistrement est bloqué côté PWA avant l'appel API.
- Changement cassant côté API : `POST /pharmacie/ajouterPharmacie` exige
  désormais `latitudePharmacie` et `longitudePharmacie` valides en Côte d'Ivoire
  (sinon `400`) ; `PUT /pharmacie/modifierpharmacie` valide les coordonnées si
  elles sont fournies (les deux à la fois).
- Cache PWA : `CACHE_NAME` `gopharma-v17` et `DATA_CACHE` `gopharma-data-v2`
  (cache-busting `?v=<hash>`, réseau d'abord pour pages/assets non versionnés,
  aucune mise en cache des appels API authentifiés, purge du cache API à la
  déconnexion).

## Base de données

`php scripts/maj-base.php` (ou `npm run db:maj`) vérifie la connexion à la base
locale et affiche son bilan. Les fonctionnalités Annonces et Statistiques ayant
été retirées, le script ne crée plus de vue `vue_statistiques_pharmacie` ni
d'index dédiés (`annonce`, `historique_vue`, `vues_pharmacie`). Il vérifie
seulement la présence de la table `jetons_revoques` (migration idempotente
`npm run db:migrer`) ; il ne requiert plus `newsletter` ni
`utilisateurs.fcm_tokens`. Le schéma de référence (13 tables) est documenté
dans `database/README.md` du dépôt API.

Contraintes gérées côté PHP : `utilisateurs.id_adresse` ↔
`adresse_utilisateur.code_utilisateur` et `pharmacie.id_adresse` ↔
`adresse_pharmacie.code_pharmacie` sont des clés circulaires → création du
parent (id_adresse NULL), insertion de l'enfant, puis `UPDATE`.

## Structure

```
D:\Projects\PWA_GoPharma
├── index.php               # landing page
├── inscription.php         # inscription 3 étapes
├── connexion.php           # connexion gérant
├── dashboard.php           # tableau de bord
├── router.php              # front controller de dev (php -S)
├── .htaccess               # réécriture pour Apache / WAMP
├── config/
│   ├── app.php             # configuration + en-têtes de sécurité (sans secrets)
│   ├── app.local.example.php # modèle de surcharge locale
│   └── app.local.php       # surcharge locale (ignorée par git)
├── .htaccess               # réécriture + blocage des fichiers internes
├── Dockerfile / .dockerignore
├── tailwind.config.js
├── package.json
├── assets/
│   ├── css/src.css         # source Tailwind
│   ├── css/app.css         # compilé (minifié)
│   ├── img/logo.png        # logo GoPharma
│   ├── img/logo-icone.png  # icône / favicon
│   ├── vendor/leaflet/     # Leaflet 1.9.4 auto-hébergé
│   └── js/
│       ├── config.js       # lit la balise meta gopharma-config
│       ├── api.js          # client HTTP + session + endpoints
│       ├── ui.js           # icônes, notifications, boîtes de dialogue
│       ├── landing.js
│       ├── inscription.js
│       ├── connexion.js
│       └── dashboard.js
└── scripts/
    ├── maj-base.php        # migration idempotente de la base locale
    ├── api-smoke.php       # tests d'intégration de l'API (avec nettoyage)
    ├── nettoyer-tests.php  # supprime un compte de test résiduel
    ├── check-ids.js        # contrôle statique des IDs DOM
    ├── check-links.js      # contrôle des liens locaux (détecte les .html périmés)
    ├── charger-page.js     # charge une page PHP en HTTP dans jsdom
    └── smoke-*.js          # scénarios automatisés (jsdom)
```

## Contrôles

```bash
npm run check    # IDs DOM + liens locaux
npm test         # check + 6 scénarios jsdom (accueil, connexion, inscription, création de pharmacie, tableau de bord, annuaire)
npm run test:api # tests d'intégration de l'API PHP (le serveur doit tourner)
node --check assets/js/*.js   # syntaxe JavaScript
php -l config/app.php         # syntaxe PHP (et idem pour chaque fichier)
```

`npm test` et `npm run test:api` suppriment les données qu'ils créent
(comptes, pharmacies).

## Session

La session est stockée dans `sessionStorage` sous la clé
`gopharma.pharmacie.session` (l'ancienne clé `localStorage` est encore lue
puis migrée/supprimée). Seuls les comptes de type **Gestionnaire de pharmacie**
peuvent accéder au tableau de bord. L'inscription depuis le web étant réservée à
ce profil (mention affichée à l'étape 1), les autres profils sont créés depuis
l'application mobile : à la connexion, ils reçoivent un message et restent sur
la page de connexion.

Après inscription, le compte est connecté automatiquement et redirigé vers
`dashboard.php#/profil` — si aucune pharmacie n'est encore rattachée au gérant,
le profil s'affiche en **mode création** (bannière, bouton « Créer ma
pharmacie »).

À la déconnexion, le front appelle `POST /utilisateur/deconnexion` (au mieux)
pour révoquer le refresh token, purge la session (`sessionStorage` et
`localStorage`) puis vide le cache des réponses API du service worker
(`gopharma-data-v2`, ainsi que l'ancien `gopharma-data-v1`).

## Données d'exemple de l'application mobile

| Type de pharmacie | `libelle_statut` (statut) |
| ----------------- | -------------------------- |
| 24 h             | « Ouverte 24 h »           |
| De garde         | « De garde »               |
| Normale          | « Ouverte »                |
| Fermée           | « Fermée »                 |
| Automatique      | « Sans horaires »          |

`est_de_garde` reste un booléen séparé (interrupteur « De garde » du profil).
