import {
  AbsoluteFill,
  Audio,
  Easing,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {CSSProperties} from 'react';
import type {BackgroundPreset, VideoPage, VideoScript} from '../shared/schemas';
import {getPageDurationFrames} from './timing';
import {CTAPage} from './components/CTAPage';
import {OverviewPage} from './components/OverviewPage';
import {RankListPage} from './components/RankListPage';
import {getCustomTextClass, getCustomTextStyle} from './customTextStyle';
import {FontFaceStyles} from './FontFaceStyles';

type ThemeStyle = CSSProperties & {
  '--primary': string;
  '--secondary': string;
  '--accent': string;
  '--background': string;
  '--text': string;
  '--muted': string;
  '--cn-font': string;
};

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const particleSpecs = Array.from({length: 24}, (_, index) => ({
  left: (index * 37) % 100,
  top: (index * 61) % 100,
  size: 6 + (index % 5) * 4,
  speed: 0.28 + (index % 6) * 0.08,
  delay: index % 24,
  glow: index % 6 === 0,
}));

const PageBody = ({page, script}: {page: VideoPage; script: VideoScript}) => {
  if (page.type === 'overview') {
    return <OverviewPage page={page} />;
  }

  if (page.type === 'rankList') {
    return <RankListPage page={page} />;
  }

  return <CTAPage page={page} variant={page.type} script={script} />;
};

const CampusBackground = ({
  backgroundPreset,
  page,
  durationInFrames,
}: {
  backgroundPreset: BackgroundPreset;
  page: VideoPage;
  durationInFrames: number;
}) => {
  const frame = useCurrentFrame();
  const zoom =
    backgroundPreset === 'campusGateBlur'
      ? interpolate(frame, [0, durationInFrames], [1, 1.025], clamp)
      : interpolate(frame, [0, durationInFrames], [1.03, 1.11], clamp);
  const flareScale = interpolate(
    Math.sin(frame / 12),
    [-1, 1],
    [0.92, 1.12],
    clamp,
  );
  const hasCampusImageBackground = backgroundPreset === 'campusGateBlur';

  return (
    <div
      className={`campus-bg bg-${backgroundPreset}`}
      style={{transform: `scale(${zoom})`}}
    >
      {hasCampusImageBackground ? (
        <img
          alt=""
          className="campus-bg-image"
          src={staticFile('images/campus-gate-bg.png')}
        />
      ) : null}
      <div className="campus-sky" />
      <div className="impact-beam beam-one" />
      <div className="impact-beam beam-two" />
      <div className="impact-beam beam-three" />
      <div className="impact-flare" style={{transform: `scale(${flareScale})`}} />
      <div className="impact-particles">
        {particleSpecs.map((particle, index) => {
          const drift = ((frame + particle.delay) * particle.speed) % 160;
          const opacity = interpolate(
            (frame + particle.delay) % 54,
            [0, 12, 42, 54],
            [0, particle.glow ? 0.9 : 0.62, particle.glow ? 0.78 : 0.42, 0],
            clamp,
          );

          return (
            <span
              className={particle.glow ? 'particle particle-glow' : 'particle'}
              key={index}
              style={{
                left: `${particle.left}%`,
                top: `${particle.top}%`,
                width: particle.size,
                height: particle.size,
                opacity,
                transform: `translate3d(${Math.sin((frame + index) / 18) * 28}px, ${
                  -drift
                }px, 0) scale(${particle.glow ? 1.3 : 1})`,
              }}
            />
          );
        })}
      </div>
      <div className="campus-building">
        {Array.from({length: 18}).map((_, index) => (
          <span key={index} />
        ))}
      </div>
      <div className={`campus-ribbon ribbon-${page.animation.transition}`} />
    </div>
  );
};

const AnimatedScene = ({
  page,
  script,
  index,
  durationInFrames,
}: {
  page: VideoPage;
  script: VideoScript;
  index: number;
  durationInFrames: number;
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const titleSpring = spring({
    frame,
    fps,
    config: {damping: 13, stiffness: 170, mass: 0.72},
  });
  const enterOpacity = interpolate(frame, [0, 12], [0.72, 1], clamp);
  const exitOpacity = interpolate(
    frame,
    [durationInFrames - 12, durationInFrames],
    [1, 0],
    clamp,
  );
  const fade = Math.min(enterOpacity, exitOpacity);
  const slideX =
    page.animation.transition === 'slide'
      ? interpolate(frame, [0, 18], [index % 2 === 0 ? 110 : -110, 0], {
          ...clamp,
          easing: Easing.out(Easing.cubic),
        })
      : 0;
  const pushScale =
    page.animation.transition === 'push'
      ? interpolate(frame, [0, 18], [0.94, 1], clamp)
      : 1;

  return (
    <AbsoluteFill
      className={`scene scene-${page.type}`}
      style={{
        opacity: fade,
        transform: `translateX(${slideX}px) scale(${pushScale})`,
      }}
    >
      <CampusBackground
        backgroundPreset={script.theme.backgroundPreset ?? 'redGoldImpact'}
        page={page}
        durationInFrames={durationInFrames}
      />
      <div className="scene-vignette" />
      <main
        className="scene-content"
        style={{
          transform: `translateY(${(1 - titleSpring) * 28}px)`,
        }}
      >
        <PageBody page={page} script={script} />
      </main>
      <footer
        className={getCustomTextClass(
          'video-footer',
          script.theme.footerTextColor,
          script.theme.footerTextFontSize,
        )}
        style={getCustomTextStyle(
          script.theme.footerTextColor,
          script.theme.footerTextFontSize,
        )}
      >
        {script.theme.footerText ?? '转发给同专业同学，一起规划保研路线'}
      </footer>
    </AbsoluteFill>
  );
};

export const UniversityVideo = (script: VideoScript) => {
  const {fps} = useVideoConfig();
  let cursor = 0;
  const templateId = script.theme.templateId ?? 'redGoldScholarship';
  const backgroundMusic = (
    script.theme.backgroundMusic ?? 'audio/template-bgm.mp3'
  ).replace('audio/template-bgm.mp4', 'audio/template-bgm.mp3');
  const backgroundMusicVolume = script.theme.backgroundMusicVolume ?? 0.72;
  const style: ThemeStyle = {
    '--primary': script.theme.palette.primary,
    '--secondary': script.theme.palette.secondary,
    '--accent': script.theme.palette.accent,
    '--background': script.theme.palette.background,
    '--text': script.theme.palette.text,
    '--muted': script.theme.palette.muted,
    '--cn-font':
      script.theme.fontFamily ??
      'Source Han Sans SC, Alibaba PuHuiTi, PingFang SC, Microsoft YaHei, sans-serif',
  };

  return (
    <>
      <FontFaceStyles />
      <AbsoluteFill className={`video-root template-${templateId}`} style={style}>
        {backgroundMusic ? (
          <Audio
            loop
            name="template-bgm"
            src={staticFile(backgroundMusic)}
            volume={backgroundMusicVolume}
          />
        ) : null}
        {script.pages.map((page, index) => {
          const durationInFrames = getPageDurationFrames(page.durationSeconds, fps);
          const from = cursor;
          cursor += durationInFrames;

          return (
            <Sequence
              key={page.id ?? `${page.type}-${index}`}
              from={from}
              durationInFrames={durationInFrames}
            >
              <AnimatedScene
                page={page}
                script={script}
                index={index}
                durationInFrames={durationInFrames}
              />
            </Sequence>
          );
        })}
      </AbsoluteFill>
    </>
  );
};
