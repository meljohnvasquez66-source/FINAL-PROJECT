<?php
/**
 * Quick database restore script.
 * Restores the database from nniccraft_db_backup.sql
 */
$pdo = new PDO('mysql:host=127.0.0.1;dbname=nniccraft_db;charset=utf8mb4', 'root', '', [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION
]);

$sqlFile = __DIR__ . '/nniccraft_db_backup.sql';
if (!file_exists($sqlFile)) {
    die("Backup file not found at $sqlFile\n");
}

$sql = file_get_contents($sqlFile);
$pdo->exec($sql);
echo "Database successfully restored from $sqlFile!\n";
