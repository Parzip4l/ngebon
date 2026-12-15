<?php
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

$action = $_GET['action'] ?? '';
$pdo = get_db();
$sessionDays = (int)($CONFIG['session_days'] ?? 30);

if ($action === 'register' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $body = read_json_body();
    $username = trim((string)($body['username'] ?? ''));
    $password = (string)($body['password'] ?? '');
    $farmName = trim((string)($body['farmName'] ?? 'Kebun Nusantara'));
    $recoveryCode = trim((string)($body['recoveryCode'] ?? ''));

    if (!preg_match('/^[A-Za-z0-9_.-]{3,32}$/', $username)) {
        json_response([
            'ok' => false,
            'error' => 'Username harus 3–32 karakter (huruf, angka, _, ., -).',
        ], 400);
    }
    if (strlen($password) < 4) {
        json_response([
            'ok' => false,
            'error' => 'Password minimal 4 karakter.',
        ], 400);
    }
    if (strlen($recoveryCode) < 4) {
        json_response([
            'ok' => false,
            'error' => 'Kode pemulihan (untuk reset password) minimal 4 karakter.',
        ], 400);
    }
    if ($farmName === '') {
        $farmName = 'Kebun Nusantara';
    }
    $farmName = substr($farmName, 0, 60);

    $check = $pdo->prepare('SELECT id FROM users WHERE LOWER(username) = LOWER(:u) LIMIT 1');
    $check->execute([':u' => $username]);
    if ($check->fetch()) {
        json_response(['ok' => false, 'error' => 'Username sudah terdaftar.'], 409);
    }

    $hash = password_hash($password, PASSWORD_DEFAULT);
    $recHash = password_hash(strtolower($recoveryCode), PASSWORD_DEFAULT);
    $hasRoleCol = ensure_user_role_column($pdo);
    $assignedRole = is_superadmin_username($username) ? 'superadmin' : 'player';
    if ($hasRoleCol) {
        $ins = $pdo->prepare(
            'INSERT INTO users (username, password_hash, recovery_hash, farm_name, role) VALUES (:u, :h, :rh, :f, :r)'
        );
        $ins->execute([':u' => $username, ':h' => $hash, ':rh' => $recHash, ':f' => $farmName, ':r' => $assignedRole]);
    } else {
        $ins = $pdo->prepare(
            'INSERT INTO users (username, password_hash, recovery_hash, farm_name) VALUES (:u, :h, :rh, :f)'
        );
        $ins->execute([':u' => $username, ':h' => $hash, ':rh' => $recHash, ':f' => $farmName]);
    }
    $userId = (int)$pdo->lastInsertId();
    $autoFriended = auto_friend_default_mentor($pdo, $userId);

    $token = bin2hex(random_bytes(32));
    $expiresAt = date('Y-m-d H:i:s', time() + $sessionDays * 86400);
    $sess = $pdo->prepare(
        'INSERT INTO sessions (token, user_id, expires_at) VALUES (:t, :uid, :exp)'
    );
    $sess->execute([':t' => $token, ':uid' => $userId, ':exp' => $expiresAt]);
    touch_user_presence($pdo, $userId, 'auth:register');

    json_response([
        'ok' => true,
        'token' => $token,
        'user' => [
            'id' => $userId,
            'username' => $username,
            'farmName' => $farmName,
            'role' => $assignedRole,
            'isSuperadmin' => $assignedRole === 'superadmin',
        ],
        'save' => null,
        'autoFriended' => $autoFriended,
    ], 201);
}

if ($action === 'login' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $body = read_json_body();
    $username = trim((string)($body['username'] ?? ''));
    $password = (string)($body['password'] ?? '');

    $hasRoleCol = ensure_user_role_column($pdo);
    $roleSelect = $hasRoleCol ? ', role' : '';
    $stmt = $pdo->prepare(
        "SELECT id, username, password_hash, farm_name{$roleSelect} FROM users WHERE LOWER(username) = LOWER(:u) LIMIT 1"
    );
    $stmt->execute([':u' => $username]);
    $row = $stmt->fetch();

    if (!$row || !password_verify($password, (string)$row['password_hash'])) {
        json_response(['ok' => false, 'error' => 'Username atau password salah.'], 401);
    }

    $userId = (int)$row['id'];
    $token = bin2hex(random_bytes(32));
    $expiresAt = date('Y-m-d H:i:s', time() + $sessionDays * 86400);
    $sess = $pdo->prepare(
        'INSERT INTO sessions (token, user_id, expires_at) VALUES (:t, :uid, :exp)'
    );
    $sess->execute([':t' => $token, ':uid' => $userId, ':exp' => $expiresAt]);
    touch_user_presence($pdo, $userId, 'auth:login');

    $save = load_user_save($pdo, $userId);
    $uname = (string)$row['username'];
    $role = isset($row['role']) ? (string)$row['role'] : (is_superadmin_username($uname) ? 'superadmin' : 'player');
    $isSuper = is_user_superadmin($uname, $role);

    json_response([
        'ok' => true,
        'token' => $token,
        'user' => [
            'id' => $userId,
            'username' => $uname,
            'farmName' => (string)$row['farm_name'],
            'role' => $isSuper ? 'superadmin' : $role,
            'isSuperadmin' => $isSuper,
        ],
        'save' => $save,
    ]);
}

if ($action === 'me' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $user = require_auth_user($pdo);
    $save = load_user_save($pdo, $user['id']);
    json_response([
        'ok' => true,
        'user' => [
            'id' => $user['id'],
            'username' => $user['username'],
            'farmName' => $user['farmName'],
            'role' => $user['role'] ?? 'player',
            'isSuperadmin' => (bool)$user['isSuperadmin'],
        ],
        'save' => $save,
    ]);
}

if ($action === 'logout' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $token = get_bearer_token();
    if ($token) {
        $del = $pdo->prepare('DELETE FROM sessions WHERE token = :t');
        $del->execute([':t' => $token]);
    }
    json_response(['ok' => true]);
}

if ($action === 'reset_password' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $body = read_json_body();
    $username = trim((string)($body['username'] ?? ''));
    $recoveryCode = trim((string)($body['recoveryCode'] ?? ''));
    $newPassword = (string)($body['newPassword'] ?? '');

    if ($username === '' || $recoveryCode === '') {
        json_response(['ok' => false, 'error' => 'Isi username dan kode pemulihan.'], 400);
    }
    if (strlen($newPassword) < 4) {
        json_response(['ok' => false, 'error' => 'Password baru minimal 4 karakter.'], 400);
    }

    $stmt = $pdo->prepare(
        'SELECT id, recovery_hash FROM users WHERE LOWER(username) = LOWER(:u) LIMIT 1'
    );
    $stmt->execute([':u' => $username]);
    $row = $stmt->fetch();
    if (!$row || empty($row['recovery_hash'])) {
        json_response([
            'ok' => false,
            'error' => 'Akun tidak ditemukan atau belum mengatur kode pemulihan.',
        ], 404);
    }
    if (!password_verify(strtolower($recoveryCode), (string)$row['recovery_hash'])) {
        json_response(['ok' => false, 'error' => 'Kode pemulihan salah.'], 401);
    }

    $newHash = password_hash($newPassword, PASSWORD_DEFAULT);
    $upd = $pdo->prepare('UPDATE users SET password_hash = :h WHERE id = :id');
    $upd->execute([':h' => $newHash, ':id' => (int)$row['id']]);
    $clr = $pdo->prepare('DELETE FROM sessions WHERE user_id = :id');
    $clr->execute([':id' => (int)$row['id']]);

    json_response(['ok' => true]);
}

if ($action === 'set_recovery' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $user = require_auth_user($pdo);
    $body = read_json_body();
    $recoveryCode = trim((string)($body['recoveryCode'] ?? ''));
    if (strlen($recoveryCode) < 4) {
        json_response(['ok' => false, 'error' => 'Kode pemulihan minimal 4 karakter.'], 400);
    }
    $recHash = password_hash(strtolower($recoveryCode), PASSWORD_DEFAULT);
    $upd = $pdo->prepare('UPDATE users SET recovery_hash = :rh WHERE id = :id');
    $upd->execute([':rh' => $recHash, ':id' => $user['id']]);
    json_response(['ok' => true]);
}

json_response(['ok' => false, 'error' => 'Endpoint tidak dikenal.'], 400);
