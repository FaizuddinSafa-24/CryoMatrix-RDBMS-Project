<?php
declare(strict_types=1);

function cryoDatabaseConfig(bool $workbench = false): array {
    $workbenchUser = $workbench ? getenv('CRYO_SQL_DB_USER') : false;
    $user = $workbenchUser
        ?: getenv('CRYO_DB_USER')
        ?: getenv('MYSQLUSER')
        ?: '';
    $password = $workbenchUser ? getenv('CRYO_SQL_DB_PASSWORD') : false;
    if ($workbenchUser && $password === false) {
        throw new RuntimeException('Configure the SQL workbench database password.');
    }
    if ($password === false) $password = getenv('CRYO_DB_PASSWORD');
    if ($password === false) $password = getenv('MYSQLPASSWORD') ?: '';
    $dsn = getenv('CRYO_DSN');

    if (!$dsn) {
        $host = getenv('CRYO_DB_HOST') ?: getenv('MYSQLHOST') ?: '127.0.0.1';
        $port = getenv('CRYO_DB_PORT') ?: getenv('MYSQLPORT') ?: '3306';
        $database = getenv('CRYO_DB_NAME') ?: getenv('MYSQLDATABASE') ?: 'cryo_biobank';
        $dsn = "mysql:host={$host};port={$port};dbname={$database};charset=utf8mb4";
    }

    if (!$user) throw new RuntimeException('Configure the database username.');
    return ['dsn'=>$dsn, 'user'=>$user, 'password'=>$password];
}
