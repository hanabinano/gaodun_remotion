import {Easing, interpolate, spring} from 'remotion';
import type {CSSProperties} from 'react';
import type {TextEffect} from '../shared/schemas';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

type TextMotionOptions = {
  delay?: number;
  effect?: TextEffect;
  frame: number;
  fps: number;
  kind?: 'title' | 'item' | 'number';
};

export const resolveTextEffect = (effect?: TextEffect): TextEffect =>
  effect ?? 'bouncePop';

export const getTextMotionStyle = ({
  delay = 0,
  effect,
  frame,
  fps,
  kind = 'item',
}: TextMotionOptions): CSSProperties => {
  const localFrame = frame - delay;
  const progress = interpolate(localFrame, [0, 16], [0, 1], {
    ...clamp,
    easing: Easing.out(Easing.cubic),
  });
  const pop = spring({
    frame: localFrame,
    fps,
    from: kind === 'title' ? 0.84 : 0.9,
    to: 1,
    config: {damping: 8, stiffness: 190, mass: 0.72},
  });
  const selected = resolveTextEffect(effect);

  if (selected === 'fadeUp') {
    return {
      opacity: progress,
      transform: `translateY(${(1 - progress) * (kind === 'title' ? 54 : 38)}px) scale(${
        0.94 + progress * 0.06
      })`,
    };
  }

  if (selected === 'slideLeft') {
    return {
      opacity: progress,
      transform: `translateX(${(1 - progress) * -88}px) scale(${
        0.94 + progress * 0.06
      })`,
    };
  }

  if (selected === 'shineSweep') {
    const lift = interpolate(localFrame, [0, 18], [26, 0], clamp);
    return {
      opacity: progress,
      transform: `translateY(${lift}px) scale(${0.96 + progress * 0.04})`,
    };
  }

  if (selected === 'impactShake') {
    const shake = Math.sin(localFrame * 1.8) * interpolate(localFrame, [0, 28], [10, 0], clamp);
    const thump = spring({
      frame: localFrame,
      fps,
      from: 1.16,
      to: 1,
      config: {damping: 7, stiffness: 210, mass: 0.6},
    });

    return {
      opacity: progress,
      transform: `translateX(${shake}px) scale(${thump})`,
    };
  }

  return {
    opacity: progress,
    transform: `translateY(${(1 - progress) * (kind === 'title' ? 42 : 30)}px) scale(${pop})`,
  };
};

export const getShineStyle = ({
  effect,
  frame,
}: {
  effect?: TextEffect;
  frame: number;
}): CSSProperties => {
  const selected = resolveTextEffect(effect);
  const active = selected === 'shineSweep' || selected === 'bouncePop';
  const shineX = interpolate(frame, [8, 46], [-260, 1120], clamp);
  const shineOpacity = active
    ? interpolate(frame, [6, 16, 40, 54], [0, selected === 'shineSweep' ? 0.98 : 0.72, 0.5, 0], clamp)
    : 0;

  return {
    opacity: shineOpacity,
    transform: `translateX(${shineX}px) skewX(-16deg)`,
  };
};
