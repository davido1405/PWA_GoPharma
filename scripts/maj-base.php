<?php
/**
 * Mise à jour de la base locale (WAMP) à partir du dump assurappci.sql.
 *
 *     php scripts/maj-base.php
 *
 * Opération idempotente : on ne crée que ce qui manque.
 *  - vue        `vue_statistiques_pharmacie`
 *  - index      idx_annonce_date, idx_historique_vue_*, idx_vues_pharmacie_date
 */

declare(strict_types=1);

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

function index_existe(PDO $pdo, string $table, string $index): bool
{
    $stmt = $pdo->prepare(
        'SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = ? AND table_name = ? AND index_name = ?'
    );
    $stmt->execute([BDD_NOM, $table, $index]);
    return (bool) $stmt->fetchColumn();
}

function extraction(string $sql, string $debut, ?string $suite = null): ?string
{
    $pos = strpos($sql, $debut);
    if ($pos === false) {
        return null;
    }
    $reste = substr($sql, $pos);
    if ($suite !== null) {
        $fin = strpos($reste, $suite);
        if ($fin === false) {
            return null;
        }
        $reste = substr($reste, 0, $fin + strlen($suite));
    } else {
        $fin = strpos($reste, ';');
        $reste = $fin === false ? $reste : substr($reste, 0, $fin + 1);
    }
    return $reste;
}

try {
    $pdo = new PDO(
        sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', BDD_HOST, BDD_PORT, BDD_NOM),
        BDD_USER,
        BDD_PASS,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
    );

    if (!is_file(DUMP)) {
        throw new RuntimeException('Dump introuvable : ' . DUMP);
    }
    $sql = file_get_contents(DUMP);
    if ($sql === false) {
        throw new RuntimeException('Lecture du dump impossible.');
    }

    /* 1. Index manquants ----------------------------------------------- */
    $index = [
        ['annonce', 'idx_annonce_date', '`date_publication`'],
        ['historique_vue', 'idx_historique_vue_date', '`date_vue`'],
        ['historique_vue', 'idx_historique_vue_annonce', '`id_annonce`,`date_vue`'],
        ['vues_pharmacie', 'idx_vues_pharmacie_date', '`code_pharmacie`,`date_vue`'],
    ];

    foreach ($index as [$table, $nom, $colonnes]) {
        if (!table_existe($pdo, $table)) {
            $messages[] = "Index $nom : table $table absente (ignoré).";
            continue;
        }
        if (index_existe($pdo, $table, $nom)) {
            $messages[] = "Index $nom : déjà présent.";
            continue;
        }
        $pdo->exec("ALTER TABLE `$table` ADD KEY `$nom` ($colonnes)");
        $messages[] = "Index $nom ajouté sur $table.";
    }

    /* 2. Vue de statistiques ------------------------------------------- */
    $vue = extraction($sql, 'CREATE OR REPLACE VIEW `vue_statistiques_pharmacie` AS');
    if (!$vue) {
        throw new RuntimeException('Définition de vue_statistiques_pharmacie introuvable.');
    }
    $pdo->exec($vue);
    $messages[] = 'Vue vue_statistiques_pharmacie (re)créée.';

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
    exit(0);
} catch (Throwable $e) {
    fwrite(STDERR, 'ERREUR : ' . $e->getMessage() . "\n");
    exit(1);
}
