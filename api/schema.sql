-- Skema Database MySQL / MariaDB untuk Game Ngebon (cPanel phpMyAdmin)
-- Cara pakai: Buat database di cPanel -> buka phpMyAdmin -> pilih database -> klik tab Import -> unggah file ini.

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(40) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  recovery_hash VARCHAR(255) NULL,
  farm_name VARCHAR(80) NOT NULL DEFAULT 'Kebun Nusantara',
  role VARCHAR(20) NOT NULL DEFAULT 'player',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sessions (
  token VARCHAR(128) NOT NULL PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NOT NULL,
  INDEX idx_sessions_user (user_id),
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS farm_saves (
  user_id INT UNSIGNED NOT NULL PRIMARY KEY,
  farm_name VARCHAR(80) NOT NULL DEFAULT 'Kebun Nusantara',
  coins BIGINT NOT NULL DEFAULT 650,
  level INT NOT NULL DEFAULT 1,
  day INT NOT NULL DEFAULT 1,
  state_json LONGTEXT NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_farm_saves_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabel Co-op Online (Berkebun Bersama / Gotong Royong di cPanel MySQL)
CREATE TABLE IF NOT EXISTS coop_rooms (
  invite_code VARCHAR(16) NOT NULL PRIMARY KEY,
  host_user_id INT UNSIGNED NOT NULL UNIQUE,
  farm_name VARCHAR(80) NOT NULL DEFAULT 'Kebun Nusantara',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_coop_rooms_host FOREIGN KEY (host_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS coop_members (
  invite_code VARCHAR(16) NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  role VARCHAR(16) NOT NULL DEFAULT 'helper',
  shirt_color VARCHAR(16) NOT NULL DEFAULT '#2563eb',
  last_active_at INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (invite_code, user_id),
  CONSTRAINT fk_coop_members_room FOREIGN KEY (invite_code) REFERENCES coop_rooms(invite_code) ON DELETE CASCADE,
  CONSTRAINT fk_coop_members_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS coop_actions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  invite_code VARCHAR(16) NOT NULL,
  actor_user_id INT UNSIGNED NOT NULL,
  actor_name VARCHAR(40) NOT NULL,
  action_type VARCHAR(24) NOT NULL,
  message VARCHAR(200) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_coop_actions_room (invite_code, id),
  CONSTRAINT fk_coop_actions_room FOREIGN KEY (invite_code) REFERENCES coop_rooms(invite_code) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabel Daftar Teman & Bantuan Kunjungan Kebun
CREATE TABLE IF NOT EXISTS friendships (
  user_id INT UNSIGNED NOT NULL,
  friend_user_id INT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, friend_user_id),
  CONSTRAINT fk_friendships_u FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_friendships_f FOREIGN KEY (friend_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS friend_helps (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  target_user_id INT UNSIGNED NOT NULL,
  helper_user_id INT UNSIGNED NOT NULL,
  helper_name VARCHAR(40) NOT NULL,
  action_type VARCHAR(24) NOT NULL,
  applied TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_friend_helps_target (target_user_id, applied),
  CONSTRAINT fk_friend_helps_target FOREIGN KEY (target_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabel Kehadiran Real-time Pemain (untuk Superadmin Monitoring)
CREATE TABLE IF NOT EXISTS user_presence (
  user_id INT UNSIGNED NOT NULL PRIMARY KEY,
  last_seen_at INT UNSIGNED NOT NULL DEFAULT 0,
  last_action VARCHAR(32) NOT NULL DEFAULT 'active',
  user_agent VARCHAR(180) NOT NULL DEFAULT '',
  INDEX idx_user_presence_seen (last_seen_at),
  CONSTRAINT fk_user_presence_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabel Kehadiran Tamu / Guest Anonim (untuk Superadmin Monitoring)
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
