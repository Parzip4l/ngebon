<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$configFile = __DIR__ . '/config.php';
if (!file_exists($configFile)) {
    $configFile = __DIR__ . '/config.example.php';
}
$CONFIG = require $configFile;

function json_response(array $payload, int $status = 200): void {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

function read_json_body(): array {
    $raw = file_get_contents('php://input');
    if (!$raw) {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function get_bearer_token(): ?string {
    $header = '';
    if (!empty($_SERVER['HTTP_AUTHORIZATION'])) {
        $header = $_SERVER['HTTP_AUTHORIZATION'];
    } elseif (!empty($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) {
        $header = $_SERVER['REDIRECT_HTTP_AUTHORIZATION'];
    } elseif (function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        foreach ($headers as $k => $v) {
            if (strtolower($k) === 'authorization') {
                $header = $v;
                break;
            }
        }
    }
    if (preg_match('/Bearer\s+([A-Za-z0-9._-]+)/i', $header, $m)) {
        return $m[1];
    }
    return null;
}

function get_db(): PDO {
    global $CONFIG;
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $driver = $CONFIG['driver'] ?? 'mysql';
    try {
        if ($driver === 'sqlite') {
            $path = $CONFIG['sqlite_path'] ?? (__DIR__ . '/data/ngebon.sqlite');
            $dir = dirname($path);
            if (!is_dir($dir)) {
                mkdir($dir, 0755, true);
            }
            $pdo = new PDO('sqlite:' . $path, null, null, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            ]);
            $pdo->exec('PRAGMA foreign_keys = ON;');
            init_sqlite_schema($pdo);
        } else {
            $host = $CONFIG['db_host'] ?? 'localhost';
            $port = $CONFIG['db_port'] ?? '3306';
            $name = $CONFIG['db_name'] ?? '';
            $user = $CONFIG['db_user'] ?? '';
            $pass = $CONFIG['db_pass'] ?? '';
            $dsn = "mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4";
            $pdo = new PDO($dsn, $user, $pass, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]);
        }
    } catch (Throwable $e) {
        json_response([
            'ok' => false,
            'error' => 'Koneksi database gagal. Periksa api/config.php.',
        ], 500);
    }
    return $pdo;
}

function init_sqlite_schema(PDO $pdo): void {
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            recovery_hash TEXT NULL,
            farm_name TEXT NOT NULL DEFAULT 'Kebun Nusantara',
            role TEXT NOT NULL DEFAULT 'player',
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS sessions (
            token TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            expires_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS farm_saves (
            user_id INTEGER PRIMARY KEY,
            farm_name TEXT NOT NULL DEFAULT 'Kebun Nusantara',
            coins INTEGER NOT NULL DEFAULT 650,
            level INTEGER NOT NULL DEFAULT 1,
            day INTEGER NOT NULL DEFAULT 1,
            state_json TEXT NOT NULL,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS coop_rooms (
            invite_code TEXT PRIMARY KEY,
            host_user_id INTEGER NOT NULL UNIQUE,
            farm_name TEXT NOT NULL DEFAULT 'Kebun Nusantara',
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (host_user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS coop_members (
            invite_code TEXT NOT NULL,
            user_id INTEGER NOT NULL,
            role TEXT NOT NULL DEFAULT 'helper',
            shirt_color TEXT NOT NULL DEFAULT '#2563eb',
            last_active_at INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY (invite_code, user_id),
            FOREIGN KEY (invite_code) REFERENCES coop_rooms(invite_code) ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS coop_actions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            invite_code TEXT NOT NULL,
            actor_user_id INTEGER NOT NULL,
            actor_name TEXT NOT NULL,
            action_type TEXT NOT NULL,
            message TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (invite_code) REFERENCES coop_rooms(invite_code) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS friendships (
            user_id INTEGER NOT NULL,
            friend_user_id INTEGER NOT NULL,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (user_id, friend_user_id),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (friend_user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS friend_helps (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            target_user_id INTEGER NOT NULL,
            helper_user_id INTEGER NOT NULL,
            helper_name TEXT NOT NULL,
            action_type TEXT NOT NULL,
            applied INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (target_user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS user_presence (
            user_id INTEGER PRIMARY KEY,
            last_seen_at INTEGER NOT NULL DEFAULT 0,
            last_action TEXT NOT NULL DEFAULT 'active',
            user_agent TEXT NOT NULL DEFAULT '',
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS guest_presence (
            guest_id TEXT PRIMARY KEY,
            farm_name TEXT NOT NULL DEFAULT 'Kebun Tamu',
            level INTEGER NOT NULL DEFAULT 1,
            coins INTEGER NOT NULL DEFAULT 650,
            day INTEGER NOT NULL DEFAULT 1,
            unlocked_plots INTEGER NOT NULL DEFAULT 4,
            animal_count INTEGER NOT NULL DEFAULT 0,
            first_seen_at INTEGER NOT NULL DEFAULT 0,
            last_seen_at INTEGER NOT NULL DEFAULT 0,
            user_agent TEXT NOT NULL DEFAULT ''
        );
    ");
    // Safe migration for existing SQLite databases missing recovery_hash or role
    $cols = $pdo->query("PRAGMA table_info(users)")->fetchAll();
    $hasRec = false;
    $hasRole = false;
    foreach ($cols as $c) {
        if (($c['name'] ?? '') === 'recovery_hash') {
            $hasRec = true;
        }
        if (($c['name'] ?? '') === 'role') {
            $hasRole = true;
        }
    }
    if (!$hasRec) {
        $pdo->exec("ALTER TABLE users ADD COLUMN recovery_hash TEXT NULL");
    }
    if (!$hasRole) {
        $pdo->exec("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'player'");
    }
    $pdo->exec("UPDATE users SET role = 'superadmin' WHERE LOWER(username) = 'sobirin' AND role != 'superadmin'");
}

function is_superadmin_username(string $username): bool {
    global $CONFIG;
    $list = $CONFIG['superadmin_usernames'] ?? ['sobirin'];
    if (!is_array($list) || count($list) === 0) {
        $list = ['sobirin'];
    }
    $needle = strtolower(trim($username));
    if ($needle === '') {
        return false;
    }
    foreach ($list as $allowed) {
        if (strtolower(trim((string)$allowed)) === $needle) {
            return true;
        }
    }
    return false;
}

function ensure_user_role_column(PDO $pdo): bool {
    global $CONFIG;
    static $ready = null;
    if ($ready !== null) {
        return $ready;
    }
    $driver = $CONFIG['driver'] ?? 'mysql';
    if ($driver === 'sqlite') {
        $ready = true;
        return true;
    }
    try {
        $col = $pdo->query("SHOW COLUMNS FROM users LIKE 'role'")->fetch();
        if (!$col) {
            $pdo->exec("ALTER TABLE users ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'player' AFTER farm_name");
        }
        $pdo->exec("UPDATE users SET role = 'superadmin' WHERE LOWER(username) = 'sobirin' AND role != 'superadmin'");
        $ready = true;
    } catch (Throwable $e) {
        $ready = false;
    }
    return $ready;
}

function is_user_superadmin(string $username, ?string $role = null): bool {
    if ($role !== null && strtolower(trim($role)) === 'superadmin') {
        return true;
    }
    return is_superadmin_username($username);
}

function ensure_presence_table(PDO $pdo): bool {
    global $CONFIG;
    static $ready = null;
    if ($ready !== null) {
        return $ready;
    }
    $driver = $CONFIG['driver'] ?? 'mysql';
    if ($driver === 'sqlite') {
        $ready = true;
        return true;
    }
    try {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS user_presence (
                user_id INT UNSIGNED NOT NULL PRIMARY KEY,
                last_seen_at INT UNSIGNED NOT NULL DEFAULT 0,
                last_action VARCHAR(32) NOT NULL DEFAULT 'active',
                user_agent VARCHAR(180) NOT NULL DEFAULT '',
                INDEX idx_user_presence_seen (last_seen_at),
                CONSTRAINT fk_user_presence_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
        $ready = true;
    } catch (Throwable $e) {
        $ready = false;
    }
    return $ready;
}

function ensure_guest_presence_table(PDO $pdo): bool {
    global $CONFIG;
    static $ready = null;
    if ($ready !== null) {
        return $ready;
    }
    $driver = $CONFIG['driver'] ?? 'mysql';
    if ($driver === 'sqlite') {
        $ready = true;
        return true;
    }
    try {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS guest_presence (
                guest_id VARCHAR(48) NOT NULL PRIMARY KEY,
                farm_name VARCHAR(80) NOT NULL DEFAULT 'Kebun Tamu',
                level INT NOT NULL DEFAULT 1,
                coins BIGINT NOT NULL DEFAULT 650,
                day INT NOT NULL DEFAULT 1,
                unlocked_plots INT NOT NULL DEFAULT 4,
                animal_count INT NOT NULL DEFAULT 0,
                first_seen_at INT UNSIGNED NOT NULL DEFAULT 0,
                last_seen_at INT UNSIGNED NOT NULL DEFAULT 0,
                user_agent VARCHAR(180) NOT NULL DEFAULT '',
                INDEX idx_guest_presence_seen (last_seen_at)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
        $ready = true;
    } catch (Throwable $e) {
        $ready = false;
    }
    return $ready;
}

function touch_user_presence(PDO $pdo, int $userId, string $action = 'active'): void {
    global $CONFIG;
    if ($userId <= 0 || !ensure_presence_table($pdo)) {
        return;
    }
    $driver = $CONFIG['driver'] ?? 'mysql';
    $now = time();
    $act = substr(preg_replace('/[^a-zA-Z0-9_:-]/', '', $action) ?: 'active', 0, 32);
    $ua = substr(trim((string)($_SERVER['HTTP_USER_AGENT'] ?? '')), 0, 180);
    try {
        if ($driver === 'sqlite') {
            $st = $pdo->prepare(
                'INSERT INTO user_presence (user_id, last_seen_at, last_action, user_agent)
                 VALUES (:uid, :ts, :act, :ua)
                 ON CONFLICT(user_id) DO UPDATE SET
                   last_seen_at = excluded.last_seen_at,
                   last_action = excluded.last_action,
                   user_agent = CASE WHEN excluded.user_agent != "" THEN excluded.user_agent ELSE user_presence.user_agent END'
            );
        } else {
            $st = $pdo->prepare(
                'INSERT INTO user_presence (user_id, last_seen_at, last_action, user_agent)
                 VALUES (:uid, :ts, :act, :ua)
                 ON DUPLICATE KEY UPDATE
                   last_seen_at = VALUES(last_seen_at),
                   last_action = VALUES(last_action),
                   user_agent = IF(VALUES(user_agent) != "", VALUES(user_agent), user_agent)'
            );
        }
        $st->execute([':uid' => $userId, ':ts' => $now, ':act' => $act, ':ua' => $ua]);
    } catch (Throwable $e) {
        // Presence tracking must never interrupt gameplay APIs
    }
}

function require_auth_user(PDO $pdo): array {
    $token = get_bearer_token();
    if (!$token) {
        json_response(['ok' => false, 'error' => 'Belum login.'], 401);
    }
    $hasRoleCol = ensure_user_role_column($pdo);
    $roleSelect = $hasRoleCol ? ', u.role' : '';
    $stmt = $pdo->prepare(
        "SELECT u.id, u.username, u.farm_name{$roleSelect}, s.expires_at
         FROM sessions s
         INNER JOIN users u ON u.id = s.user_id
         WHERE s.token = :token
         LIMIT 1"
    );
    $stmt->execute([':token' => $token]);
    $row = $stmt->fetch();
    if (!$row) {
        json_response(['ok' => false, 'error' => 'Sesi tidak valid.'], 401);
    }
    if (strtotime((string)$row['expires_at']) < time()) {
        $del = $pdo->prepare('DELETE FROM sessions WHERE token = :token');
        $del->execute([':token' => $token]);
        json_response(['ok' => false, 'error' => 'Sesi login telah berakhir.'], 401);
    }
    $uid = (int)$row['id'];
    $uname = (string)$row['username'];
    $role = isset($row['role']) ? (string)$row['role'] : (is_superadmin_username($uname) ? 'superadmin' : 'player');
    $isSuper = is_user_superadmin($uname, $role);
    $script = basename((string)($_SERVER['SCRIPT_NAME'] ?? 'api'), '.php');
    $subAct = (string)($_GET['action'] ?? '');
    $presenceLabel = $subAct !== '' ? "{$script}:{$subAct}" : $script;
    touch_user_presence($pdo, $uid, $presenceLabel);

    return [
        'id' => $uid,
        'username' => $uname,
        'farmName' => (string)$row['farm_name'],
        'role' => $isSuper ? 'superadmin' : $role,
        'isSuperadmin' => $isSuper,
        'token' => $token,
    ];
}

function load_user_save(PDO $pdo, int $userId): ?array {
    $stmt = $pdo->prepare('SELECT state_json FROM farm_saves WHERE user_id = :uid LIMIT 1');
    $stmt->execute([':uid' => $userId]);
    $row = $stmt->fetch();
    if (!$row || empty($row['state_json'])) {
        return null;
    }
    $decoded = json_decode((string)$row['state_json'], true);
    return is_array($decoded) ? $decoded : null;
}

function get_default_friend_username(): string {
    global $CONFIG;
    $explicit = trim((string)($CONFIG['default_friend_username'] ?? ''));
    if ($explicit !== '') {
        return $explicit;
    }
    $admins = $CONFIG['superadmin_usernames'] ?? ['sobirin'];
    if (is_array($admins) && !empty($admins[0])) {
        return trim((string)$admins[0]);
    }
    return 'sobirin';
}

function auto_friend_default_mentor(PDO $pdo, int $newUserId): ?string {
    global $CONFIG;
    $mentorName = get_default_friend_username();
    if ($mentorName === '') {
        return null;
    }
    try {
        $st = $pdo->prepare('SELECT id, username FROM users WHERE LOWER(username) = LOWER(:u) LIMIT 1');
        $st->execute([':u' => $mentorName]);
        $mentor = $st->fetch();
        if (!$mentor) {
            return null;
        }
        $mentorId = (int)$mentor['id'];
        if ($mentorId <= 0 || $mentorId === $newUserId) {
            return null;
        }
        $driver = $CONFIG['driver'] ?? 'mysql';
        $sql = $driver === 'sqlite'
            ? 'INSERT OR IGNORE INTO friendships (user_id, friend_user_id) VALUES (:a, :b)'
            : 'INSERT IGNORE INTO friendships (user_id, friend_user_id) VALUES (:a, :b)';
        $ins = $pdo->prepare($sql);
        $ins->execute([':a' => $newUserId, ':b' => $mentorId]);
        $ins->execute([':a' => $mentorId, ':b' => $newUserId]);
        return (string)$mentor['username'];
    } catch (Throwable $e) {
        return null;
    }
}
