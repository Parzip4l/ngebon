import React from 'react';
import { Composition } from 'remotion';
import { NgebonTikTokPromo } from './NgebonTikTokPromo';
import { FPS, TOTAL_FRAMES, VIDEO_HEIGHT, VIDEO_WIDTH } from './scenes';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="NgebonTikTokPromo"
      component={NgebonTikTokPromo}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={VIDEO_WIDTH}
      height={VIDEO_HEIGHT}
    />
  );
};
