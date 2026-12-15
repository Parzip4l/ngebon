import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  CAPTIONS,
  CTA_SCENE,
  SCENES,
  SceneConfig,
  TOTAL_FRAMES,
} from './scenes';

const FONT_SANS =
  '-apple-system, BlinkMacSystemFont, "SF Pro Display", Inter, "Segoe UI", system-ui, sans-serif';
const FONT_MONO = 'ui-monospace, SFMono-Regular, Menlo, Monaco, monospace';

const TopProgressBar: React.FC = () => {
  const frame = useCurrentFrame();
  const segments = [
    ...SCENES.map((s) => ({
      id: s.id,
      from: s.from,
      duration: s.duration,
      accent: s.accent,
    })),
    {
      id: CTA_SCENE.id,
      from: CTA_SCENE.from,
      duration: CTA_SCENE.duration,
      accent: CTA_SCENE.accent,
    },
  ];

  return (
    <div
      style={{
        position: 'absolute',
        top: 106,
        left: 56,
        right: 56,
        display: 'flex',
        gap: 8,
        zIndex: 30,
      }}
    >
      {segments.map((seg) => {
        const fill = interpolate(
          frame,
          [seg.from, seg.from + seg.duration],
          [0, 100],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
        );
        return (
          <div
            key={seg.id}
            style={{
              flex: seg.duration,
              height: 7,
              borderRadius: 999,
              background: 'rgba(255, 255, 255, 0.22)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${fill}%`,
                height: '100%',
                background: seg.accent,
                borderRadius: 999,
                boxShadow: `0 0 12px ${seg.accent}`,
              }}
            />
          </div>
        );
      })}
    </div>
  );
};

const SyncedCaptionBar: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;

  const active = CAPTIONS.find(
    (c) => currentSec >= c.startSec && currentSec < c.endSec
  );

  if (!active) return null;

  const localFrame = Math.max(0, Math.round((currentSec - active.startSec) * fps));
  const pop = spring({
    frame: localFrame,
    fps,
    config: { damping: 14, stiffness: 260, mass: 0.6 },
  });

  const renderText = () => {
    if (!active.highlight || !active.text.includes(active.highlight)) {
      return active.text;
    }
    const [before, ...rest] = active.text.split(active.highlight);
    const after = rest.join(active.highlight);
    return (
      <>
        {before}
        <span style={{ color: '#facc15' }}>{active.highlight}</span>
        {after}
      </>
    );
  };

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 270,
        left: 48,
        right: 124,
        display: 'flex',
        justifyContent: 'flex-start',
        zIndex: 25,
        transform: `translateY(${interpolate(pop, [0, 1], [18, 0])}px) scale(${interpolate(
          pop,
          [0, 1],
          [0.95, 1]
        )})`,
        opacity: pop,
      }}
    >
      <div
        style={{
          background: 'rgba(6, 12, 9, 0.88)',
          border: '2px solid rgba(255, 255, 255, 0.16)',
          borderRadius: 20,
          padding: '16px 24px',
          fontFamily: FONT_SANS,
          fontSize: 33,
          fontWeight: 800,
          lineHeight: 1.28,
          color: '#ffffff',
          boxShadow: '0 14px 36px rgba(0, 0, 0, 0.6)',
        }}
      >
        {renderText()}
      </div>
    </div>
  );
};

const TriliunerWealthBadge: React.FC<{ localSec: number; fps: number }> = ({
  localSec,
  fps,
}) => {
  const triggerSec = 5.6;
  if (localSec < triggerSec) return null;

  const localFrame = Math.round((localSec - triggerSec) * fps);
  const pop = spring({
    frame: localFrame,
    fps,
    config: { damping: 11, stiffness: 190, mass: 0.7 },
  });

  const value = interpolate(localSec, [triggerSec, triggerSec + 2.6], [125, 1000], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const formatted =
    value >= 999
      ? 'Rp 1.000.000.000.000+'
      : `Rp ${Math.round(value)}.000.000.000`;

  return (
    <div
      style={{
        position: 'absolute',
        top: 325,
        left: 56,
        right: 56,
        display: 'flex',
        justifyContent: 'center',
        transform: `scale(${pop})`,
        opacity: pop,
        zIndex: 18,
      }}
    >
      <div
        style={{
          background: 'linear-gradient(135deg, rgba(250, 204, 21, 0.96), rgba(234, 179, 8, 0.96))',
          color: '#09120d',
          borderRadius: 24,
          padding: '18px 34px',
          textAlign: 'center',
          boxShadow: '0 20px 50px rgba(250, 204, 21, 0.45)',
          border: '3px solid #fef9c3',
        }}
      >
        <div
          style={{
            fontFamily: FONT_SANS,
            fontSize: 22,
            fontWeight: 900,
            letterSpacing: 1.5,
            textTransform: 'uppercase',
            opacity: 0.85,
          }}
        >
          👑 ASET KERAJAAN SAWIT
        </div>
        <div
          style={{
            fontFamily: FONT_MONO,
            fontSize: 42,
            fontWeight: 900,
            marginTop: 4,
            letterSpacing: -1,
          }}
        >
          {formatted}
        </div>
      </div>
    </div>
  );
};

const GameplayScene: React.FC<{ scene: SceneConfig }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localSec = frame / fps;

  const pop = spring({
    frame,
    fps,
    config: { damping: 12, stiffness: 200, mass: 0.72 },
  });

  const scale = interpolate(
    frame,
    [0, scene.duration],
    [scene.zoomFrom, scene.zoomTo],
    { extrapolateRight: 'clamp' }
  );

  const panX = interpolate(
    frame,
    [0, scene.duration],
    [scene.panXFrom, scene.panXTo],
    { extrapolateRight: 'clamp' }
  );

  const panY = interpolate(
    frame,
    [0, scene.duration],
    [scene.panYFrom, scene.panYTo],
    { extrapolateRight: 'clamp' }
  );

  const fadeIn = interpolate(frame, [0, 8], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const fadeOut = interpolate(
    frame,
    [scene.duration - 10, scene.duration],
    [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  const slideY = interpolate(pop, [0, 1], [55, 0]);

  const activeCallout = scene.callouts.find(
    (c) => localSec >= c.startSec && localSec < c.endSec
  );
  const calloutFrame = activeCallout
    ? Math.max(0, Math.round((localSec - activeCallout.startSec) * fps))
    : 0;
  const calloutPop = spring({
    frame: calloutFrame,
    fps,
    config: { damping: 13, stiffness: 240, mass: 0.6 },
  });

  return (
    <AbsoluteFill
      style={{
        opacity: Math.min(fadeIn, fadeOut),
        backgroundColor: '#09120d',
      }}
    >
      {/* Background Visual (Image Ken Burns atau Video Gameplay MP4) */}
      <AbsoluteFill
        style={{
          transform: `scale(${scale}) translate(${panX}px, ${panY}px)`,
        }}
      >
        {scene.mediaType === 'video' ? (
          <OffthreadVideo
            src={staticFile(scene.videoClip)}
            muted
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <Img
            src={staticFile(scene.image)}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        )}
      </AbsoluteFill>

      {/* Dark cinematic gradient top & bottom so overlays always pop */}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(6,14,10,0.82) 0%, rgba(6,14,10,0.16) 28%, rgba(6,14,10,0.12) 56%, rgba(6,14,10,0.92) 100%)',
        }}
      />

      {/* Top Safe-Area Pill */}
      <div
        style={{
          position: 'absolute',
          top: 142,
          left: 48,
          right: 48,
          display: 'flex',
          justifyContent: 'center',
          transform: `scale(${pop})`,
        }}
      >
        <div
          style={{
            background: 'rgba(10, 18, 13, 0.90)',
            border: `3px solid ${scene.accent}`,
            borderRadius: 999,
            padding: '14px 32px',
            color: scene.accent,
            fontFamily: FONT_SANS,
            fontSize: 30,
            fontWeight: 900,
            letterSpacing: 0.8,
            boxShadow: '0 14px 34px rgba(0, 0, 0, 0.55)',
          }}
        >
          {scene.badge}
        </div>
      </div>

      {/* Dynamic Synced Feature Callout Chip */}
      {activeCallout && (
        <div
          style={{
            position: 'absolute',
            top: 230,
            left: 56,
            right: 56,
            display: 'flex',
            justifyContent: 'center',
            transform: `translateY(${interpolate(calloutPop, [0, 1], [-18, 0])}px) scale(${calloutPop})`,
            opacity: calloutPop,
          }}
        >
          <div
            style={{
              background: 'rgba(12, 22, 16, 0.84)',
              border: '2px solid rgba(255, 255, 255, 0.2)',
              borderRadius: 999,
              padding: '10px 26px',
              fontFamily: FONT_SANS,
              fontSize: 28,
              fontWeight: 800,
              color: '#f5f5f4',
              boxShadow: '0 10px 28px rgba(0, 0, 0, 0.48)',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <span
              style={{
                width: 12,
                height: 12,
                borderRadius: '50%',
                background: scene.accent,
                boxShadow: `0 0 12px ${scene.accent}`,
                display: 'inline-block',
              }}
            />
            {activeCallout.text}
          </div>
        </div>
      )}

      {/* Scene 5 Special: Animated Triliuner Wealth Counter */}
      {scene.showTriliunerCounter && (
        <TriliunerWealthBadge localSec={localSec} fps={fps} />
      )}

      {/* Bottom Kinetic Headline + Subline (positioned cleanly above live caption & TikTok UI) */}
      <div
        style={{
          position: 'absolute',
          bottom: 428,
          left: 52,
          right: 124,
          transform: `translateY(${slideY}px)`,
          opacity: pop,
        }}
      >
        <div
          style={{
            fontFamily: FONT_SANS,
            fontSize: 64,
            lineHeight: 1.07,
            fontWeight: 900,
            color: '#ffffff',
            whiteSpace: 'pre-line',
            textShadow: '0 8px 28px rgba(0,0,0,0.92)',
            WebkitTextStroke: '2px rgba(0,0,0,0.65)',
          }}
        >
          {scene.headline}
        </div>
        <div
          style={{
            marginTop: 18,
            display: 'inline-block',
            background: 'rgba(10, 18, 13, 0.88)',
            borderLeft: `8px solid ${scene.accent}`,
            borderRadius: 16,
            padding: '15px 24px',
            fontFamily: FONT_SANS,
            fontSize: 30,
            fontWeight: 700,
            color: '#e7e5e4',
            lineHeight: 1.3,
            boxShadow: '0 12px 28px rgba(0,0,0,0.5)',
          }}
        >
          {scene.subline}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const EndCardCTA: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localSec = frame / fps;

  const cardPop = spring({
    frame,
    fps,
    config: { damping: 11, stiffness: 155 },
  });

  const iconFloat = Math.sin(frame * 0.1) * 10;
  const pulse = 1 + Math.sin(frame * 0.24) * 0.04;
  const bioBounce = Math.sin(frame * 0.3) * 8;

  const check1 = spring({
    frame: Math.max(0, frame - 12),
    fps,
    config: { damping: 14, stiffness: 200 },
  });
  const check2 = spring({
    frame: Math.max(0, frame - 90),
    fps,
    config: { damping: 14, stiffness: 200 },
  });
  const check3 = spring({
    frame: Math.max(0, frame - 145),
    fps,
    config: { damping: 14, stiffness: 200 },
  });

  const particles = [
    { x: 140, y: 340, size: 16, speed: 0.9 },
    { x: 920, y: 420, size: 12, speed: 1.2 },
    { x: 210, y: 1280, size: 14, speed: 0.7 },
    { x: 860, y: 1180, size: 18, speed: 1.0 },
    { x: 520, y: 280, size: 10, speed: 1.4 },
    { x: 760, y: 760, size: 12, speed: 0.8 },
  ];

  return (
    <AbsoluteFill
      style={{
        background:
          'radial-gradient(circle at 50% 30%, #166534 0%, #0b1f14 48%, #070d0a 100%)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '0 72px 150px',
      }}
    >
      {/* Subtle floating golden particles */}
      {particles.map((p, idx) => (
        <div
          key={idx}
          style={{
            position: 'absolute',
            left: p.x,
            top: p.y + Math.sin(localSec * p.speed + idx) * 28,
            width: p.size,
            height: p.size,
            borderRadius: '50%',
            background: '#facc15',
            opacity: 0.28 + Math.sin(localSec * 2 + idx) * 0.14,
            filter: 'blur(2px)',
          }}
        />
      ))}

      <div
        style={{
          transform: `scale(${cardPop})`,
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 26,
        }}
      >
        <Img
          src={staticFile('images/ngebon_icon.png')}
          style={{
            width: 196,
            height: 196,
            borderRadius: 46,
            border: '5px solid rgba(250, 204, 21, 0.75)',
            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
            transform: `translateY(${iconFloat}px)`,
          }}
        />

        <div
          style={{
            fontFamily: FONT_SANS,
            fontSize: 104,
            fontWeight: 900,
            color: '#fef3c7',
            letterSpacing: -2,
            lineHeight: 1,
            textShadow: '0 10px 34px rgba(0,0,0,0.6)',
          }}
        >
          NGEBON
        </div>

        <div
          style={{
            fontFamily: FONT_SANS,
            fontSize: 36,
            fontWeight: 700,
            color: '#a7f3d0',
            maxWidth: 820,
            lineHeight: 1.35,
          }}
        >
          Simulasi Kebun, Ternak, Empang, MBG, KOPDES &amp; Bos Sawit 3D!
        </div>

        {/* Highlighted URL CTA Button */}
        <div
          style={{
            marginTop: 14,
            transform: `scale(${pulse})`,
            background: '#facc15',
            color: '#0c0a09',
            padding: '26px 46px',
            borderRadius: 26,
            fontFamily: FONT_MONO,
            fontSize: 35,
            fontWeight: 900,
            boxShadow: '0 20px 54px rgba(250, 204, 21, 0.42)',
          }}
        >
          ngebon.rinablecreative.site
        </div>

        <div
          style={{
            marginTop: 10,
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            fontFamily: FONT_SANS,
            fontSize: 31,
            fontWeight: 700,
            color: '#f5f5f4',
          }}
        >
          <div style={{ opacity: check1, transform: `translateY(${(1 - check1) * 20}px)` }}>
            ✅ Gratis &amp; Ringan di Browser HP (PWA) &amp; PC
          </div>
          <div style={{ opacity: check2, transform: `translateY(${(1 - check2) * 20}px)` }}>
            ✅ Bisa Coba Mode Tamu • Daftar = Auto-Save
          </div>
          <div
            style={{
              color: '#fde047',
              opacity: check3,
              transform: `translateY(${(1 - check3) * 20}px)`,
            }}
          >
            👑 Kejar Target Jadi Triliuner Bos Sawit!
          </div>
        </div>

        <div
          style={{
            marginTop: 26,
            fontFamily: FONT_SANS,
            fontSize: 31,
            fontWeight: 900,
            color: '#4ade80',
            transform: `translateY(${bioBounce}px)`,
          }}
        >
          👆 KLIK LINK DI BIO — GASKEUN NGEBON SEKARANG!
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const NgebonTikTokPromo: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#070d0a' }}>
      {/* Voiceover Asli (62.22s) — langsung aktif! */}
      <Audio src={staticFile('audio/voiceover.wav')} volume={1.0} />

      {/* Opsional: BGM upbeat — uncomment setelah taruh file di public/audio/bgm_upbeat.mp3 */}
      {/* <Audio src={staticFile('audio/bgm_upbeat.mp3')} volume={0.16} loop /> */}

      {/* Scene 1 - 5 */}
      {SCENES.map((scene) => (
        <Sequence
          key={scene.id}
          from={scene.from}
          durationInFrames={scene.duration}
        >
          <GameplayScene scene={scene} />
        </Sequence>
      ))}

      {/* Scene 6: CTA End Card */}
      <Sequence from={CTA_SCENE.from} durationInFrames={CTA_SCENE.duration}>
        <EndCardCTA />
      </Sequence>

      {/* Top Progress Bar & Synced Live Voiceover Captions */}
      <TopProgressBar />
      <SyncedCaptionBar />
    </AbsoluteFill>
  );
};
