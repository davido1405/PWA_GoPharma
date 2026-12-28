<?php
/**
 * Modèle de surcharge locale pour GoPharma (à copier en config/app.local.php).
 *
 * Ce fichier est versionné ; config/app.local.php ne l'est pas et ne doit
 * jamais contenir de secret réel dans le dépôt.
 */

declare(strict_types=1);

return [
    'APP_ENV' => 'local',
    'APP_DEBUG' => false,
    'BDD_HOST' => 'localhost',
    'BDD_PORT' => 3306,
    'BDD_NOM' => 'apiassureappci',
    'BDD_USER' => 'utilisateur_local',
    'BDD_PASS' => '',
];
