import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {VideoPage, VideoScript} from '../../shared/schemas';
import {getCustomTextClass, getCustomTextStyle} from '../customTextStyle';
import {getTextMotionStyle} from '../textEffects';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const CTAPage = ({
  page,
  variant,
}: {
  page: VideoPage;
  variant: 'policy' | 'cta';
  script: VideoScript;
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = spring({
    frame: frame - 16,
    fps,
    from: 0.82,
    to: 1,
    config: {damping: 10, stiffness: 160},
  });
  const cardOpacity = interpolate(frame, [8, 24], [0, 1], clamp);
  const cardY = interpolate(frame, [8, 24], [48, 0], clamp);
  const leadPop = spring({
    frame,
    fps,
    from: 0.86,
    to: 1,
    config: {damping: 8, stiffness: 185, mass: 0.72},
  });
  const leadOpacity = interpolate(frame, [0, 16], [0, 1], clamp);
  const leadY = interpolate(frame, [0, 20], [50, 0], clamp);
  const leadWobble =
    Math.sin(frame * 0.66) * interpolate(frame, [0, 34], [3.1, 0], clamp);
  const titleMatch = page.title.match(/^(.*?)([“"][^”"]+[”"]|「[^」]+」)$/);
  const ctaLeadText = titleMatch?.[1].trim() || page.title;
  const ctaQuoteText = titleMatch?.[2] ?? '';
  const ctaTitleStyle = getTextMotionStyle({
    effect: page.animation.textEffect,
    frame,
    fps,
    kind: 'title',
  });

  if (variant === 'cta') {
    return (
      <section className="comment-cta-layout">
        <div
          className="comment-cta-lead animated-cta-title"
          style={page.animation.textEffect ? ctaTitleStyle : {
            opacity: leadOpacity,
            transform: `translateY(${leadY}px) scale(${leadPop}) rotate(${leadWobble}deg)`,
          }}
        >
          <span
            className={getCustomTextClass(
              '',
              page.titleColor,
              page.titleFontSize,
            )}
            style={getCustomTextStyle(page.titleColor, page.titleFontSize)}
          >
            {ctaLeadText}
          </span>
          {ctaQuoteText ? (
            <strong
              className={getCustomTextClass(
                '',
                page.titleColor,
                page.titleFontSize,
              )}
              style={getCustomTextStyle(page.titleColor, page.titleFontSize)}
            >
              {ctaQuoteText}
            </strong>
          ) : null}
        </div>

        <div className="comment-cta-lines">
          {page.items.map((item, index) => {
            const progress = interpolate(frame, [18 + index * 10, 38 + index * 10], [0, 1], clamp);
            const effectStyle = getTextMotionStyle({
              delay: 18 + index * 10,
              effect: page.animation.itemTextEffect ?? page.animation.textEffect,
              frame,
              fps,
            });

            return (
              <div
                className="comment-cta-line"
                key={`${item.label}-${item.value}`}
                style={page.animation.itemTextEffect ? effectStyle : {
                  opacity: progress,
                  transform: `translateX(${(1 - progress) * -64}px) scale(${
                    0.92 + progress * 0.08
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
        </div>
      </section>
    );
  }

  return (
    <section className={`cta-layout cta-layout-${variant}`}>
      <div className="video-title-block">
        <p className="video-subtitle">{page.subtitle}</p>
        <h1
          className={getCustomTextClass(
            'video-title',
            page.titleColor,
            page.titleFontSize,
          )}
          style={{
            ...ctaTitleStyle,
            ...getCustomTextStyle(page.titleColor, page.titleFontSize),
          }}
        >
          {page.title}
        </h1>
      </div>

      <div
        className="glass-panel cta-card"
        style={{
          opacity: cardOpacity,
          transform: `translateY(${cardY}px) scale(${pop})`,
        }}
      >
        <div className="cta-highlight-row">
          {page.highlights.map((highlight) => (
            <div className="cta-highlight" key={`${highlight.label}-${highlight.value}`}>
              <span
                className={getCustomTextClass(
                  '',
                  highlight.labelColor,
                  highlight.labelFontSize,
                )}
                style={getCustomTextStyle(highlight.labelColor, highlight.labelFontSize)}
              >
                {highlight.label}
              </span>
              <strong
                className={getCustomTextClass(
                  '',
                  highlight.valueColor,
                  highlight.valueFontSize,
                )}
                style={getCustomTextStyle(highlight.valueColor, highlight.valueFontSize)}
              >
                {highlight.value}
              </strong>
            </div>
          ))}
        </div>

        <div className="cta-items">
          {page.items.map((item, index) => {
            const progress = interpolate(frame, [24 + index * 8, 42 + index * 8], [0, 1], clamp);
            const effectStyle = getTextMotionStyle({
              delay: 24 + index * 8,
              effect: page.animation.itemTextEffect ?? page.animation.textEffect,
              frame,
              fps,
            });

            return (
              <div
                className="cta-item"
                key={`${item.label}-${item.value}`}
                style={page.animation.itemTextEffect ? effectStyle : {
                  opacity: progress,
                  transform: `translateY(${(1 - progress) * 38}px) scale(${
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
        </div>
      </div>
    </section>
  );
};
