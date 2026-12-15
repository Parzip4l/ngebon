<?php
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['ok' => false, 'error' => 'Gunakan metode POST.'], 405);
}

$pdo = get_db();
if (!ensure_guest_presence_table($pdo)) {
    json_response(['ok' => true, 'tracked' => false]);
}

$body = read_json_body();
$guestId = trim((string)($body['guestId'] ?? ''));
if (!preg_match('/^[A-Za-z0-9_-]{8,48}$/', $guestId)) {
    json_response(['ok' => false, 'error' => 'Guest ID tidak valid.'], 400);
}

$action = (string)($body['action'] ?? 'ping');
if ($action === 'converted') {
    // Guest telah mendaftar / login ke akun terdaftar -> hapus agar tidak terhitung ganda
    $del = $pdo->prepare('DELETE FROM guest_presence WHERE guest_id = :gid');
    $del->execute([':gid' => $guestId]);
    json_response(['ok' => true, 'converted' => true]);
}

$farmName = substr(trim((string)($body['farmName'] ?? 'Kebun Tamu')), 0, 60);
if ($farmName === '') {
    $farmName = 'Kebun Tamu';
}
$level = max(1, min(99, (int)($body['level'] ?? 1)));
$coins = max(0, (int)($body['coins'] ?? 650));
$day = max(1, min(100000, (int)($body['day'] ?? 1)));
$unlockedPlots = max(0, min(12, (int)($body['unlockedPlots'] ?? 4)));
$animalCount = max(0, min(500, (int)($body['animalCount'] ?? 0)));
$now = time();
$ua = substr(trim((string)($_SERVER['HTTP_USER_AGENT'] ?? '')), 0, 180);

$driver = $CONFIG['driver'] ?? 'mysql';
if ($driver === 'sqlite') {
    $stmt = $pdo->prepare(
        'INSERT INTO guest_presence
            (guest_id, farm_name, level, coins, day, unlocked_plots, animal_count, first_seen_at, last_seen_at, user_agent)
         VALUES (:gid, :fn, :lv, :co, :dy, :pl, :an, :fs, :ls, :ua)
         ON CONFLICT(guest_id) DO UPDATE SET
            farm_name = excluded.farm_name,
            level = excluded.level,
            coins = excluded.coins,
            day = excluded.day,
            unlocked_plots = excluded.unlocked_plots,
            animal_count = excluded.animal_count,
            last_seen_at = excluded.last_seen_at,
            user_agent = CASE WHEN excluded.user_agent != "" THEN excluded.user_agent ELSE guest_presence.user_agent END'
    );
} else {
    $stmt = $pdo->prepare(
        'INSERT INTO guest_presence
            (guest_id, farm_name, level, coins, day, unlocked_plots, animal_count, first_seen_at, last_seen_at, user_agent)
         VALUES (:gid, :fn, :lv, :co, :dy, :pl, :an, :fs, :ls, :ua)
         ON DUPLICATE KEY UPDATE
            farm_name = VALUES(farm_name),
            level = VALUES(level),
            coins = VALUES(coins),
            day = VALUES(day),
            unlocked_plots = VALUES(unlocked_plots),
            animal_count = VALUES(animal_count),
            last_seen_at = VALUES(last_seen_at),
            user_agent = IF(VALUES(user_agent) != "", VALUES(user_agent), user_agent)'
    );
}

$stmt->execute([
    ':gid' => $guestId,
    ':fn' => $farmName,
    ':lv' => $level,
    ':co' => $coins,
    ':dy' => $day,
    ':pl' => $unlockedPlots,
    ':an' => $animalCount,
    ':fs' => $now,
    ':ls' => $now,
    ':ua' => $ua,
]);

// Bersihkan data guest lama (> 30 hari tidak aktif) secara berkala ringan
if (random_int(1, 50) === 1) {
    $cutoff = $now - (30 * 86400);
    $prune = $pdo->prepare('DELETE FROM guest_presence WHERE last_seen_at < :cut');
    $prune->execute([':cut' => $cutoff]);
}

json_response(['ok' => true, 'serverTime' => $now]);
