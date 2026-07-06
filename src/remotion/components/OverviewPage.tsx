import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {VideoPage} from '../../shared/schemas';
import {getCustomTextClass, getCustomTextStyle} from '../customTextStyle';
import {getTextMotionStyle} from '../textEffects';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const OverviewPage = ({page}: {page: VideoPage}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const total = page.highlights[0];
  const secondary = page.highlights[1];
  const numberPop = spring({
    frame: frame - 18,
    fps,
    from: 0.78,
    to: 1,
    config: {damping: 9, stiffness: 190},
  });
  const cardOpacity = interpolate(frame, [10, 28], [0, 1], clamp);
  const cardY = interpolate(frame, [10, 28], [42, 0], clamp);
  const titleStyle = getTextMotionStyle({
    effect: page.animation.textEffect,
    frame,
    fps,
    kind: 'title',
  });

  return (
    <section className="overview-layout">
      <div className="video-title-block">
        <p className="video-subtitle">{page.subtitle}</p>
        <h1
          className={getCustomTextClass(
            'video-title',
            page.titleColor,
            page.titleFontSize,
          )}
          style={{
            ...titleStyle,
            ...getCustomTextStyle(page.titleColor, page.titleFontSize),
          }}
        >
          {page.title}
        </h1>
      </div>

      <div
        className="glass-panel overview-card"
        style={{opacity: cardOpacity, transform: `translateY(${cardY}px)`}}
      >
        <p
          className={getCustomTextClass(
            'metric-label',
            total?.labelColor,
            total?.labelFontSize,
          )}
          style={getCustomTextStyle(total?.labelColor, total?.labelFontSize)}
        >
          {total?.label ?? '总保研人数'}
        </p>
        <div className="metric-number-wrap">
          <strong
            className={getCustomTextClass(
              'metric-number',
              total?.valueColor,
              total?.valueFontSize,
            )}
            style={{
              ...getCustomTextStyle(total?.valueColor, total?.valueFontSize),
              transform: `scale(${numberPop})`,
            }}
          >
            {total?.value ?? '--'}
          </strong>
          <span className="metric-unit">人</span>
        </div>
        <div className="overview-info-grid">
          {page.items.map((item, index) => {
            const delay = 26 + index * 5;
            const progress = interpolate(frame, [delay, delay + 16], [0, 1], clamp);
            const effectStyle = getTextMotionStyle({
              delay,
              effect: page.animation.itemTextEffect ?? page.animation.textEffect,
              frame,
              fps,
            });

            return (
              <div
                key={item.label}
                className="info-chip"
                style={page.animation.itemTextEffect ? effectStyle : {
                  opacity: progress,
                  transform: `translateY(${(1 - progress) * 28}px) scale(${
                    0.94 + progress * 0.06
                  })`,
                }}
              >
              <span
                className={getCustomTextClass(
                  '',
                  item.labelColor,
                  item.labelFontSize,
                )}
                style={getCustomTextStyle(item.labelColor, item.labelFontSize)}
              >
                {item.label}
              </span>
              <strong
                className={getCustomTextClass(
                  '',
                  item.valueColor,
                  item.valueFontSize,
                )}
                style={getCustomTextStyle(item.valueColor, item.valueFontSize)}
              >
                {item.value}
              </strong>
              </div>
            );
          })}
          {secondary ? (
            <div className="info-chip info-chip-accent">
              <span
                className={getCustomTextClass(
                  '',
                  secondary.labelColor,
                  secondary.labelFontSize,
                )}
                style={getCustomTextStyle(secondary.labelColor, secondary.labelFontSize)}
              >
                {secondary.label}
              </span>
              <strong
                className={getCustomTextClass(
                  '',
                  secondary.valueColor,
                  secondary.valueFontSize,
                )}
                style={getCustomTextStyle(secondary.valueColor, secondary.valueFontSize)}
              >
                {secondary.value}
              </strong>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
};
