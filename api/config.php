<?php
/**
 * Konfigurasi aktif Ngebon API.
 * Saat deploy ke cPanel, ubah 'driver' => 'mysql' dan isi kredensial database cPanel Anda.
 */
return [
    'driver' => getenv('NGEBON_DB_DRIVER') ?: 'sqlite',
    'db_host' => getenv('NGEBON_DB_HOST') ?: 'localhost',
    'db_port' => getenv('NGEBON_DB_PORT') ?: '3306',
    'db_name' => getenv('NGEBON_DB_NAME') ?: 'cpaneluser_ngebon',
    'db_user' => getenv('NGEBON_DB_USER') ?: 'cpaneluser_dbuser',
    'db_pass' => getenv('NGEBON_DB_PASS') ?: '',
    'sqlite_path' => getenv('NGEBON_SQLITE_PATH') ?: (__DIR__ . '/data/ngebon.sqlite'),
    'session_days' => 30,
    'superadmin_usernames' => ['sobirin'],
];
