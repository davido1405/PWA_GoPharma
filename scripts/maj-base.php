<?php
/**
 * Mise à jour de la base locale (WAMP) à partir du dump assurappci.sql.
 *
 *     php scripts/maj-base.php
 *
 * Les fonctionnalités Annonces et Statistiques ont été retirées : aucune vue,
 * aucun index ni aucune table supplémentaire ne sont créés par ce script.
 * Il vérifie simplement la connexion à la base et affiche son bilan.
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
    echo "Aucune migration de schéma requise (annonces et statistiques retirées).\n";
    exit(0);
} catch (Throwable $e) {
    fwrite(STDERR, 'ERREUR : ' . $e->getMessage() . "\n");
    exit(1);
}
