<?php
/**
 * Mise à jour de la base locale (WAMP) à partir du dump assurappci.sql.
 *
 *     php scripts/maj-base.php
 *
 * Les fonctionnalités Annonces et Statistiques ont été retirées : aucune vue,
 * aucun index ni aucune table supplémentaire ne sont créés par ce script.
 * Il vérifie la connexion à la base, affiche son bilan et signale les
 * prérequis manquants de la migration API (`npm run db:migrer`).
 */

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    exit("Not found\n");
}

require __DIR__ . '/../config/app.php';

const DUMP = 'D:/Téléchargements/assurappci.sql';

$messages = [];
$erreur = null;

function table_existe(PDO $pdo, string $table): bool
{
    $stmt = $pdo->prepare(
        'SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = ? AND table_name = ?'
    );
    $stmt->execute([BDD_NOM, $table]);
    return (bool) $stmt->fetchColumn();
}

function colonne_existe(PDO $pdo, string $table, string $colonne): bool
{
    $stmt = $pdo->prepare(
        'SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = ? AND table_name = ? AND column_name = ?'
    );
    $stmt->execute([BDD_NOM, $table, $colonne]);
    return (bool) $stmt->fetchColumn();
}

try {
    $pdo = new PDO(
        sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', BDD_HOST, BDD_PORT, BDD_NOM),
        BDD_USER,
        BDD_PASS,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
    );

    if (!is_file(DUMP)) {
        $messages[] = 'Dump absent (ignoré) : ' . DUMP;
    }

    /* Bilan ------------------------------------------------------------- */
    $nbTables = (int) $pdo->query(
        'SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = ' . $pdo->quote(BDD_NOM)
    )->fetchColumn();
    $nbVues = (int) $pdo->query(
        'SELECT COUNT(*) FROM information_schema.views WHERE table_schema = ' . $pdo->quote(BDD_NOM)
    )->fetchColumn();

    echo "Base `" . BDD_NOM . "` à jour\n";
    echo str_repeat('-', 60) . "\n";
    foreach ($messages as $m) {
        echo ' - ' . $m . "\n";
    }
    echo str_repeat('-', 60) . "\n";
    echo "Tables : $nbTables | Vues : $nbVues\n";

    /* Prérequis schéma de l'API (migration idempotente db:migrer) -------- */
    $manquants = [];
    if (!table_existe($pdo, 'newsletter')) {
        $manquants[] = 'table `newsletter` (abonnements mobile -> pharmacie)';
    }
    if (!colonne_existe($pdo, 'utilisateurs', 'fcm_tokens')) {
        $manquants[] = 'colonne `utilisateurs.fcm_tokens` (notifications push)';
    }
    if (!table_existe($pdo, 'jetons_revoques')) {
        $manquants[] = 'table `jetons_revoques` (refresh tokens révoqués)';
    }

    if ($manquants !== []) {
        echo "Migration de schéma requise :\n";
        foreach ($manquants as $manquant) {
            echo ' - ' . $manquant . "\n";
        }
        echo "Exécutez `npm run db:migrer` dans le dépôt APIAssureAppCI (sans perte de données).\n";
        exit(1);
    }

    echo "Schéma API à jour (newsletter, utilisateurs.fcm_tokens, jetons_revoques).\n";
    exit(0);
} catch (Throwable $e) {
    fwrite(STDERR, 'ERREUR : ' . $e->getMessage() . "\n");
    exit(1);
}
