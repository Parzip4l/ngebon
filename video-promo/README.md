# Ngebon — Remotion TikTok Promo (`9:16`)

Proyek Remotion siap render untuk video promo TikTok game **Ngebon**, sudah disinkronkan persis dengan file voiceover asli (`public/audio/voiceover.wav` — durasi `62.22 detik`, total video `64 detik` / `1.920 frames @ 30fps`).

## Jalankan Preview Interaktif (Remotion Studio)
```bash
cd video-promo
npm run studio
```

## Render Video MP4 (Siap Upload TikTok)
```bash
cd video-promo
npm run render
```
Output tersimpan di `out/ngebon-tiktok-promo.mp4` (`1080 × 1920`, H.264, 30fps).

Untuk kualitas lebih tajam (CRF 16):
```bash
npm run render:hq
```

## Opsional: Tambah BGM / Ganti dengan Klip Gameplay MP4
- **BGM:** Taruh file musik latar ke `public/audio/bgm_upbeat.mp3`, lalu uncomment baris `<Audio src={staticFile('audio/bgm_upbeat.mp3')} ... />` di `src/NgebonTikTokPromo.tsx`.
- **Klip Gameplay MP4:** Taruh rekaman layar ke `public/clips/` (`01_hook_overview.mp4` s/d `05_drone_sawit_pks.mp4`), lalu ubah `mediaType: 'video'` di `src/scenes.ts`.
