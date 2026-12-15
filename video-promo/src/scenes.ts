export const FPS = 30;
export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;
export const TOTAL_FRAMES = 1920; // 64.0s @ 30fps (VO = 62.22s + 1.78s CTA linger)

export interface FeatureCallout {
  startSec: number; // relative to scene start
  endSec: number;
  text: string;
}

export interface SceneConfig {
  id: string;
  label: string;
  from: number;
  duration: number;
  mediaType: 'image' | 'video';
  image: string;
  videoClip: string;
  badge: string;
  headline: string;
  subline: string;
  accent: string;
  zoomFrom: number;
  zoomTo: number;
  panXFrom: number;
  panXTo: number;
  panYFrom: number;
  panYTo: number;
  callouts: FeatureCallout[];
  showTriliunerCounter?: boolean;
}

export const SCENES: SceneConfig[] = [
  {
    id: 'hook',
    label: '01 HOOK',
    from: 0,
    duration: 228, // 0.00s - 7.60s
    mediaType: 'image', // Ubah ke 'video' jika sudah taruh public/clips/01_hook_overview.mp4
    image: 'images/scene1_hook.jpg',
    videoClip: 'clips/01_hook_overview.mp4',
    badge: '🔥 GAME 3D NUSANTARA DI HP & PC',
    headline: 'DARI SAUNG BAMBU\nJADI BOS SAWIT + MBG?!',
    subline: 'Cuma di browser, ringan & langsung main!',
    accent: '#facc15',
    zoomFrom: 1.16,
    zoomTo: 1.0,
    panXFrom: -18,
    panXTo: 12,
    panYFrom: 18,
    panYTo: -10,
    callouts: [
      { startSec: 0.4, endSec: 2.7, text: '🏡 Mulai dari Saung Bambu' },
      { startSec: 2.7, endSec: 5.0, text: '🍱 Dapur MBG + 🚛 Kopdes Merah Putih' },
      { startSec: 5.0, endSec: 7.5, text: '🌴 24 Blok Sawit Sendiri?!' },
    ],
  },
  {
    id: 'core',
    label: '02 CORE LOOP',
    from: 228,
    duration: 407, // 7.60s - 21.17s
    mediaType: 'image',
    image: 'images/scene2_core.jpg',
    videoClip: 'clips/02_farm_longyam_weather.mp4',
    badge: '🌱 KEBUN • TERNAK • EMPANG LONGYAM',
    headline: 'HADAPI EL NIÑO &\nMAFIA PUPUK!',
    subline: 'Iklim 6 bulan RI • Harga pasar dinamis tiap hari',
    accent: '#4ade80',
    zoomFrom: 1.03,
    zoomTo: 1.15,
    panXFrom: 14,
    panXTo: -14,
    panYFrom: -8,
    panYTo: 12,
    callouts: [
      { startSec: 0.6, endSec: 6.2, text: '🌱 Kebun, Ternak & Empang Nusantara' },
      { startSec: 6.3, endSec: 8.1, text: '🐔🐟 Sistem Empang Longyam' },
      { startSec: 8.1, endSec: 10.1, text: '⛈️ Kemarau–Hujan RI & El Niño' },
      { startSec: 10.1, endSec: 13.4, text: '🕶️ Mafia Pupuk & Harga Dinamis' },
    ],
  },
  {
    id: 'layout',
    label: '03 LAYOUT 48×48',
    from: 635,
    duration: 294, // 21.17s - 30.97s
    mediaType: 'image',
    image: 'images/scene3_layout.jpg',
    videoClip: 'clips/03_layout_komplek.mp4',
    badge: '🏗️ MODE LAYOUT BEBAS (48×48)',
    headline: 'ATUR LAYOUT BEBAS +\nKOMPLEK WARGA HIDUP',
    subline: 'Jalan aspal 2-jalur, Pos Ronda, warga jogging & ngobrol!',
    accent: '#38bdf8',
    zoomFrom: 1.02,
    zoomTo: 1.14,
    panXFrom: -16,
    panXTo: 16,
    panYFrom: 10,
    panYTo: -12,
    callouts: [
      { startSec: 0.3, endSec: 2.9, text: '📐 Bebas Atur Grid 48×48' },
      { startSec: 2.9, endSec: 5.5, text: '🛣️ Jalan 2-Jalur + 👷 Rekrut Pegawai' },
      { startSec: 5.5, endSec: 9.7, text: '🏘️ Komplek Warga & Pos Ronda' },
    ],
  },
  {
    id: 'mbg_kopdes',
    label: '04 MBG & KOPDES',
    from: 929,
    duration: 346, // 30.97s - 42.50s
    mediaType: 'image',
    image: 'images/scene4_mbg_kopdes.jpg',
    videoClip: 'clips/04_mbg_kopdes.mp4',
    badge: '🍱 FITUR PALING LOKAL DI INDONESIA',
    headline: 'DAPUR SPPG MBG &\nKOPDES MERAH PUTIH',
    subline: 'NPC cuci ompreng live + Mobil Box BGN & Truk KOPDES!',
    accent: '#f87171',
    zoomFrom: 1.14,
    zoomTo: 1.03,
    panXFrom: 16,
    panXTo: -16,
    panYFrom: -10,
    panYTo: 10,
    callouts: [
      { startSec: 1.0, endSec: 3.8, text: '🍱 Dapur SPPG MBG Aktif' },
      { startSec: 3.8, endSec: 6.7, text: '🫧 Cuci Ompreng & Mobil Box BGN' },
      { startSec: 6.7, endSec: 11.4, text: '🚛 Armada KOPDES Merah Putih Keliling' },
    ],
  },
  {
    id: 'sawit_triliuner',
    label: '05 TRILIUNER SAWIT',
    from: 1275,
    duration: 308, // 42.50s - 52.77s
    mediaType: 'image',
    image: 'images/scene5_sawit_iot.jpg',
    videoClip: 'clips/05_drone_sawit_pks.mp4',
    badge: '👑 SMART FARMING IOT • BOS SAWIT',
    headline: 'JADI TRILIUNER BOS\nSAWIT + DRONE IOT!',
    subline: 'Kelola 24 blok sawit & PKS sampai tembus omzet Triliunan!',
    accent: '#a3e635',
    zoomFrom: 1.01,
    zoomTo: 1.14,
    panXFrom: -12,
    panXTo: 12,
    panYFrom: 14,
    panYTo: -14,
    showTriliunerCounter: true,
    callouts: [
      { startSec: 0.7, endSec: 3.3, text: '🚁 Drone IoT Auto-Patroli' },
      { startSec: 3.3, endSec: 5.8, text: '🌴 24 Blok Sawit & Pabrik PKS' },
      { startSec: 5.8, endSec: 10.1, text: '👑 Resmi Jadi Triliuner Bos Sawit!' },
    ],
  },
];

export const CTA_SCENE = {
  id: 'cta',
  label: '06 CTA',
  from: 1583, // 52.77s
  duration: TOTAL_FRAMES - 1583, // 337 frames (11.23s)
  accent: '#fde047',
};

export interface CaptionCue {
  startSec: number;
  endSec: number;
  text: string;
  highlight?: string;
}

// Disinkronkan tepat dengan audio public/audio/voiceover.wav (62.22s)
export const CAPTIONS: CaptionCue[] = [
  { startSec: 0.0, endSec: 2.3, text: 'Mulai dari saung bambu doang...', highlight: 'saung bambu' },
  { startSec: 2.3, endSec: 5.1, text: 'eh ujung-ujungnya punya Dapur MBG & Kopdes Merah Putih,', highlight: 'Dapur MBG' },
  { startSec: 5.1, endSec: 7.5, text: 'sama 24 Blok Sawit sendiri?!', highlight: '24 Blok Sawit' },

  { startSec: 7.8, endSec: 10.1, text: 'Kenalin, ini NGEBON!', highlight: 'NGEBON!' },
  { startSec: 10.1, endSec: 14.0, text: 'Game simulasi kebun, ternak & empang khas Nusantara.', highlight: 'khas Nusantara' },
  { startSec: 14.0, endSec: 17.3, text: 'Ada sistem Longyam, musim kemarau–hujan RI & El Niño,', highlight: 'Longyam' },
  { startSec: 17.3, endSec: 21.0, text: 'sampai Mafia Pupuk yang bikin harga pasar naik turun!', highlight: 'Mafia Pupuk' },

  { startSec: 21.2, endSec: 24.0, text: 'Semua tata letaknya bebas lo atur sendiri!', highlight: 'bebas lo atur' },
  { startSec: 24.0, endSec: 27.1, text: 'Bikin jalan 2-jalur & rekrut pegawai,', highlight: 'jalan 2-jalur' },
  { startSec: 27.1, endSec: 30.9, text: 'sampai bangun komplek warga sendiri lengkap Pos Ronda!', highlight: 'Pos Ronda!' },

  { startSec: 31.1, endSec: 34.4, text: 'Yang paling gokil? Bangun Dapur SPPG MBG,', highlight: 'Dapur SPPG MBG' },
  { startSec: 34.4, endSec: 37.5, text: 'lengkap petugas cuci ompreng & Mobil Box BGN!', highlight: 'cuci ompreng' },
  { startSec: 37.5, endSec: 42.3, text: 'Plus Koperasi Desa Merah Putih yang truknya keliling ambil hasil pabrik!', highlight: 'Koperasi Desa Merah Putih' },

  { startSec: 42.7, endSec: 45.7, text: 'Pas udah tajir, aktifin Drone IoT', highlight: 'Drone IoT' },
  { startSec: 45.7, endSec: 48.5, text: 'buat patroli 24 blok sawit & pabrik PKS —', highlight: '24 blok sawit' },
  { startSec: 48.5, endSec: 52.5, text: 'bangun kerajaan kebun sampai jadi Triliuner Bos Sawit!', highlight: 'Triliuner Bos Sawit!' },

  { startSec: 52.9, endSec: 56.7, text: 'Gratis, ringan, langsung main di browser HP atau PC!', highlight: 'Gratis, ringan' },
  { startSec: 56.7, endSec: 59.8, text: 'Bisa coba Mode Tamu dulu, atau daftar biar Auto-Save!', highlight: 'Auto-Save!' },
  { startSec: 59.8, endSec: 63.6, text: 'Link-nya di bio — gaskeun NGEBON sekarang!', highlight: 'NGEBON sekarang!' },
];
