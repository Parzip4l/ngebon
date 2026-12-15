<?php
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['ok' => false, 'error' => 'Gunakan metode POST.'], 405);
}

$pdo = get_db();
$user = require_auth_user($pdo);
$body = read_json_body();
$snapshot = $body['snapshot'] ?? null;

if (!is_array($snapshot)) {
    json_response(['ok' => false, 'error' => 'Data save tidak valid.'], 400);
}

$snapshot['lastSavedAt'] = (int)(microtime(true) * 1000);
$stateJson = json_encode($snapshot, JSON_UNESCAPED_UNICODE);
if ($stateJson === false || strlen($stateJson) > 512000) {
    json_response(['ok' => false, 'error' => 'Ukuran save terlalu besar.'], 400);
}

$farmName = substr(trim((string)($snapshot['farmName'] ?? $user['farmName'])), 0, 60);
$coins = (int)($snapshot['coins'] ?? 0);
$level = (int)($snapshot['level'] ?? 1);
$day = (int)($snapshot['day'] ?? 1);
$nowSql = date('Y-m-d H:i:s');

$driver = $CONFIG['driver'] ?? 'mysql';
if ($driver === 'sqlite') {
    $stmt = $pdo->prepare(
        'INSERT INTO farm_saves (user_id, farm_name, coins, level, day, state_json, updated_at)
         VALUES (:uid, :fn, :c, :l, :d, :js, :upd)
         ON CONFLICT(user_id) DO UPDATE SET
            farm_name = excluded.farm_name,
            coins = excluded.coins,
            level = excluded.level,
            day = excluded.day,
            state_json = excluded.state_json,
            updated_at = excluded.updated_at'
    );
} else {
    $stmt = $pdo->prepare(
        'INSERT INTO farm_saves (user_id, farm_name, coins, level, day, state_json, updated_at)
         VALUES (:uid, :fn, :c, :l, :d, :js, :upd)
         ON DUPLICATE KEY UPDATE
            farm_name = VALUES(farm_name),
            coins = VALUES(coins),
            level = VALUES(level),
            day = VALUES(day),
            state_json = VALUES(state_json),
            updated_at = VALUES(updated_at)'
    );
}

$stmt->execute([
    ':uid' => $user['id'],
    ':fn' => $farmName,
    ':c' => $coins,
    ':l' => $level,
    ':d' => $day,
    ':js' => $stateJson,
    ':upd' => $nowSql,
]);

json_response([
    'ok' => true,
    'savedAt' => $snapshot['lastSavedAt'],
]);
