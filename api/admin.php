<?php
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

$pdo = get_db();
$user = require_auth_user($pdo);

if (empty($user['isSuperadmin'])) {
    json_response([
        'ok' => false,
        'error' => 'Akses ditolak. Halaman ini khusus Superadmin.',
    ], 403);
}

$action = $_GET['action'] ?? 'overview';

function parse_device_label(string $ua): string {
    if ($ua === '') {
        return '-';
    }
    $lower = strtolower($ua);
    if (str_contains($lower, 'ipad') || str_contains($lower, 'tablet')) {
        return 'Tablet';
    }
    if (
        str_contains($lower, 'mobile') ||
        str_contains($lower, 'android') ||
        str_contains($lower, 'iphone')
    ) {
        return 'Mobile';
    }
    return 'Desktop';
}

function parse_sql_ts(?string $val): int {
    if (!$val) {
        return 0;
    }
    $ts = strtotime($val);
    return $ts !== false ? $ts : 0;
}

if ($action === 'overview' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $now = time();
    $onlineCutoff = $now - 120;      // Online sekarang: aktif <= 2 menit lalu
    $idleCutoff = $now - 900;        // Baru saja aktif: <= 15 menit lalu
    $todayCutoff = $now - 86400;     // Aktif 24 jam terakhir
    $weekCutoff = $now - (7 * 86400); // Aktif 7 hari terakhir

    $hasPresence = ensure_presence_table($pdo);

    // Ambil data presence (jika tabel tersedia)
    $presenceMap = [];
    if ($hasPresence) {
        try {
            $pRows = $pdo->query('SELECT user_id, last_seen_at, last_action, user_agent FROM user_presence')->fetchAll();
            foreach ($pRows as $pr) {
                $presenceMap[(int)$pr['user_id']] = [
                    'lastSeenAt' => (int)$pr['last_seen_at'],
                    'lastAction' => (string)($pr['last_action'] ?? ''),
                    'userAgent' => (string)($pr['user_agent'] ?? ''),
                ];
            }
        } catch (Throwable $e) {
            $presenceMap = [];
        }
    }

    // Ambil sesi login aktif (belum expired)
    $sessionCountMap = [];
    $sessionLastLoginMap = [];
    $activeSessionsTotal = 0;
    $nowSql = date('Y-m-d H:i:s', $now);
    $sStmt = $pdo->prepare(
        'SELECT user_id, created_at FROM sessions WHERE expires_at > :now'
    );
    $sStmt->execute([':now' => $nowSql]);
    foreach ($sStmt->fetchAll() as $sr) {
        $uid = (int)$sr['user_id'];
        $activeSessionsTotal++;
        $sessionCountMap[$uid] = ($sessionCountMap[$uid] ?? 0) + 1;
        $ts = parse_sql_ts((string)$sr['created_at']);
        if ($ts > ($sessionLastLoginMap[$uid] ?? 0)) {
            $sessionLastLoginMap[$uid] = $ts;
        }
    }

    // Ambil data Co-op rooms & members
    $coopRoomCount = (int)$pdo->query('SELECT COUNT(*) FROM coop_rooms')->fetchColumn();
    $coopMap = [];
    $onlineCoopMembers = 0;
    foreach ($pdo->query('SELECT invite_code, user_id, role, last_active_at FROM coop_members')->fetchAll() as $cm) {
        $uid = (int)$cm['user_id'];
        $ts = (int)$cm['last_active_at'];
        $coopMap[$uid] = [
            'inviteCode' => (string)$cm['invite_code'],
            'role' => (string)$cm['role'],
            'lastActiveAt' => $ts,
        ];
        if ($ts >= $onlineCutoff) {
            $onlineCoopMembers++;
        }
    }

    // Ambil seluruh user + save-nya
    $hasRoleCol = ensure_user_role_column($pdo);
    $roleSelect = $hasRoleCol ? ', u.role' : '';
    $uRows = $pdo->query(
        "SELECT u.id, u.username, u.farm_name{$roleSelect}, u.created_at,
                fs.farm_name AS save_farm_name, fs.coins, fs.level, fs.day,
                fs.state_json, fs.updated_at AS save_updated_at
         FROM users u
         LEFT JOIN farm_saves fs ON fs.user_id = u.id
         ORDER BY u.id DESC"
    )->fetchAll();

    // Siapkan bucket pendaftaran 7 hari terakhir (dari 6 hari lalu sampai hari ini)
    $regBuckets = [];
    $dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    for ($i = 6; $i >= 0; $i--) {
        $dayTs = strtotime("-{$i} days", $now);
        $dateKey = date('Y-m-d', $dayTs);
        $dow = (int)date('w', $dayTs);
        $regBuckets[$dateKey] = [
            'date' => $dateKey,
            'label' => $dayNames[$dow] . ' ' . date('d/m', $dayTs),
            'count' => 0,
        ];
    }

    // Distribusi level 1..10
    $levelBuckets = [];
    for ($lv = 1; $lv <= 10; $lv++) {
        $levelBuckets[$lv] = 0;
    }

    $onlineNow = 0;
    $idle15m = 0;
    $activeToday = 0;
    $active7d = 0;
    $newUsersToday = 0;
    $newUsers7d = 0;
    $playersWithSave = 0;
    $totalCoinsEconomy = 0;
    $totalPalmHectares = 0;
    $levelSum = 0;
    $maxLevel = 1;
    $players = [];

    foreach ($uRows as $row) {
        $uid = (int)$row['id'];
        $uname = (string)$row['username'];
        $createdAtStr = (string)($row['created_at'] ?? '');
        $createdTs = parse_sql_ts($createdAtStr);
        $saveUpdatedStr = (string)($row['save_updated_at'] ?? '');
        $saveUpdatedTs = parse_sql_ts($saveUpdatedStr);
        $hasSave = !empty($row['state_json']);

        $level = max(1, (int)($row['level'] ?? 1));
        $coins = (int)($row['coins'] ?? 650);
        $day = max(1, (int)($row['day'] ?? 1));

        $snap = [];
        if ($hasSave) {
            $decoded = json_decode((string)$row['state_json'], true);
            if (is_array($decoded)) {
                $snap = $decoded;
            }
        }

        // Ambil lastSavedAt dari JSON juga (ms -> s)
        $snapSavedTs = 0;
        if (!empty($snap['lastSavedAt']) && is_numeric($snap['lastSavedAt'])) {
            $snapSavedTs = (int)floor(((float)$snap['lastSavedAt']) / 1000);
        }

        $pres = $presenceMap[$uid] ?? null;
        $coop = $coopMap[$uid] ?? null;
        $lastSeenTs = max(
            $pres ? (int)$pres['lastSeenAt'] : 0,
            $saveUpdatedTs,
            $snapSavedTs,
            $coop ? (int)$coop['lastActiveAt'] : 0,
            $sessionLastLoginMap[$uid] ?? 0,
            $createdTs
        );

        if ($lastSeenTs >= $onlineCutoff) {
            $status = 'online';
            $onlineNow++;
            $idle15m++;
            $activeToday++;
            $active7d++;
        } elseif ($lastSeenTs >= $idleCutoff) {
            $status = 'idle';
            $idle15m++;
            $activeToday++;
            $active7d++;
        } elseif ($lastSeenTs >= $todayCutoff) {
            $status = 'today';
            $activeToday++;
            $active7d++;
        } else {
            $status = 'offline';
            if ($lastSeenTs >= $weekCutoff) {
                $active7d++;
            }
        }

        if ($createdTs >= $todayCutoff) {
            $newUsersToday++;
        }
        if ($createdTs >= $weekCutoff) {
            $newUsers7d++;
        }
        if ($createdTs > 0) {
            $dk = date('Y-m-d', $createdTs);
            if (isset($regBuckets[$dk])) {
                $regBuckets[$dk]['count']++;
            }
        }

        if ($hasSave) {
            $playersWithSave++;
        }

        $totalCoinsEconomy += $coins;
        $levelSum += $level;
        if ($level > $maxLevel) {
            $maxLevel = $level;
        }
        $lvBucketKey = min(10, max(1, $level));
        $levelBuckets[$lvBucketKey]++;

        // Ringkasan progress dari state_json
        $unlockedPlots = 4;
        if (!empty($snap['plots']) && is_array($snap['plots'])) {
            $unlockedPlots = 0;
            foreach ($snap['plots'] as $pl) {
                if (!empty($pl['unlocked'])) {
                    $unlockedPlots++;
                }
            }
        }
        $animalCount = (!empty($snap['animals']) && is_array($snap['animals'])) ? count($snap['animals']) : 0;
        $staffCount = (!empty($snap['staff']) && is_array($snap['staff'])) ? count($snap['staff']) : 0;
        $questsClaimed = (!empty($snap['claimedQuests']) && is_array($snap['claimedQuests'])) ? count($snap['claimedQuests']) : 0;
        $iotCount = 0;
        if (!empty($snap['iotUnlocked']) && is_array($snap['iotUnlocked'])) {
            foreach ($snap['iotUnlocked'] as $v) {
                if (!empty($v)) {
                    $iotCount++;
                }
            }
        }
        $palmHa = (int)($snap['palmEstate']['hectares'] ?? 0);
        $totalPalmHectares += $palmHa;
        $houseTier = (int)($snap['farmhouse']['tier'] ?? 1);
        $storageLevel = (int)($snap['storageLevel'] ?? 1);

        $players[] = [
            'id' => $uid,
            'username' => $uname,
            'isSuperadmin' => is_user_superadmin($uname, isset($row['role']) ? (string)$row['role'] : null),
            'farmName' => (string)($row['save_farm_name'] ?: $row['farm_name']),
            'level' => $level,
            'coins' => $coins,
            'day' => $day,
            'hasSave' => $hasSave,
            'status' => $status,
            'lastSeenAt' => $lastSeenTs,
            'lastAction' => $pres ? $pres['lastAction'] : ($hasSave ? 'save' : 'register'),
            'device' => $pres ? parse_device_label($pres['userAgent']) : '-',
            'createdAt' => $createdAtStr,
            'createdAtTs' => $createdTs,
            'activeSessions' => $sessionCountMap[$uid] ?? 0,
            'coopCode' => $coop ? $coop['inviteCode'] : null,
            'palmHectares' => $palmHa,
            'houseTier' => $houseTier,
            'storageLevel' => $storageLevel,
            'unlockedPlots' => $unlockedPlots,
            'animalCount' => $animalCount,
            'staffCount' => $staffCount,
            'iotCount' => $iotCount,
            'questsClaimed' => $questsClaimed,
        ];
    }

    // Urutkan: online dulu, lalu berdasarkan lastSeenAt terbaru
    $statusRank = ['online' => 0, 'idle' => 1, 'today' => 2, 'offline' => 3];
    usort($players, function (array $a, array $b) use ($statusRank): int {
        $ra = $statusRank[$a['status']] ?? 9;
        $rb = $statusRank[$b['status']] ?? 9;
        if ($ra !== $rb) {
            return $ra <=> $rb;
        }
        return $b['lastSeenAt'] <=> $a['lastSeenAt'];
    });

    $totalUsers = count($players);
    $levelDistribution = [];
    foreach ($levelBuckets as $lv => $cnt) {
        $levelDistribution[] = ['level' => $lv, 'count' => $cnt];
    }

    // Ambil data Tamu (Guest) dari guest_presence
    $guestsOnlineNow = 0;
    $guestsActive15m = 0;
    $guestsActiveToday = 0;
    $guests = [];
    if (ensure_guest_presence_table($pdo)) {
        try {
            $gRows = $pdo->query(
                'SELECT guest_id, farm_name, level, coins, day, unlocked_plots, animal_count,
                        first_seen_at, last_seen_at, user_agent
                 FROM guest_presence
                 ORDER BY last_seen_at DESC
                 LIMIT 200'
            )->fetchAll();
            foreach ($gRows as $gr) {
                $gid = (string)$gr['guest_id'];
                $gLast = (int)$gr['last_seen_at'];
                $gFirst = (int)$gr['first_seen_at'];
                if ($gLast >= $onlineCutoff) {
                    $gStatus = 'online';
                    $guestsOnlineNow++;
                    $guestsActive15m++;
                    $guestsActiveToday++;
                } elseif ($gLast >= $idleCutoff) {
                    $gStatus = 'idle';
                    $guestsActive15m++;
                    $guestsActiveToday++;
                } elseif ($gLast >= $todayCutoff) {
                    $gStatus = 'today';
                    $guestsActiveToday++;
                } else {
                    $gStatus = 'offline';
                }
                $shortCode = strtoupper(substr(preg_replace('/^gst_/', '', $gid) ?: $gid, 0, 6));
                $guests[] = [
                    'guestId' => $gid,
                    'shortCode' => $shortCode,
                    'farmName' => (string)($gr['farm_name'] ?: 'Kebun Tamu'),
                    'level' => max(1, (int)$gr['level']),
                    'coins' => (int)$gr['coins'],
                    'day' => max(1, (int)$gr['day']),
                    'unlockedPlots' => (int)$gr['unlocked_plots'],
                    'animalCount' => (int)$gr['animal_count'],
                    'status' => $gStatus,
                    'firstSeenAt' => $gFirst,
                    'lastSeenAt' => $gLast,
                    'device' => parse_device_label((string)($gr['user_agent'] ?? '')),
                ];
            }
        } catch (Throwable $e) {
            $guests = [];
        }
    }

    json_response([
        'ok' => true,
        'serverTime' => $now,
        'serverDate' => date('Y-m-d H:i:s', $now),
        'dbDriver' => (string)($CONFIG['driver'] ?? 'mysql'),
        'viewer' => [
            'id' => $user['id'],
            'username' => $user['username'],
        ],
        'summary' => [
            'onlineNow' => $onlineNow,
            'active15m' => $idle15m,
            'activeToday' => $activeToday,
            'active7d' => $active7d,
            'totalUsers' => $totalUsers,
            'playersWithSave' => $playersWithSave,
            'newUsersToday' => $newUsersToday,
            'newUsers7d' => $newUsers7d,
            'activeSessions' => $activeSessionsTotal,
            'activeSessionUsers' => count($sessionCountMap),
            'activeCoopRooms' => $coopRoomCount,
            'onlineCoopMembers' => $onlineCoopMembers,
            'totalCoinsEconomy' => $totalCoinsEconomy,
            'totalPalmHectares' => $totalPalmHectares,
            'avgLevel' => $totalUsers > 0 ? round($levelSum / $totalUsers, 1) : 0,
            'maxLevel' => $maxLevel,
            'guestsOnlineNow' => $guestsOnlineNow,
            'guestsActive15m' => $guestsActive15m,
            'guestsActiveToday' => $guestsActiveToday,
            'guestsTotal' => count($guests),
            'totalOnlineAll' => $onlineNow + $guestsOnlineNow,
        ],
        'registrationsByDay' => array_values($regBuckets),
        'levelDistribution' => $levelDistribution,
        'players' => $players,
        'guests' => $guests,
    ]);
}

json_response(['ok' => false, 'error' => 'Endpoint admin tidak dikenal.'], 400);
