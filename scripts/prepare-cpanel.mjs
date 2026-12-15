import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const apiDir = path.join(root, 'api');
const outDir = path.join(root, 'cpanel-upload');

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

function copyDir(src, dst, skipNames = new Set()) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (skipNames.has(entry.name)) continue;
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      copyDir(s, d, skipNames);
    } else {
      fs.copyFileSync(s, d);
    }
  }
}

copyDir(distDir, outDir);
copyDir(apiDir, path.join(outDir, 'api'), new Set(['data']));

// Write a clean MySQL-ready config.php inside cpanel-upload/api/config.php
const cpanelConfig = `<?php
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
`;
fs.writeFileSync(path.join(outDir, 'api', 'config.php'), cpanelConfig, 'utf8');

console.log('✅ Paket siap upload cPanel berhasil dibuat di: cpanel-upload/');
