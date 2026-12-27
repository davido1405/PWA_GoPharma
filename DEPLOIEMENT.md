# Déploiement — PWA GoPharma

Ce document décrit la procédure de préproduction, de mise en production et de
retour arrière de la PWA. **Aucun déploiement automatique n'est configuré** : le
workflow `.github/workflows/ci.yml` vérifie les tests avec un serveur PHP local
et construit l'image Docker sans la publier.

## 1. Variables d'environnement

Noms uniquement — aucune valeur ne doit être versionnée ni écrite dans les logs.

- Environnement de la PWA : `APP_ENV`, `APP_DEBUG`
- Base de données : `BDD_HOST`, `BDD_PORT`, `BDD_NOM`, `BDD_USER`, `BDD_PASS`
- Conteneur : `PORT`
- Version forcée des assets (optionnel) : `ASSET_VERSION` (sinon hash calculé
  automatiquement à partir de `sw.js`, du manifeste, des CSS/JS, icônes et
  Leaflet ; changer un fichier change l'URL `?v=…`)

Remarques :

- En production, `APP_ENV=prod` est la valeur par défaut ; le filet de sécurité
  bascule vers l'API distante si `APP_ENV=local` est laissé sur un hôte public.
- L'URL de l'API distante est une constante (`API_DISTANTE`) définie dans
  `config/app.php` ; ce n'est pas une variable d'environnement. Tout changement
  de cible passe par une revue de code et la CI.
- `config/app.local.php` est ignoré par Git et exclu de l'image Docker : il ne
  doit jamais contenir de secret de production et ne doit pas être embarqué.
- Les identifiants BDD restent dans le gestionnaire de secrets de l'hébergeur.
  La PWA n'a aucun secret applicatif propre (pas de clé Firebase/Cloudinary).
- En production (`APP_ENV=prod`) sur un hôte public, les pages PHP redirigent
  les GET/HEAD HTTP vers HTTPS (301) et refusent les autres méthodes en clair
  (403 JSON). Localhost et réseaux privés restent accessibles en HTTP local.

## 2. Préproduction

1. Vérifier que la CI est verte sur le commit à déployer (Node 26/PHP 8.4 du
   `Dockerfile`, `npm ci`, serveur `php -S localhost:8080 router.php`, `npm test`
   et `docker build`).
2. Construire l'image localement ou dans la CI :

   ```bash
   docker build --tag pwa-gopharma:preprod .
   ```

3. Déployer cette image sur un service de préproduction distinct, avec les
   variables de préproduction et un accès à une base/API de préproduction. La
   PWA n'ayant pas de variable d'environnement pour l'URL de l'API, prévoir une
   configuration de préproduction dédiée (image ou reverse proxy) plutôt que de
   pointer les tests d'écriture vers la production.
4. Vérifier l'accès aux pages, le chargement des assets, la connexion avec un
   compte de test et l'absence d'erreur dans les journaux du conteneur.
5. Ne jamais exécuter `db:reconstruire` sur une base existante. La migration de
   schéma est portée par l'API (`npm run db:migrer`), à exécuter avant le
   démarrage de la nouvelle API et avant de déployer une PWA qui en dépend.

## 3. Sauvegarde de la base avant migration

La PWA partage la base MySQL avec l'API : la sauvegarde est obligatoire avant
toute migration ou mise en production coordonnée.

1. Déclencher une sauvegarde/snapshot de la base selon l'hébergeur.
2. Effectuer un dump logique vérifié (commandes indicatives, ne pas écrire le
   mot de passe dans l'historique du shell) :

   ```bash
   mysqldump --single-transaction --routines --triggers \
     -h <hôte> -P <port> -u <utilisateur> -p <base> > sauvegarde_avant_migration.sql
   ```

3. Vérifier que le dump est non vide, stocké de façon chiffrée et testé en
   restauration sur un environnement jetable.
4. Faire confirmer côté API que `npm run db:migrer` a été exécuté et que la
   migration a réussi **avant** de déployer la PWA.

## 4. Ordre de mise en production

1. **Sauvegarder** la base (section 3).
2. **Migrer l'API avant son démarrage** :

   ```bash
   # Dans le dépôt APIAssureAppCI
   npm run db:migrer
   ```

   Vérifier l'idempotence en relançant la commande : elle doit indiquer que la
   base est déjà à jour. Ne jamais lancer `db:reconstruire` ni charger
   `database/schema.sql` sur une base existante.
   La migration ne crée plus que `jetons_revoques` si elle manque ; les
   éventuelles tables/colonnes historiques (`newsletter`,
   `utilisateurs.fcm_tokens`, …) ne sont pas supprimées automatiquement.
3. Déployer la nouvelle version de l'API et vérifier son `/health` :
   `https://apiassureappci-production-7708.up.railway.app/health`.
4. Déployer l'image PWA validée sur l'hébergement cible (conteneur Docker,
   port `PORT`, utilisateur non-root `www-data`).
5. Vérifier que le domaine PWA exact (schéma + hôte, sans wildcard) est autorisé
   dans `CORS_ALLOWED_ORIGINS` côté API ; en production, `TRUST_PROXY` vaut `1`
   par défaut derrière Railway (ne pas le définir en local).
6. Effectuer les vérifications post-déploiement ci-dessous.

## 5. Vérifications après déploiement

- `GET /` (`index.php`) et `GET /connexion` répondent `200` en HTTPS ; une
  requête HTTP vers un hôte public est redirigée vers HTTPS (301) et une
  écriture en clair est refusée (403).
- Les assets CSS/JS, icônes, Leaflet et `manifest.webmanifest` sont chargés avec
  un paramètre `?v=<hash>` (cache-busting), le manifeste expose `id`, `lang`,
  `dir`, `orientation`, catégories, icônes `any`/`maskable` et raccourcis ;
  `sw.js?v=<hash>` est servi sans cache long (`no-cache, must-revalidate`) et
  avec le bon `CACHE_NAME` (`gopharma-v17`) / `DATA_CACHE`
  (`gopharma-data-v2`).
- Le service worker met les pages et assets non versionnés en réseau d'abord,
  les assets `?v=`/Leaflet en cache d'abord, et ne met jamais en cache une
  requête `/api/` portant un en-tête `Authorization`.
- Les fichiers internes sont refusés (`404`) : `/config/app.php`,
  `/scripts/maj-base.php`, `/.git/config`, `/.env`, `/Dockerfile`,
  `/package.json`, `/tests/`.
- Les en-têtes de sécurité sont présents : `Content-Security-Policy`,
  `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`,
  `Permissions-Policy`, `Cross-Origin-Opener-Policy`, et `Strict-Transport-Security`
  en HTTPS.
- Parcours de test avec un compte de préproduction : connexion, tableau de bord,
  profil, création/modification de pharmacie et upload éventuel ; aucune erreur
  JavaScript dans la console.
- Le service worker ne sert pas une ancienne version après déploiement :
  l'URL `sw.js?v=<hash>` change avec les assets, les anciens caches sont
  supprimés à l'activation et le réseau est prioritaire pour les pages ; en cas
  de doute, vérifier `CACHE_NAME` dans `sw.js` et tester avec un navigateur sans
  cache.
- Les journaux du conteneur ne contiennent ni identifiant, ni mot de passe, ni
  jeton.

## 5 bis. Monitoring Betterstack (Logtail + Uptime)

- **Betterstack Uptime — API** : moniteur HTTPS GET sur l'URL finale
  `https://apiassureappci-production-7708.up.railway.app/health` (réponse
  attendue `200`, `status: "ok"`, `cloudinaryMock: false`). La route `/health`
  est exemptée du rate-limit global pour ne pas générer de faux positifs.
- **Betterstack Uptime — PWA** : moniteur HTTPS GET sur l'URL finale de la page
  d'accueil (`https://<domaine-pwa>/index.php` ou `/`), réponse `200`.
- **Betterstack Logs (Logtail)** : côté API, `LOGTAIL_TOKEN` doit être défini
  dans les variables secrètes du service de production (jamais dans le dépôt).
  La PWA n'émet pas de journaux vers Logtail ; les journaux du conteneur PHP
  restent sur la sortie standard de l'hébergeur.
- Confirmer dans la console Betterstack que les moniteurs et la source Logs
  pointent vers le service `-7708` (et non l'ancien domaine
  `apiassureappci-production.up.railway.app`).

## 6. Retour arrière

1. Redéployer l'image/le commit PWA précédent sur le service, sans toucher à la
   base ni exécuter de `DROP`.
2. Si l'API a été déployée dans le même lot, suivre d'abord ou conjointement son
   propre retour arrière (`DEPLOIEMENT.md` du dépôt API) : la migration de schéma
   est additive et reste compatible avec les versions précédentes.
3. En cas de problème de service worker, demander un rechargement complet ou
   une réinitialisation des données du site pour les testeurs ; ne pas modifier
   les données utilisateurs.
4. Vérifier à nouveau les pages, les en-têtes de sécurité, la connexion et les
   journaux.
5. Aucun retour arrière de schéma n'est effectué sans décision explicite et sans
   restauration de la sauvegarde de la section 3 (arrêt des écritures requis,
   perte des écritures postérieures à la sauvegarde).

> **Interdit sur une base existante** : `npm run db:reconstruire` (API) et le
> chargement direct de `database/schema.sql`, qui contient des `DROP TABLE`.
