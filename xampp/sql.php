<?php
declare(strict_types=1);
// A developer identity and a separate, database-scoped SQL account are configured
// by the local lab owner. The operational API's credentials are never used here.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function fail(int $status, string $message): void {
    http_response_code($status);
    echo json_encode(['error'=>$message]);
    exit;
}
$user = getenv('CRYO_SQL_USER');
$developer = getenv('CRYO_SQL_DEVELOPER');
if (!$user || !$developer || !in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1','::1'], true)
    || !hash_equals($developer, $_SERVER['REMOTE_USER'] ?? '')) {
    fail(403, 'MariaDB workbench access requires the local developer account configured in xampp/README.md.');
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || ($_SERVER['HTTP_X_CRYO_REQUEST'] ?? '') !== 'sql'
    || strpos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) {
    fail(400, 'Send a query from the SQL workbench.');
}
$body = json_decode(file_get_contents('php://input'),true);
if (!is_array($body)) fail(400, 'Invalid query request.');
try {
    $db = new PDO(getenv('CRYO_DSN') ?: 'mysql:host=localhost;dbname=cryo_biobank;charset=utf8mb4',
        $user, getenv('CRYO_SQL_PASSWORD') ?: '', [
            PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_EMULATE_PREPARES=>false,
            PDO::MYSQL_ATTR_MULTI_STATEMENTS=>false,
            PDO::MYSQL_ATTR_USE_BUFFERED_QUERY=>false,
            PDO::MYSQL_ATTR_LOCAL_INFILE=>false
        ]);
} catch (PDOException $e) {
    fail(503, 'Check the SQL workbench database credentials in the local Apache configuration.');
}
try {
    $db->exec('SET SESSION max_statement_time=5');
    if (($body['op'] ?? '') === 'schema') {
        $schema = $db->query("SELECT TABLE_NAME AS name, IF(TABLE_TYPE='VIEW','view','table') AS kind
            FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE()
            UNION ALL SELECT TRIGGER_NAME,'trigger' FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA=DATABASE()
            UNION ALL SELECT ROUTINE_NAME, LOWER(ROUTINE_TYPE) FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA=DATABASE()
            ORDER BY kind,name")->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode(['schema'=>$schema], JSON_INVALID_UTF8_SUBSTITUTE);
        exit;
    }
    $sql = $body['sql'] ?? null;
    if (!is_string($sql) || !trim($sql) || strlen($sql)>65536) fail(400,'Enter one SQL statement, up to 64 KB.');
    // MariaDB enforces the SQL account's own grants, including EXECUTE per routine.
    $stmt = $db->query($sql);
    $sets = [];
    do {
        $columns = [];
        for ($i=0; $i<$stmt->columnCount(); $i++) $columns[]=$stmt->getColumnMeta($i)['name'];
        $rows = [];
        $more = false;
        if ($columns) {
            while (($row=$stmt->fetch(PDO::FETCH_NUM)) !== false) {
                if (count($rows)===200) { $more=true; break; }
                $rows[]=array_map(static function ($v) {
                    return is_string($v) && strlen($v)>8192 ? substr($v,0,8192).'…' : $v;
                }, $row);
            }
        }
        if ($columns || !$sets) $sets[]=['columns'=>$columns,'rows'=>$rows,'more'=>$more,'changes'=>$stmt->rowCount()];
        if ($more || count($sets)>=20) break;
    } while ($stmt->nextRowset());
    echo json_encode(['sets'=>$sets],JSON_INVALID_UTF8_SUBSTITUTE);
} catch (PDOException $e) {
    fail(422, $e->errorInfo[2] ?? 'MariaDB could not execute this statement.');
}
