import {Composition} from 'remotion';
import {sampleVideoScript} from '../shared/sampleData';
import {parseVideoScript, type VideoScript} from '../shared/schemas';
import {FPS, VIDEO_HEIGHT, VIDEO_WIDTH, getScriptDurationFrames} from './timing';
import {UniversityVideo} from './UniversityVideo';

export const RemotionRoot = () => (
  <Composition
    id="UniversityInfo"
    component={UniversityVideo}
    durationInFrames={getScriptDurationFrames(sampleVideoScript)}
    fps={FPS}
    width={VIDEO_WIDTH}
    height={VIDEO_HEIGHT}
    defaultProps={sampleVideoScript}
    calculateMetadata={({props}) => {
      const script = parseVideoScript(props as VideoScript);
      return {
        durationInFrames: getScriptDurationFrames(script),
      };
    }}
  />
);
