import {useCurrentFrame, useVideoConfig} from 'remotion';
import type {CSSProperties} from 'react';
import type {VideoPage} from '../../shared/schemas';
import {getCustomTextClass, getCustomTextStyle} from '../customTextStyle';
import {getShineStyle, getTextMotionStyle} from '../textEffects';

export const RankListPage = ({page}: {page: VideoPage}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const hasMetaColumn = page.items.some((item) => item.meta);
  const titleStyle: CSSProperties = getTextMotionStyle({
    frame,
    fps,
    effect: page.animation.textEffect,
    kind: 'title',
  });

  return (
    <section className="rank-layout">
      <div className="video-title-block rank-title-block">
        {page.subtitle ? <p className="video-subtitle">{page.subtitle}</p> : null}
        <h1
          className={getCustomTextClass(
            'video-title animated-title',
            page.titleColor,
            page.titleFontSize,
          )}
          style={{
            ...titleStyle,
            ...getCustomTextStyle(page.titleColor, page.titleFontSize),
          }}
        >
          <span
            className="title-shine"
            style={getShineStyle({effect: page.animation.textEffect, frame})}
          />
          <span className="title-text">{page.title}</span>
        </h1>
      </div>

      <div className={`rank-header-row ${hasMetaColumn ? 'rank-header-row-three' : ''}`}>
        <span
          className={getCustomTextClass(
            '',
            page.highlights[0]?.labelColor,
            page.highlights[0]?.labelFontSize,
          )}
          style={getCustomTextStyle(
            page.highlights[0]?.labelColor,
            page.highlights[0]?.labelFontSize,
          )}
        >
          {page.highlights[0]?.label ?? '资助项目'}
        </span>
        <strong
          className={getCustomTextClass(
            '',
            page.highlights[0]?.valueColor,
            page.highlights[0]?.valueFontSize,
          )}
          style={getCustomTextStyle(
            page.highlights[0]?.valueColor,
            page.highlights[0]?.valueFontSize,
          )}
        >
          {page.highlights[0]?.value ?? '资助金额'}
        </strong>
        {hasMetaColumn ? (
          <strong
            className={getCustomTextClass(
              '',
              page.highlights[1]?.valueColor,
              page.highlights[1]?.valueFontSize,
            )}
            style={getCustomTextStyle(
              page.highlights[1]?.valueColor,
              page.highlights[1]?.valueFontSize,
            )}
          >
            {page.highlights[1]?.value ?? '保研率'}
          </strong>
        ) : null}
      </div>

      <div className="rank-list">
        {page.items.map((item, index) => {
          const start = page.id?.startsWith('campus-rate-ranking')
            ? 6 + index * 2
            : 10 + index * 4;
          const rowStyle: CSSProperties = getTextMotionStyle({
            delay: start,
            effect: page.animation.itemTextEffect ?? page.animation.textEffect,
            frame,
            fps,
          });

          return (
            <div
              className={`glass-panel rank-row ${
                item.emphasis === 'strong' ? 'rank-row-strong' : ''
              }`}
              key={`${item.label}-${index}`}
              style={rowStyle}
            >
              <div
                className={getCustomTextClass(
                  'rank-name',
                  item.labelColor,
                  item.labelFontSize,
                )}
                style={getCustomTextStyle(item.labelColor, item.labelFontSize)}
              >
                {item.label}
              </div>
              {hasMetaColumn ? (
                <div
                  className={getCustomTextClass(
                    'rank-meta',
                    item.metaColor,
                    item.metaFontSize,
                  )}
                  style={getCustomTextStyle(item.metaColor, item.metaFontSize)}
                >
                  {item.meta}
                </div>
              ) : null}
              <div
                className={getCustomTextClass(
                  'rank-value',
                  item.valueColor,
                  item.valueFontSize,
                )}
                style={getCustomTextStyle(item.valueColor, item.valueFontSize)}
              >
                {item.value}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
