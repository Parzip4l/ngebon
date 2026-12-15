# Script Voiceover TTS — Promo TikTok Game **Ngebon** (35 Detik)

> **Sinkron dengan:** `NgebonTikTokPromo` (`1080 × 1920`, `30 fps`, `1.050 frames`)  
> **Gaya Delivery TTS:** Antusias, santai khas konten kreator TikTok Indonesia, tempo cepat-enerjik (`speed 1.08x – 1.15x`).  
> **Catatan Pelafalan TTS:** Akronim & istilah teknis sudah disesuaikan agar mesin TTS (ElevenLabs, OpenAI TTS, Gemini TTS, Edge TTS, CapCut) membacanya natural tanpa tersendat.

---

## 1. Versi Full 1-File (Siap Copy-Paste Langsung ke TTS)

> Cocok jika ingin generate satu file `public/audio/voiceover.mp3` utuh. Total ~98 kata — pas **34–35 detik** pada kecepatan bicara TikTok (~170 kata/menit atau speed `1.10x`).

```text
Mulai dari saung bambu doang... eh ujung-ujungnya punya Dapur M-B-G, Kopdes Merah Putih, sama 24 blok sawit sendiri?!

Kenalin, ini Ngebon! Game simulasi kebun, ternak, dan empang khas Nusantara. Ada sistem Longyam, musim kemarau-hujan Indonesia, El Nino, sampai Mafia Pupuk yang bikin harga pasar naik turun!

Semua tata letaknya bebas lo atur sendiri! Bikin jalan dua jalur, rekrut pegawai, sampai mereka bangun komplek perumahan warga sendiri lengkap sama Pos Ronda!

Yang paling gokil? Lo bisa bangun Dapur S-P-P-G M-B-G lengkap sama petugas cuci ompreng dan mobil box B-G-N, plus Koperasi Desa Merah Putih yang truknya beneran keliling ngambil hasil pabrik lo!

Pas udah tajir, aktifin Drone I-O-T buat patroli 24 blok sawit dan pabrik P-K-S — bangun kerajaan kebun lo sampai resmi jadi Triliuner Bos Sawit!

Gratis, ringan, langsung main di browser HP atau PC — bisa dicoba sebagai Tamu dulu, atau daftar biar auto-save! Link-nya di bio, gaskeun Ngebon sekarang!
```

---

## 2. Versi Per-Scene (Rekomendasi Paling Presisi untuk Remotion)

> **Tips Pro:** Generate **6 file audio terpisah** (`vo_01.mp3` s/d `vo_06.mp3`) lalu taruh di dalam masing-masing `<Sequence>` Remotion. Cara ini menjamin suara tidak pernah meleset dari pergantian klip!

### Scene 1 — HOOK (`0–3s` • Frame `0–90` • File: `public/audio/vo_01_hook.mp3`)
- **Versi Padat (Pas 3 detik, speed `1.15x`):**
```text
Dari saung bambu doang... kok ujung-ujungnya punya Dapur M-B-G sama 24 blok sawit?!
```
- **Versi Lengkap (Sesuai script asli, butuh ~4 detik atau speed `1.2x`):**
```text
Mulai dari saung bambu doang... eh ujung-ujungnya punya Dapur M-B-G, Kopdes Merah Putih, sama 24 blok sawit sendiri?!
```

### Scene 2 — CORE LOOP (`3–9s` • Frame `90–270` • Durasi 6s • File: `public/audio/vo_02_core.mp3`)
```text
Kenalin, ini Ngebon! Game simulasi kebun, ternak, dan empang khas Nusantara. Ada sistem Longyam, musim kemarau-hujan Indonesia, El Nino, sampai Mafia Pupuk yang bikin harga pasar naik turun!
```

### Scene 3 — LAYOUT 48×48 (`9–16s` • Frame `270–480` • Durasi 7s • File: `public/audio/vo_03_layout.mp3`)
```text
Semua tata letaknya bebas lo atur sendiri! Bikin jalan dua jalur, rekrut pegawai, sampai mereka bangun komplek perumahan warga sendiri lengkap sama Pos Ronda!
```

### Scene 4 — FITUR UNIK RI (`16–23s` • Frame `480–690` • Durasi 7s • File: `public/audio/vo_04_mbg_kopdes.mp3`)
```text
Yang paling gokil? Lo bisa bangun Dapur S-P-P-G M-B-G lengkap sama petugas cuci ompreng dan mobil box B-G-N, plus Koperasi Desa Merah Putih yang truknya beneran keliling ngambil hasil pabrik lo!
```

### Scene 5 — ENDGAME TRILIUNER BOS SAWIT (`23–29s` • Frame `690–870` • Durasi 6s • File: `public/audio/vo_05_sawit_iot.mp3`)
```text
Pas udah tajir, aktifin Drone I-O-T buat patroli 24 blok sawit dan pabrik P-K-S — bangun kerajaan kebun lo sampai resmi jadi Triliuner Bos Sawit!
```

### Scene 6 — CTA (`29–35s` • Frame `870–1050` • Durasi 6s • File: `public/audio/vo_06_cta.mp3`)
```text
Gratis, ringan, langsung main di browser HP atau PC — bisa dicoba sebagai Tamu dulu, atau daftar biar auto-save! Link-nya di bio, gaskeun Ngebon sekarang!
```

---

## 3. Alternatif Hook untuk A/B Testing (Scene 1)

- **Opsi B — Indie Dev / Flexing:**
```text
Bikin game 3D simulasi perkebunan Nusantara yang bisa dimainin langsung di HP... tapi kok ada Mobil M-B-G sama Mafia Pupuknya?!
```

- **Opsi C — Challenge / POV:**
```text
Sanggup nggak lo jadi Triliuner Bos Sawit dari empat petak ladang... padahal tiap enam bulan kena El Nino sama Mafia Pupuk?!
```

---

## 4. Tips Setting TTS & Pelafalan Biar Natural

| Istilah di Script | Tulis ke TTS (Jika Mesin Salah Baca) | Catatan |
| :--- | :--- | :--- |
| `MBG` / `SPPG` / `BGN` / `PKS` | `M-B-G` / `S-P-P-G` / `B-G-N` / `P-K-S` | Pakai tanda hubung biar dieja huruf per huruf, tidak dibaca satu kata |
| `IoT` | `I-O-T` atau `ai o ti` | Beberapa TTS Indonesia baca "iot" kalau tidak dipisah |
| `El Niño` | `El Nino` | Tanpa tanda `ñ` lebih aman untuk TTS lokal |
| `2-jalur` / `HP` / `PC` | `dua jalur` / `ha-pe` / `pi-si` | Tulis `HP` atau `ha-pe` sesuai engine (ElevenLabs v2/v3 sudah paham `HP` & `PC`) |
| `gaskeun` | `gaskeun` atau `gasken` | Jika TTS terdengar kaku, ganti `gas main` |

### Rekomendasi Parameter TTS
- **ElevenLabs (Multilingual v2 / Flash v2.5):** Stability `0.40–0.48`, Similarity `0.75`, Style `0.35–0.50`, Speed `1.08–1.12`.
- **Edge TTS / CapCut TTS (Indonesia):** Voice cowok/cewek enerjik (`id-ID-ArdiNeural` atau `id-ID-GadisNeural`), Rate `+12%` s/d `+15%`, Pitch `+2Hz`.
- **Mixing di Remotion:** `voiceover.mp3` di `volume={1.0}`, musik latar `bgm_upbeat.mp3` di `volume={0.16}` – `0.18` supaya vokal tetap jernih di speaker HP.
