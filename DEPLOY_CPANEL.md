# Panduan Deploy Game **Ngebon** ke Hosting cPanel

Game **Ngebon** dibangun dengan Frontend statis (**React + Three.js + Tailwind**) dan Backend ringan (**PHP 8 + MySQL/MariaDB**) sehingga 100% kompatibel dengan semua shared hosting cPanel tanpa perlu VPS atau Node.js di server.

## 1. Build Paket Siap Upload

Di komputer lokal, jalankan:

```bash
npm install
npm run build:cpanel
```

Perintah tersebut akan membuat folder `cpanel-upload/` yang sudah berisi:
- `index.html`, `assets/`, `.htaccess` (Frontend 3D Three.js + Mode 2D)
- `api/` (`auth.php`, `save.php`, `health.php`, `bootstrap.php`, `config.php`, `schema.sql`, `.htaccess`)

## 2. Siapkan Database MySQL di cPanel

1. Login ke **cPanel** -> buka **MySQL® Database Wizard** (atau **Manage My Databases**).
2. Buat Database baru (misal: `user_ngebon`), buat User Database + Password, lalu hubungkan User tersebut ke Database dengan **ALL PRIVILEGES**.
3. Buka **phpMyAdmin** di cPanel -> klik database yang baru dibuat -> pilih tab **Import** -> unggah file `api/schema.sql` -> klik **Import / Go**.

## 3. Upload ke `public_html`

1. Zip seluruh **isi** folder `cpanel-upload/` (bukan folder luarnya, atau sesuaikan jika ingin ditaruh di subfolder seperti `public_html/ngebon/`).
2. Buka **File Manager** di cPanel -> masuk ke `public_html` -> klik **Upload** -> unggah file zip lalu klik **Extract**.
3. Edit file `api/config.php` di cPanel File Manager, lalu isi kredensial database Anda:

```php
'driver'  => 'mysql',
'db_host' => 'localhost',
'db_name' => 'user_ngebon',
'db_user' => 'user_dbuser',
'db_pass' => 'password_anda',
```

4. Selesai! Buka domain Anda di browser — game 3D/2D + Login + Cloud Save MySQL langsung aktif.

## 4. Deploy Otomatis via Git Version Control di cPanel (`.cpanel.yml`)

Repo ini sudah dilengkapi file `.cpanel.yml` + folder siap tayang `cpanel-upload/` sehingga tidak memerlukan Node.js di server cPanel:

1. Push repo Git ini ke GitHub / GitLab (misal branch `main`):
   ```bash
   git remote add origin https://github.com/USERNAME/ngebon.git
   git push -u origin main
   ```
2. Buka **cPanel → Git™ Version Control → Create** → masukkan URL repo & path repo (misal `/home/USERNAME_CPANEL/repositories/ngebon`).
3. Klik **Manage → Pull or Deploy → Deploy HEAD Commit** (`.cpanel.yml` akan otomatis menyalin seluruh frontend & API PHP ke `public_html/` **tanpa menimpa** `api/config.php` yang sudah diisi kredensial database).
4. Pastikan sudah mengimpor `api/schema.sql` ke MySQL via phpMyAdmin dan mengisi `public_html/api/config.php` sekali di awal.
5. Setiap kali ada update di lokal: cukup jalankan `npm run build:cpanel`, lalu `git add . && git commit -m "update" && git push`, dan klik **Update from Remote + Deploy HEAD Commit** di cPanel!

## Menjalankan Secara Lokal (Dev + PHP API)

Terminal 1 (PHP API dengan SQLite otomatis):
```bash
php -S 127.0.0.1:8085
```

Terminal 2 (Vite Frontend):
```bash
npm run dev
```

Lalu buka `http://localhost:5173`.
