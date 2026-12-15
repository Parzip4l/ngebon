<?php
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

$pdo = get_db();
json_response([
    'ok' => true,
    'driver' => $CONFIG['driver'] ?? 'mysql',
    'time' => time(),
]);
