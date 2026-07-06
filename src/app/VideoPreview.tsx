import {Player} from '@remotion/player';
import {UniversityVideo} from '../remotion/UniversityVideo';
import {FPS, VIDEO_HEIGHT, VIDEO_WIDTH} from '../remotion/timing';
import type {VideoScript} from '../shared/schemas';
import '../remotion/styles.css';
import '../remotion/final-lock.css';

type VideoPreviewProps = {
  durationFrames: number;
  script: VideoScript;
};

const VideoPreview = ({durationFrames, script}: VideoPreviewProps) => (
  <Player
    acknowledgeRemotionLicense
    component={UniversityVideo}
    inputProps={script}
    durationInFrames={durationFrames}
    fps={FPS}
    compositionWidth={VIDEO_WIDTH}
    compositionHeight={VIDEO_HEIGHT}
    autoPlay
    controls
    alwaysShowControls
    initiallyShowControls
    initiallyMuted
    loop
    logLevel="error"
    style={{
      width: '100%',
      aspectRatio: '9 / 16',
      overflow: 'hidden',
      borderRadius: 24,
    }}
  />
);

export default VideoPreview;
