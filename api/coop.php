<?php
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

$pdo = get_db();
$user = require_auth_user($pdo);
$action = $_GET['action'] ?? 'poll';
$driver = $CONFIG['driver'] ?? 'mysql';

function generate_invite_code(): string {
    $chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    $out = 'KBN';
    for ($i = 0; $i < 4; $i++) {
        $out .= $chars[random_int(0, strlen($chars) - 1)];
    }
    return $out;
}

function build_room_payload(PDO $pdo, string $inviteCode, int $viewerId): ?array {
    $rStmt = $pdo->prepare(
        'SELECT r.invite_code, r.host_user_id, r.farm_name, u.username AS host_username
         FROM coop_rooms r
         INNER JOIN users u ON u.id = r.host_user_id
         WHERE r.invite_code = :code
         LIMIT 1'
    );
    $rStmt->execute([':code' => $inviteCode]);
    $room = $rStmt->fetch();
    if (!$room) {
        return null;
    }

    $mStmt = $pdo->prepare(
        'SELECT m.user_id, u.username, m.role, m.shirt_color, m.last_active_at
         FROM coop_members m
         INNER JOIN users u ON u.id = m.user_id
         WHERE m.invite_code = :code
         ORDER BY m.role DESC, u.username ASC'
    );
    $mStmt->execute([':code' => $inviteCode]);
    $members = [];
    foreach ($mStmt->fetchAll() as $row) {
        $members[] = [
            'userId' => (int)$row['user_id'],
            'username' => (string)$row['username'],
            'role' => (string)$row['role'],
            'shirtColor' => (string)$row['shirt_color'],
            'lastActiveAt' => (int)$row['last_active_at'],
        ];
    }

    $aStmt = $pdo->prepare(
        'SELECT id, actor_name, action_type, message, created_at
         FROM coop_actions
         WHERE invite_code = :code
         ORDER BY id DESC
         LIMIT 20'
    );
    $aStmt->execute([':code' => $inviteCode]);
    $actions = [];
    foreach (array_reverse($aStmt->fetchAll()) as $row) {
        $actions[] = [
            'id' => (int)$row['id'],
            'actorName' => (string)$row['actor_name'],
            'actionType' => (string)$row['action_type'],
            'message' => (string)$row['message'],
            'createdAt' => (string)$row['created_at'],
        ];
    }

    return [
        'inviteCode' => (string)$room['invite_code'],
        'hostUserId' => (int)$room['host_user_id'],
        'hostUsername' => (string)$room['host_username'],
        'farmName' => (string)$room['farm_name'],
        'role' => ((int)$room['host_user_id'] === $viewerId) ? 'host' : 'helper',
        'members' => $members,
        'recentActions' => $actions,
    ];
}

function upsert_member(PDO $pdo, string $driver, string $code, int $uid, string $role, string $color): void {
    $now = time();
    if ($driver === 'sqlite') {
        $st = $pdo->prepare(
            'INSERT INTO coop_members (invite_code, user_id, role, shirt_color, last_active_at)
             VALUES (:c, :u, :r, :col, :ts)
             ON CONFLICT(invite_code, user_id) DO UPDATE SET
               role = excluded.role,
               shirt_color = excluded.shirt_color,
               last_active_at = excluded.last_active_at'
        );
    } else {
        $st = $pdo->prepare(
            'INSERT INTO coop_members (invite_code, user_id, role, shirt_color, last_active_at)
             VALUES (:c, :u, :r, :col, :ts)
             ON DUPLICATE KEY UPDATE
               role = VALUES(role),
               shirt_color = VALUES(shirt_color),
               last_active_at = VALUES(last_active_at)'
        );
    }
    $st->execute([':c' => $code, ':u' => $uid, ':r' => $role, ':col' => $color, ':ts' => $now]);
}

function find_user_room_code(PDO $pdo, int $uid): ?string {
    $st = $pdo->prepare('SELECT invite_code FROM coop_members WHERE user_id = :u LIMIT 1');
    $st->execute([':u' => $uid]);
    $row = $st->fetch();
    return $row ? (string)$row['invite_code'] : null;
}

if ($action === 'create' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $body = read_json_body();
    $farmName = substr(trim((string)($body['farmName'] ?? $user['farmName'])), 0, 60);
    $shirtColor = substr(trim((string)($body['shirtColor'] ?? '#d97706')), 0, 16);

    // Check if host already has a room
    $existing = $pdo->prepare('SELECT invite_code FROM coop_rooms WHERE host_user_id = :uid LIMIT 1');
    $existing->execute([':uid' => $user['id']]);
    $row = $existing->fetch();
    if ($row) {
        $code = (string)$row['invite_code'];
        $upd = $pdo->prepare('UPDATE coop_rooms SET farm_name = :fn WHERE invite_code = :c');
        $upd->execute([':fn' => $farmName, ':c' => $code]);
    } else {
        // Leave any previous helper room first
        $del = $pdo->prepare('DELETE FROM coop_members WHERE user_id = :uid');
        $del->execute([':uid' => $user['id']]);

        $code = generate_invite_code();
        $ins = $pdo->prepare(
            'INSERT INTO coop_rooms (invite_code, host_user_id, farm_name) VALUES (:c, :uid, :fn)'
        );
        $ins->execute([':c' => $code, ':uid' => $user['id'], ':fn' => $farmName]);
    }

    upsert_member($pdo, $driver, $code, $user['id'], 'host', $shirtColor);
    json_response(['ok' => true, 'room' => build_room_payload($pdo, $code, $user['id'])]);
}

if ($action === 'join' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $body = read_json_body();
    $code = strtoupper(trim((string)($body['inviteCode'] ?? '')));
    $shirtColor = substr(trim((string)($body['shirtColor'] ?? '#2563eb')), 0, 16);

    $chk = $pdo->prepare('SELECT invite_code, host_user_id FROM coop_rooms WHERE invite_code = :c LIMIT 1');
    $chk->execute([':c' => $code]);
    $room = $chk->fetch();
    if (!$room) {
        json_response(['ok' => false, 'error' => 'Kode undangan tidak ditemukan.'], 404);
    }

    // Remove previous membership if in another room
    $del = $pdo->prepare('DELETE FROM coop_members WHERE user_id = :uid AND invite_code != :c');
    $del->execute([':uid' => $user['id'], ':c' => $code]);

    $role = ((int)$room['host_user_id'] === $user['id']) ? 'host' : 'helper';
    upsert_member($pdo, $driver, $code, $user['id'], $role, $shirtColor);

    $log = $pdo->prepare(
        'INSERT INTO coop_actions (invite_code, actor_user_id, actor_name, action_type, message)
         VALUES (:c, :uid, :name, :type, :msg)'
    );
    $log->execute([
        ':c' => $code,
        ':uid' => $user['id'],
        ':name' => $user['username'],
        ':type' => 'chat',
        ':msg' => 'bergabung untuk gotong royong berkebun! 🤝',
    ]);

    json_response(['ok' => true, 'room' => build_room_payload($pdo, $code, $user['id'])]);
}

if ($action === 'poll' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $code = find_user_room_code($pdo, $user['id']);
    if (!$code) {
        json_response(['ok' => true, 'room' => null]);
    }
    $hb = $pdo->prepare(
        'UPDATE coop_members SET last_active_at = :ts WHERE invite_code = :c AND user_id = :uid'
    );
    $hb->execute([':ts' => time(), ':c' => $code, ':uid' => $user['id']]);
    json_response(['ok' => true, 'room' => build_room_payload($pdo, $code, $user['id'])]);
}

if ($action === 'help' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $code = find_user_room_code($pdo, $user['id']);
    if (!$code) {
        json_response(['ok' => false, 'error' => 'Belum tergabung di ruang Co-op.'], 400);
    }
    $body = read_json_body();
    $type = (string)($body['actionType'] ?? 'chat');
    $allowed = ['water_all', 'feed_all', 'harvest_boost', 'chat'];
    if (!in_array($type, $allowed, true)) {
        json_response(['ok' => false, 'error' => 'Aksi Co-op tidak dikenal.'], 400);
    }
    $msg = substr(trim((string)($body['message'] ?? '')), 0, 180);
    if ($msg === '') {
        $msg = match ($type) {
            'water_all' => 'membantu menyiram seluruh petak kebun! 💧',
            'feed_all' => 'membantu memberi pakan semua ternak! 🥣',
            'harvest_boost' => 'membantu panen & mempercepat pertumbuhan (+35%)! 🌾',
            default => 'menyapa teman kebun! 👋',
        };
    }

    $ins = $pdo->prepare(
        'INSERT INTO coop_actions (invite_code, actor_user_id, actor_name, action_type, message)
         VALUES (:c, :uid, :name, :type, :msg)'
    );
    $ins->execute([
        ':c' => $code,
        ':uid' => $user['id'],
        ':name' => $user['username'],
        ':type' => $type,
        ':msg' => $msg,
    ]);

    json_response(['ok' => true, 'room' => build_room_payload($pdo, $code, $user['id'])]);
}

if ($action === 'leave' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $code = find_user_room_code($pdo, $user['id']);
    if ($code) {
        $chk = $pdo->prepare('SELECT host_user_id FROM coop_rooms WHERE invite_code = :c LIMIT 1');
        $chk->execute([':c' => $code]);
        $row = $chk->fetch();
        if ($row && (int)$row['host_user_id'] === $user['id']) {
            $delR = $pdo->prepare('DELETE FROM coop_rooms WHERE invite_code = :c');
            $delR->execute([':c' => $code]);
        } else {
            $delM = $pdo->prepare('DELETE FROM coop_members WHERE invite_code = :c AND user_id = :uid');
            $delM->execute([':c' => $code, ':uid' => $user['id']]);
        }
    }
    json_response(['ok' => true, 'room' => null]);
}

json_response(['ok' => false, 'error' => 'Aksi Co-op tidak valid.'], 400);
