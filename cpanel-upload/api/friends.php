<?php
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

$pdo = get_db();
$user = require_auth_user($pdo);
$action = $_GET['action'] ?? 'list';

function summarize_farm_row(array $row, bool $isFriend): array {
    $snap = [];
    if (!empty($row['state_json'])) {
        $decoded = json_decode((string)$row['state_json'], true);
        if (is_array($decoded)) {
            $snap = $decoded;
        }
    }
    $plots = $snap['plots'] ?? [];
    $unlockedPlots = 4;
    if (is_array($plots) && count($plots) > 0) {
        $unlockedPlots = 0;
        foreach ($plots as $p) {
            if (!empty($p['unlocked'])) $unlockedPlots++;
        }
    }
    $animals = $snap['animals'] ?? [];
    $animalCount = is_array($animals) ? count($animals) : 0;
    $houseTier = (int)($snap['farmhouse']['tier'] ?? 1);
    $palmHectares = (int)($snap['palmEstate']['hectares'] ?? 0);

    return [
        'userId' => (int)$row['id'],
        'username' => (string)$row['username'],
        'farmName' => (string)($row['save_farm_name'] ?: $row['farm_name']),
        'level' => (int)($row['level'] ?? 1),
        'coins' => (int)($row['coins'] ?? 650),
        'day' => (int)($row['day'] ?? 1),
        'houseTier' => $houseTier,
        'palmHectares' => $palmHectares,
        'unlockedPlots' => $unlockedPlots,
        'animalCount' => $animalCount,
        'isFriend' => $isFriend,
    ];
}

if ($action === 'list' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $mentorName = get_default_friend_username();
    // Friends list (pin mentor/owner account sobirin at the very top!)
    $fStmt = $pdo->prepare(
        'SELECT u.id, u.username, u.farm_name, fs.farm_name AS save_farm_name,
                fs.coins, fs.level, fs.day, fs.state_json
         FROM friendships fr
         INNER JOIN users u ON u.id = fr.friend_user_id
         LEFT JOIN farm_saves fs ON fs.user_id = u.id
         WHERE fr.user_id = :uid
         ORDER BY CASE WHEN LOWER(u.username) = LOWER(:mentor) THEN 0 ELSE 1 END, fs.level DESC, u.username ASC'
    );
    $fStmt->execute([':uid' => $user['id'], ':mentor' => $mentorName]);
    $friends = [];
    $friendIds = [$user['id']];
    foreach ($fStmt->fetchAll() as $row) {
        $friends[] = summarize_farm_row($row, true);
        $friendIds[] = (int)$row['id'];
    }

    // Discover other players on server (up to 12)
    $dStmt = $pdo->prepare(
        'SELECT u.id, u.username, u.farm_name, fs.farm_name AS save_farm_name,
                fs.coins, fs.level, fs.day, fs.state_json
         FROM users u
         LEFT JOIN farm_saves fs ON fs.user_id = u.id
         WHERE u.id != :uid
         ORDER BY fs.updated_at DESC, u.id DESC
         LIMIT 15'
    );
    $dStmt->execute([':uid' => $user['id']]);
    $discover = [];
    foreach ($dStmt->fetchAll() as $row) {
        if (in_array((int)$row['id'], $friendIds, true)) continue;
        $discover[] = summarize_farm_row($row, false);
    }

    json_response([
        'ok' => true,
        'friends' => $friends,
        'discover' => $discover,
    ]);
}

if ($action === 'add' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $body = read_json_body();
    $targetName = trim((string)($body['username'] ?? ''));
    if ($targetName === '') {
        json_response(['ok' => false, 'error' => 'Masukkan username teman.'], 400);
    }
    $st = $pdo->prepare(
        'SELECT id, username FROM users WHERE LOWER(username) = LOWER(:u) LIMIT 1'
    );
    $st->execute([':u' => $targetName]);
    $target = $st->fetch();
    if (!$target) {
        json_response(['ok' => false, 'error' => 'Username tidak ditemukan.'], 404);
    }
    $targetId = (int)$target['id'];
    if ($targetId === $user['id']) {
        json_response(['ok' => false, 'error' => 'Tidak bisa menambahkan dirimu sendiri.'], 400);
    }

    // Add mutual friendship cleanly
    $driver = $CONFIG['driver'] ?? 'mysql';
    $sql = $driver === 'sqlite'
        ? 'INSERT OR IGNORE INTO friendships (user_id, friend_user_id) VALUES (:a, :b)'
        : 'INSERT IGNORE INTO friendships (user_id, friend_user_id) VALUES (:a, :b)';
    $ins = $pdo->prepare($sql);
    $ins->execute([':a' => $user['id'], ':b' => $targetId]);
    $ins->execute([':a' => $targetId, ':b' => $user['id']]);

    json_response(['ok' => true, 'addedUsername' => (string)$target['username']]);
}

if ($action === 'remove' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $body = read_json_body();
    $friendId = (int)($body['friendUserId'] ?? 0);
    if ($friendId > 0) {
        $del = $pdo->prepare(
            'DELETE FROM friendships WHERE (user_id = :a AND friend_user_id = :b) OR (user_id = :b AND friend_user_id = :a)'
        );
        $del->execute([':a' => $user['id'], ':b' => $friendId]);
    }
    json_response(['ok' => true]);
}

if ($action === 'visit' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $targetId = (int)($_GET['userId'] ?? 0);
    if ($targetId <= 0) {
        json_response(['ok' => false, 'error' => 'User teman tidak valid.'], 400);
    }
    $st = $pdo->prepare(
        'SELECT u.id, u.username, u.farm_name, fs.farm_name AS save_farm_name,
                fs.level, fs.state_json
         FROM users u
         LEFT JOIN farm_saves fs ON fs.user_id = u.id
         WHERE u.id = :id LIMIT 1'
    );
    $st->execute([':id' => $targetId]);
    $row = $st->fetch();
    if (!$row) {
        json_response(['ok' => false, 'error' => 'Kebun teman tidak ditemukan.'], 404);
    }
    $snap = null;
    if (!empty($row['state_json'])) {
        $decoded = json_decode((string)$row['state_json'], true);
        if (is_array($decoded)) $snap = $decoded;
    }

    json_response([
        'ok' => true,
        'friend' => [
            'userId' => (int)$row['id'],
            'username' => (string)$row['username'],
            'farmName' => (string)($row['save_farm_name'] ?: $row['farm_name']),
            'level' => (int)($row['level'] ?? 1),
        ],
        'snapshot' => $snap,
    ]);
}

if ($action === 'help' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $body = read_json_body();
    $targetId = (int)($body['targetUserId'] ?? 0);
    $type = (string)($body['actionType'] ?? '');
    if ($targetId <= 0 || !in_array($type, ['water_all', 'feed_all', 'harvest_boost'], true)) {
        json_response(['ok' => false, 'error' => 'Aksi bantuan tidak valid.'], 400);
    }

    $ins = $pdo->prepare(
        'INSERT INTO friend_helps (target_user_id, helper_user_id, helper_name, action_type, applied)
         VALUES (:tid, :hid, :hname, :type, 0)'
    );
    $ins->execute([
        ':tid' => $targetId,
        ':hid' => $user['id'],
        ':hname' => $user['username'],
        ':type' => $type,
    ]);

    json_response(['ok' => true]);
}

if ($action === 'claim_helps' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $st = $pdo->prepare(
        'SELECT id, helper_name, action_type FROM friend_helps WHERE target_user_id = :uid AND applied = 0 ORDER BY id ASC LIMIT 10'
    );
    $st->execute([':uid' => $user['id']]);
    $rows = $st->fetchAll();
    if (count($rows) > 0) {
        $ids = array_map(fn($r) => (int)$r['id'], $rows);
        $in = implode(',', $ids);
        $pdo->exec("UPDATE friend_helps SET applied = 1 WHERE id IN ({$in})");
    }
    json_response(['ok' => true, 'helps' => $rows]);
}

json_response(['ok' => false, 'error' => 'Endpoint teman tidak dikenal.'], 400);
