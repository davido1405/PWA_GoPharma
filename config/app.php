<?php
/**
 * Configuration GoPharma — Espace pharmacie.
 *
 * ┌──────────────────────────────────────────────────────────────────────┐
 * │ BASCULE LOCAL / PRODUCTION : un seul réglage, APP_ENV                │
 * │                                                                      │
 * │  'local' → le site appelle l'API Node du poste (API_NODE_BASE)       │
 * │  'prod'  → le site appelle l'API Railway (API_DISTANTE)              │
 * │                                                                      │
 * │ Les pages exposent la configuration via une balise meta lue par      │
 * │ assets/js/config.js : aucun script inline (CSP stricte).             │
 * │                                                                      │
 * │ Filet de sécurité : si APP_ENV reste 'local' sur un hôte public      │
 * │ (déploiement non configuré), le site bascule automatiquement sur     │
 * │ l'API distante — le navigateur du visiteur n'appelle jamais son      │
 * │ propre localhost.                                                    │
 * └──────────────────────────────────────────────────────────────────────┘
 *
 * Les surcharges locales (identifiants de base notamment) sont à placer dans
 * config/app.local.php, non versionné (voir config/app.local.example.php).
 */

declare(strict_types=1);

$configLocale = [];
$fichierLocal = __DIR__ . '/app.local.php';
if (is_file($fichierLocal)) {
    $charge = require $fichierLocal;
    if (is_array($charge)) {
        $configLocale = $charge;
    }
}

function config_locale(array $configLocale, string $cle, mixed $defaut): mixed
{
    return array_key_exists($cle, $configLocale) ? $configLocale[$cle] : $defaut;
}

function config_env(string $variable, mixed $defaut): mixed
{
    $valeur = $_ENV[$variable] ?? $_SERVER[$variable] ?? getenv($variable);
    return ($valeur === false || $valeur === null || $valeur === '') ? $defaut : $valeur;
}

/* ----------------------------- Bascule ---------------------------------- */
if (!defined('APP_ENV')) {
    define('APP_ENV', (string) config_locale($configLocale, 'APP_ENV', config_env('APP_ENV', 'prod')));
}
if (!defined('APP_DEBUG')) {
    define('APP_DEBUG', (bool) config_locale($configLocale, 'APP_DEBUG', false));
}

/* ------------------------ Base de données locale ------------------------ */
/* Aucun identifiant ni secret n'est versionné ici : renseignez-les dans
   config/app.local.php (ignoré par git) ou via des variables d'environnement. */
if (!defined('BDD_HOST')) {
    define('BDD_HOST', (string) config_locale($configLocale, 'BDD_HOST', config_env('BDD_HOST', 'localhost')));
}
if (!defined('BDD_PORT')) {
    define('BDD_PORT', (int) config_locale($configLocale, 'BDD_PORT', config_env('BDD_PORT', 3306)));
}
if (!defined('BDD_NOM')) {
    define('BDD_NOM', (string) config_locale($configLocale, 'BDD_NOM', config_env('BDD_NOM', '')));
}
if (!defined('BDD_USER')) {
    define('BDD_USER', (string) config_locale($configLocale, 'BDD_USER', config_env('BDD_USER', '')));
}
if (!defined('BDD_PASS')) {
    define('BDD_PASS', (string) config_locale($configLocale, 'BDD_PASS', config_env('BDD_PASS', '')));
}

/* --------------------------- API distante ------------------------------- */
if (!defined('API_DISTANTE')) {
    define('API_DISTANTE', 'https://apiassureappci-production-7708.up.railway.app/api');
}

/* --------------------------- API Node locale ---------------------------- */
if (!defined('API_NODE_BASE')) {
    define('API_NODE_BASE', 'http://localhost:4000/api');
}

/* ------------------------------ Divers ---------------------------------- */
if (!defined('RACINE_PROJET')) {
    define('RACINE_PROJET', __DIR__ . '/..');
}
if (!defined('DOSSIER_UPLOADS')) {
    define('DOSSIER_UPLOADS', RACINE_PROJET . '/assets/uploads/pharmacies');
}
if (!defined('URL_UPLOADS')) {
    define('URL_UPLOADS', '/assets/uploads/pharmacies');
}

/**
 * Hôte de la requête, sans port ni crochets IPv6 (« localhost:8080 » → « localhost »).
 * Vide en ligne de commande (scripts, migrations, tests).
 */
function hote_actuel(): string
{
    $hote = (string) ($_SERVER['HTTP_HOST'] ?? $_SERVER['SERVER_NAME'] ?? '');
    $hote = strtolower(trim($hote));
    $hote = preg_replace('/:\d+$/', '', $hote) ?? $hote;

    return trim($hote, '[]');
}

/** Hôte de développement : localhost, boucle locale, réseau privé, *.local, *.test. */
function hote_est_local(string $hote): bool
{
    if ($hote === '') {
        return true; // CLI : scripts, migrations, tests
    }

    if (in_array($hote, ['localhost', '::1'], true)) {
        return true;
    }

    if (str_ends_with($hote, '.local') || str_ends_with($hote, '.test')) {
        return true;
    }

    if (str_starts_with($hote, '127.')) {
        return true;
    }

    /* Réseaux privés : test depuis un téléphone sur le même Wi-Fi. */
    if (preg_match('/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/', $hote)) {
        return true;
    }
    if (preg_match('/^192\.168\.\d{1,3}\.\d{1,3}$/', $hote)) {
        return true;
    }
    if (preg_match('/^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/', $hote)) {
        return true;
    }

    return false;
}

function est_local(): bool
{
    return APP_ENV === 'local' && hote_est_local(hote_actuel());
}

/**
 * Base de l'API consommée par le front-end.
 *
 *  - local   : API Node du poste (http://localhost:4000/api)
 *  - distant : API Railway, appelée directement par le navigateur (HTTPS),
 *              sous réserve que CORS_ALLOWED_ORIGINS contienne le domaine.
 *
 * Ne jamais renvoyer une adresse localhost à un visiteur : elle désignerait
 * sa machine, pas le serveur.
 */
function api_base(): string
{
    return est_local() ? API_NODE_BASE : API_DISTANTE;
}

/**
 * Configuration front-end sérialisée pour la balise meta (pas de script inline).
 */
function config_frontend(): string
{
    $json = json_encode([
        'env' => APP_ENV,
        'apiBase' => api_base(),
        'debug' => APP_DEBUG,
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);

    return htmlspecialchars($json !== false ? $json : '{}', ENT_QUOTES, 'UTF-8');
}

/**
 * Origine (schéma + hôte + port) d'une URL.
 */
function origine_url(string $url): string
{
    $parties = parse_url($url);
    if (!is_array($parties) || empty($parties['scheme']) || empty($parties['host'])) {
        return "'self'";
    }
    $origine = $parties['scheme'] . '://' . $parties['host'];
    if (!empty($parties['port'])) {
        $origine .= ':' . $parties['port'];
    }

    return $origine;
}

/**
 * En-têtes de sécurité et politique CSP pour les pages et fichiers servis.
 *
 * @return array<string, string>
 */
function entetes_securite(): array
{
    $apiOrigine = origine_url(api_base());
    $requeteHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');

    $csp = implode('; ', [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' data: https://fonts.gstatic.com",
        "img-src 'self' data: blob: https://tile.openstreetmap.org https://*.tile.openstreetmap.org https://res.cloudinary.com",
        "connect-src 'self' " . $apiOrigine,
        "manifest-src 'self'",
        "worker-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
    ]);
    if ($requeteHttps) {
        $csp .= '; upgrade-insecure-requests';
    }

    $entetes = [
        'X-Content-Type-Options' => 'nosniff',
        'X-Frame-Options' => 'DENY',
        'Referrer-Policy' => 'strict-origin-when-cross-origin',
        'Permissions-Policy' => 'geolocation=(self), camera=(), microphone=(), payment=(), usb=()',
        'Cross-Origin-Opener-Policy' => 'same-origin',
        'Content-Security-Policy' => $csp,
    ];
    if ($requeteHttps) {
        $entetes['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains';
    }

    return $entetes;
}

function envoyer_entetes_securite(): void
{
    static $dejaEnvoyes = false;
    if ($dejaEnvoyes || PHP_SAPI === 'cli' || headers_sent()) {
        return;
    }
    $dejaEnvoyes = true;
    foreach (entetes_securite() as $nom => $valeur) {
        header($nom . ': ' . $valeur);
    }
}

envoyer_entetes_securite();
