<?php
/**
 * Konfigurasi Database Ngebon untuk cPanel.
 *
 * Untuk Production di cPanel:
 * 1. Ubah 'driver' menjadi 'mysql'.
 * 2. Isi db_host, db_name, db_user, db_pass sesuai database MySQL di cPanel.
 * 3. Import file api/schema.sql melalui phpMyAdmin.
 *
 * Untuk Testing Lokal (tanpa setup MySQL):
 * Biarkan 'driver' => 'sqlite', database otomatis dibuat di api/data/ngebon.sqlite.
 */
return [
    'driver' => 'sqlite', // Ubah ke 'mysql' saat upload ke cPanel!

    // Pengaturan MySQL cPanel
    'db_host' => 'localhost',
    'db_port' => '3306',
    'db_name' => 'cpaneluser_ngebon',
    'db_user' => 'cpaneluser_dbuser',
    'db_pass' => 'GANTI_PASSWORD_DB_ANDA',

    // Lokasi file SQLite (hanya dipakai jika driver = 'sqlite')
    'sqlite_path' => __DIR__ . '/data/ngebon.sqlite',

    // Lama sesi login (hari)
    'session_days' => 30,

    // Daftar username Superadmin untuk halaman monitoring
    'superadmin_usernames' => ['sobirin'],
];
