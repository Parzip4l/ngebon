<?php
/**
 * Konfigurasi Database MySQL cPanel untuk Game Ngebon.
 * Edit db_name, db_user, dan db_pass sesuai database yang dibuat di cPanel.
 */
return [
    'driver' => 'mysql',
    'db_host' => 'localhost',
    'db_port' => '3306',
    'db_name' => 'GANTI_NAMA_DATABASE_CPANEL',
    'db_user' => 'GANTI_USER_DATABASE_CPANEL',
    'db_pass' => 'GANTI_PASSWORD_DATABASE_CPANEL',
    'sqlite_path' => __DIR__ . '/data/ngebon.sqlite',
    'session_days' => 30,
    'superadmin_usernames' => ['sobirin'],
];
