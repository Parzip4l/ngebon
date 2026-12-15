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
    ");
    // Safe migration for existing SQLite databases missing recovery_hash
    $cols = $pdo->query("PRAGMA table_info(users)")->fetchAll();
    $hasRec = false;
    foreach ($cols as $c) {
        if (($c['name'] ?? '') === 'recovery_hash') {
            $hasRec = true;
            break;
        }
    }
    if (!$hasRec) {
        $pdo->exec("ALTER TABLE users ADD COLUMN recovery_hash TEXT NULL");
    }
}

function require_auth_user(PDO $pdo): array {
    $token = get_bearer_token();
    if (!$token) {
        json_response(['ok' => false, 'error' => 'Belum login.'], 401);
    }
    $stmt = $pdo->prepare(
        'SELECT u.id, u.username, u.farm_name, s.expires_at
         FROM sessions s
         INNER JOIN users u ON u.id = s.user_id
         WHERE s.token = :token
         LIMIT 1'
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
    return [
        'id' => (int)$row['id'],
        'username' => (string)$row['username'],
        'farmName' => (string)$row['farm_name'],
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
